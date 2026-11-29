using System.Diagnostics;
using System.Net;
using System.Text.Json;
using MangaDump.Data;
using MangaDump.Dtos;
using MangaDump.Helpers;
using MangaDump.Models;
using Microsoft.EntityFrameworkCore;

namespace MangaDump.Services;

/// <summary>
/// Checkpoint state persisted to disk to support pausing and resuming bulk imports.
/// </summary>
public class BulkImportCheckpoint
{
    public int Offset { get; set; }
    public DateTime? LastSyncUtc { get; set; }
    public string Mode { get; set; } = "manhwa";
    public string? OriginalLanguage { get; set; } = "ko";
    public string? Title { get; set; }
    public string? Tag { get; set; }
    public string? Status { get; set; }
    public int TotalSaved { get; set; }
    public int TotalUpdated { get; set; }
    public DateTime SavedAtUtc { get; set; } = DateTime.UtcNow;
}

/// <summary>
/// Resilient, rate-limited bulk import worker for MangaDex.
/// Implements sequential paging (100 records/call, ~4 req/s delay),
/// exponential backoff on 429, 403 IP-ban abort, checkpoint persistence,
/// and single-transaction per-page DB commits.
/// </summary>
public class BulkImportService
{
    public const string UserAgentHeader = "MangaOcean/1.0 (https://github.com/Asher/MangaOcean; contact: admin@mangadump.local)";
    private const string MangaDexApiBase = "https://api.mangadex.org";
    private const string MangaDexUploadsBase = "https://uploads.mangadex.org";
    private const int PageLimit = 100;
    private const int RequestDelayMs = 250; // ~4 requests per second (well below 5 req/s global rate limit)
    private const int Max429Retries = 5;

    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IFileStorage _storage;
    private readonly IWebHostEnvironment _env;
    private readonly ILogger<BulkImportService> _logger;
    private readonly HttpClient _http;
    private readonly string _checkpointPath;

    private readonly object _lock = new();
    private CancellationTokenSource? _activeCts;
    private Task? _runningTask;

    // In-memory state tracking
    private bool _isRunning;
    private string _status = "Idle";
    private string _currentMode = "manhwa";
    private int _currentOffset;
    private int _totalFetched;
    private int _totalSaved;
    private int _totalUpdated;
    private int _totalSkipped;
    private int? _estimatedTotal;
    private DateTime? _lastSyncUtc;
    private string? _lastError;
    private DateTime? _startedAtUtc;
    private readonly List<string> _recentLogs = [];

    public BulkImportService(
        IServiceScopeFactory scopeFactory,
        IFileStorage storage,
        IWebHostEnvironment env,
        ILogger<BulkImportService> logger)
    {
        _scopeFactory = scopeFactory;
        _storage = storage;
        _env = env;
        _logger = logger;

        var handler = new HttpClientHandler
        {
            AllowAutoRedirect = false, // Enforce HTTPS-only, no transparent redirect surprises
            AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate
        };

        _http = new HttpClient(handler)
        {
            Timeout = TimeSpan.FromSeconds(30)
        };

        _http.DefaultRequestHeaders.UserAgent.ParseAdd(UserAgentHeader);
        _http.DefaultRequestHeaders.Remove("Via"); // Transparent proxies prohibited by MangaDex

        var stateDir = Path.Combine(env.ContentRootPath, "session-state");
        Directory.CreateDirectory(stateDir);
        _checkpointPath = Path.Combine(stateDir, "bulk-import-checkpoint.json");

        LoadCheckpoint();
    }

    /// <summary>Returns current live status and log buffer for UI polling.</summary>
    public BulkImportStatusDto GetStatus()
    {
        lock (_lock)
        {
            return new BulkImportStatusDto(
                _isRunning,
                _status,
                _currentMode,
                _currentOffset,
                _totalFetched,
                _totalSaved,
                _totalUpdated,
                _totalSkipped,
                _estimatedTotal,
                _lastSyncUtc,
                _lastError,
                _startedAtUtc,
                [.. _recentLogs]
            );
        }
    }

    /// <summary>Pings MangaDex API to check latency, connectivity, and User-Agent acceptance.</summary>
    public async Task<MangaDexHealthDto> CheckHealthAsync(CancellationToken ct = default)
    {
        var sw = Stopwatch.StartNew();
        try
        {
            using var req = new HttpRequestMessage(HttpMethod.Get, $"{MangaDexApiBase}/ping");
            using var res = await _http.SendAsync(req, ct);
            sw.Stop();

            var body = (await res.Content.ReadAsStringAsync(ct)).Trim();
            var ok = res.IsSuccessStatusCode && body.Contains("pong", StringComparison.OrdinalIgnoreCase);

            return new MangaDexHealthDto(
                ok,
                (int)res.StatusCode,
                sw.ElapsedMilliseconds,
                ok ? "MangaDex API reachable and responsive (pong received)." : $"MangaDex responded with HTTP {(int)res.StatusCode}: {body}",
                UserAgentHeader
            );
        }
        catch (Exception ex)
        {
            sw.Stop();
            return new MangaDexHealthDto(
                false,
                0,
                sw.ElapsedMilliseconds,
                $"Failed to connect to MangaDex ({MangaDexApiBase}): {ex.Message}",
                UserAgentHeader
            );
        }
    }

    /// <summary>Starts or resumes the background bulk import worker.</summary>
    public bool Start(BulkImportRequest request, out string message)
    {
        lock (_lock)
        {
            if (_isRunning)
            {
                message = "Bulk import worker is already running.";
                return false;
            }

            _activeCts = new CancellationTokenSource();
            var ct = _activeCts.Token;

            _isRunning = true;
            _status = "Running";
            _currentMode = request.Mode;
            _startedAtUtc = DateTime.UtcNow;
            _lastError = null;
            _totalFetched = 0;
            _totalSaved = 0;
            _totalUpdated = 0;
            _totalSkipped = 0;

            if (request.Mode == "resume")
            {
                var cp = LoadCheckpoint();
                _currentOffset = request.StartOffset ?? cp?.Offset ?? 0;
                Log($"Resuming worker from checkpoint offset {_currentOffset}.");
            }
            else
            {
                _currentOffset = request.StartOffset ?? 0;
                Log($"Starting {request.Mode} import worker at offset {_currentOffset}.");
            }

            _runningTask = Task.Run(() => RunWorkerAsync(request, ct), ct);

            message = $"Bulk import started successfully in '{request.Mode}' mode.";
            return true;
        }
    }

    /// <summary>Pauses or stops the active background worker gracefully.</summary>
    public bool Stop(out string message)
    {
        lock (_lock)
        {
            if (!_isRunning || _activeCts == null)
            {
                message = "Bulk import worker is not currently running.";
                return false;
            }

            _status = "Stopping";
            Log("Stop requested by administrator. Finishing current page before shutdown...");
            _activeCts.Cancel();
            message = "Stop signal sent. Worker will save checkpoint and halt.";
            return true;
        }
    }

    /// <summary>Resets import offset and status.</summary>
    public void Reset()
    {
        lock (_lock)
        {
            if (_isRunning) return;
            _currentOffset = 0;
            _totalFetched = 0;
            _totalSaved = 0;
            _totalUpdated = 0;
            _totalSkipped = 0;
            _status = "Idle";
            _lastError = null;
            SaveCheckpoint(0, _lastSyncUtc, _currentMode);
            Log("Bulk import worker state and offset reset to 0.");
        }
    }

    // ---------- Worker Execution Loop ----------

    private async Task RunWorkerAsync(BulkImportRequest req, CancellationToken ct)
    {
        try
        {
            var offset = _currentOffset;
            var maxRecords = req.MaxRecords;
            var downloadCovers = req.DownloadCovers;
            var isCuratedIds = req.Mode.Equals("ids", StringComparison.OrdinalIgnoreCase) && req.CuratedIds?.Count > 0;

            DateTime? updatedAtSince = null;
            if (req.Mode.Equals("incremental", StringComparison.OrdinalIgnoreCase))
            {
                updatedAtSince = req.UpdatedAtSince ?? _lastSyncUtc;
                Log($"Incremental sync active (fetching items updated since {updatedAtSince:yyyy-MM-dd HH:mm:ss} UTC).");
            }

            while (!ct.IsCancellationRequested)
            {
                // Enforce sequential delay between page calls
                await Task.Delay(RequestDelayMs, ct);

                // MangaDex refuses offset + limit above 10,000, so stop cleanly instead of failing on a 400
                if (!isCuratedIds && offset + PageLimit > 10_000)
                {
                    Log("Reached MangaDex's 10,000-title limit for this filter. Run again with another language to continue.");
                    break;
                }

                // Build page query URL
                var url = BuildQueryUrl(req, offset, PageLimit, updatedAtSince, isCuratedIds);

                Log($"[Offset {offset}] Querying MangaDex: {url}");
                using var jsonDoc = await ResilientGetJsonAsync(url, ct);

                if (jsonDoc == null)
                {
                    Log($"[Offset {offset}] Empty or unparseable response from MangaDex. Halting worker.");
                    break;
                }

                var root = jsonDoc.RootElement;
                if (!root.TryGetProperty("data", out var dataEl) || dataEl.ValueKind != JsonValueKind.Array)
                {
                    Log($"[Offset {offset}] Missing 'data' array in response. Stopping.");
                    break;
                }

                var items = dataEl.EnumerateArray().ToList();
                if (items.Count == 0)
                {
                    Log($"[Offset {offset}] Received 0 items. Catalogue scan complete!");
                    break;
                }

                if (root.TryGetProperty("total", out var totalEl) && totalEl.TryGetInt32(out var total))
                {
                    lock (_lock) { _estimatedTotal = total; }
                }

                // Process and persist current page inside a single scoped EF transaction
                var (saved, updated, skipped) = await ProcessPageTransactionAsync(items, downloadCovers, ct);

                lock (_lock)
                {
                    _totalFetched += items.Count;
                    _totalSaved += saved;
                    _totalUpdated += updated;
                    _totalSkipped += skipped;
                    offset += items.Count;
                    _currentOffset = offset;
                }

                // Save checkpoint after every successful page
                SaveCheckpoint(offset, DateTime.UtcNow, req.Mode);

                // Periodic milestone progress log (every ~500 records)
                if (_totalFetched % 500 < items.Count || offset >= (_estimatedTotal ?? int.MaxValue))
                {
                    Log($"⭐ PROGRESS MILESTONE: {_totalFetched}/{_estimatedTotal ?? 0} fetched (Saved: {_totalSaved}, Updated: {_totalUpdated}, Skipped: {_totalSkipped}) — Offset: {offset}");
                }

                if (maxRecords.HasValue && _totalFetched >= maxRecords.Value)
                {
                    Log($"Reached configured limit of {maxRecords.Value} records. Finished.");
                    break;
                }

                // If curated IDs mode and all processed, stop
                if (isCuratedIds && offset >= req.CuratedIds!.Count)
                {
                    break;
                }
            }

            lock (_lock)
            {
                _lastSyncUtc = DateTime.UtcNow;
                _status = ct.IsCancellationRequested ? "Paused" : "Completed";
                _isRunning = false;
            }
            Log($"Worker completed with status: {_status}. Total processed: {_totalFetched}.");
        }
        catch (OperationCanceledException)
        {
            lock (_lock)
            {
                _status = "Paused";
                _isRunning = false;
            }
            Log($"Worker cleanly paused at offset {_currentOffset}. Checkpoint saved.");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Bulk import worker encountered an unhandled exception.");
            lock (_lock)
            {
                _status = "Failed";
                _lastError = ex.Message;
                _isRunning = false;
            }
            Log($"FATAL: Bulk import failed: {ex.Message}");
        }
    }

    // ---------- Single Page Transaction Processor ----------

    private async Task<(int saved, int updated, int skipped)> ProcessPageTransactionAsync(
        List<JsonElement> items, bool downloadCovers, CancellationToken ct)
    {
        using var scope = _scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        // Retries are enabled on this connection, so the page must run inside the retry-aware strategy
        // (EF Core refuses manual transactions otherwise). A retry re-runs the page from the in-memory data.
        var strategy = db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(() => SavePageAsync(db, items, downloadCovers, ct));
    }

    private async Task<(int saved, int updated, int skipped)> SavePageAsync(
        AppDbContext db, List<JsonElement> items, bool downloadCovers, CancellationToken ct)
    {
        int saved = 0, updated = 0, skipped = 0;

        foreach (var m in items)
        {
            ct.ThrowIfCancellationRequested();

            var id = Str(m, "id");
            if (!m.TryGetProperty("attributes", out var a) || a.ValueKind != JsonValueKind.Object)
            {
                skipped++;
                continue;
            }

            var title = Lang(a, "title");
            if (string.IsNullOrWhiteSpace(title) || string.IsNullOrWhiteSpace(id))
            {
                skipped++;
                continue;
            }

            title = Cut(title.Trim(), 300);

            // Extract authors, artists, and cover art filename from relationships
            string? author = null, artist = null, coverFileName = null;
            if (m.TryGetProperty("relationships", out var rels) && rels.ValueKind == JsonValueKind.Array)
            {
                foreach (var r in rels.EnumerateArray())
                {
                    var rType = Str(r, "type");
                    if (rType == "cover_art" && r.TryGetProperty("attributes", out var ca) && ca.ValueKind == JsonValueKind.Object)
                    {
                        coverFileName = Str(ca, "fileName");
                    }
                    else if (rType == "author" && r.TryGetProperty("attributes", out var au) && au.ValueKind == JsonValueKind.Object)
                    {
                        author ??= Str(au, "name");
                    }
                    else if (rType == "artist" && r.TryGetProperty("attributes", out var ar) && ar.ValueKind == JsonValueKind.Object)
                    {
                        artist ??= Str(ar, "name");
                    }
                }
            }

            // Extract genres / tags
            var genreNames = new List<string>();
            if (a.TryGetProperty("tags", out var tags) && tags.ValueKind == JsonValueKind.Array)
            {
                foreach (var tag in tags.EnumerateArray())
                {
                    if (tag.TryGetProperty("attributes", out var ta) && ta.ValueKind == JsonValueKind.Object)
                    {
                        var group = Str(ta, "group");
                        if ((group == "genre" || group == "theme" || group == "format") && Lang(ta, "name") is { } n)
                        {
                            genreNames.Add(n);
                        }
                    }
                }
            }

            // Auto-tag Manhwa for Korean origin
            var origLang = Str(a, "originalLanguage");
            if (origLang == "ko" && !genreNames.Contains("Manhwa", StringComparer.OrdinalIgnoreCase))
            {
                genreNames.Insert(0, "Manhwa");
            }

            var status = Status(Str(a, "status"));
            var year = Num(a, "year");
            var description = Clean(Lang(a, "description"));

            // Check if manga already exists by title or slug
            var baseSlug = SlugHelper.Slugify(title, "manga");
            if (baseSlug.Length > 300) baseSlug = baseSlug[..300];

            var existing = await db.Mangas
                .Include(x => x.Genres)
                .FirstOrDefaultAsync(x => x.Title == title || x.Slug == baseSlug, ct);

            // Optional cover download (respecting uploads.mangadex.org HTTPS CDN)
            string? localCoverUrl = null;
            if (downloadCovers && !string.IsNullOrEmpty(coverFileName) && (existing == null || string.IsNullOrEmpty(existing.CoverImageUrl)))
            {
                localCoverUrl = await DownloadCoverAsync(id, coverFileName, ct);
            }

            // Resolve and sync genres
            var matchedGenres = await ResolveGenresAsync(db, genreNames, ct);

            if (existing != null)
            {
                // Update existing record
                existing.Author ??= author;
                existing.Artist ??= artist;
                existing.Description ??= description;
                existing.Status = status;
                if (!existing.ReleaseYear.HasValue) existing.ReleaseYear = year;
                if (!string.IsNullOrEmpty(localCoverUrl) && string.IsNullOrEmpty(existing.CoverImageUrl))
                {
                    existing.CoverImageUrl = localCoverUrl;
                }
                existing.UpdatedAt = DateTime.UtcNow;

                // Merge genres without duplicates
                foreach (var g in matchedGenres)
                {
                    if (!existing.Genres.Any(eg => eg.Id == g.Id))
                        existing.Genres.Add(g);
                }

                updated++;
            }
            else
            {
                // Generate guaranteed unique slug
                var uniqueSlug = await GenerateUniqueSlugAsync(db, baseSlug, ct);

                var newManga = new Manga
                {
                    Title = title,
                    Slug = uniqueSlug,
                    Description = description,
                    Author = author != null ? Cut(author, 200) : null,
                    Artist = artist != null ? Cut(artist, 200) : null,
                    Status = status,
                    ReleaseYear = year,
                    CoverImageUrl = localCoverUrl,
                    CreatedAt = DateTime.UtcNow,
                    UpdatedAt = DateTime.UtcNow,
                    Genres = matchedGenres
                };

                db.Mangas.Add(newManga);
                saved++;

                // Save now so a same-titled entry later on this page sees it (otherwise both get the same slug
                // and the unique index rejects the whole page)
                await db.SaveChangesAsync(ct);
            }
        }

        await db.SaveChangesAsync(ct);

        return (saved, updated, skipped);
    }

    // ---------- Resilient HTTP MangaDex Request Handler ----------

    private async Task<JsonDocument?> ResilientGetJsonAsync(string url, CancellationToken ct)
    {
        int attempt = 0;

        while (!ct.IsCancellationRequested)
        {
            attempt++;
            try
            {
                using var req = new HttpRequestMessage(HttpMethod.Get, url);
                using var res = await _http.SendAsync(req, ct);

                // Check HTTP 403 (Temporary IP Ban detection)
                if (res.StatusCode == HttpStatusCode.Forbidden)
                {
                    var banBody = await res.Content.ReadAsStringAsync(ct);
                    _logger.LogCritical("MangaDex returned HTTP 403 Forbidden! Temporary IP ban detected. Body: {Body}", banBody);
                    Log($"🚨 CRITICAL: MangaDex returned HTTP 403 Forbidden. Temporary IP ban detected! Aborting worker to protect server reputation.");
                    lock (_lock)
                    {
                        _status = "Banned";
                        _lastError = "MangaDex returned HTTP 403 Forbidden (Temporary IP Ban).";
                    }
                    throw new InvalidOperationException("MangaDex HTTP 403 Forbidden: worker halted.");
                }

                // Check HTTP 429 (Rate Limit with Exponential Backoff)
                if (res.StatusCode == (HttpStatusCode)429)
                {
                    if (attempt > Max429Retries)
                    {
                        Log($"Persistent 429 rate limit exceeded after {attempt} attempts. Halting to prevent IP ban.");
                        lock (_lock)
                        {
                            _status = "RateLimited";
                            _lastError = "Persistent HTTP 429 Rate Limit from MangaDex.";
                        }
                        return null;
                    }

                    // Calculate exponential backoff: 2s, 4s, 8s, 16s, 32s, max 60s
                    int backoffSeconds = (int)Math.Min(60, Math.Pow(2, attempt));

                    // Check for Retry-After header
                    if (res.Headers.RetryAfter?.Delta.HasValue == true)
                    {
                        backoffSeconds = Math.Max(backoffSeconds, (int)res.Headers.RetryAfter.Delta.Value.TotalSeconds);
                    }

                    Log($"⚠️ Rate limit 429 hit. Backing off for {backoffSeconds}s before retry #{attempt}/{Max429Retries}...");
                    await Task.Delay(TimeSpan.FromSeconds(backoffSeconds), ct);
                    continue;
                }

                // Check for server errors (5xx)
                if ((int)res.StatusCode >= 500)
                {
                    if (attempt <= 3)
                    {
                        Log($"MangaDex 5xx server error (HTTP {(int)res.StatusCode}). Retrying in 3s (attempt #{attempt})...");
                        await Task.Delay(3000, ct);
                        continue;
                    }
                    res.EnsureSuccessStatusCode();
                }

                res.EnsureSuccessStatusCode();

                await using var stream = await res.Content.ReadAsStreamAsync(ct);
                return await JsonDocument.ParseAsync(stream, cancellationToken: ct);
            }
            catch (TaskCanceledException) when (!ct.IsCancellationRequested)
            {
                // Timeout on request
                if (attempt <= 3)
                {
                    Log($"Request to MangaDex timed out after 30s. Retrying in 2s (attempt #{attempt})...");
                    await Task.Delay(2000, ct);
                    continue;
                }
                throw;
            }
            catch (HttpRequestException ex) when (attempt <= 3 && !ct.IsCancellationRequested)
            {
                Log($"HTTP transport error: {ex.Message}. Retrying in 3s (attempt #{attempt})...");
                await Task.Delay(3000, ct);
            }
        }

        return null;
    }

    // ---------- Cover Art Downloader (No Hotlinking) ----------

    private async Task<string?> DownloadCoverAsync(string mangaId, string fileName, CancellationToken ct)
    {
        var coverUrl = $"{MangaDexUploadsBase}/covers/{mangaId}/{fileName}.512.jpg";

        if (!Uri.TryCreate(coverUrl, UriKind.Absolute, out var uri) ||
            uri.Scheme != Uri.UriSchemeHttps ||
            !uri.Host.Equals("uploads.mangadex.org", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        try
        {
            using var req = new HttpRequestMessage(HttpMethod.Get, uri);
            using var res = await _http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead, ct);

            if (!res.IsSuccessStatusCode) return null;

            await using var stream = await res.Content.ReadAsStreamAsync(ct);
            var ms = new MemoryStream();
            await stream.CopyToAsync(ms, ct);
            ms.Position = 0;

            var ext = Path.GetExtension(uri.AbsolutePath);
            var formFile = new FormFile(ms, 0, ms.Length, "file", $"cover{(string.IsNullOrEmpty(ext) ? ".jpg" : ext)}");

            if (_storage.IsAllowedImage(formFile, out _))
            {
                return await _storage.SaveAsync(formFile, "covers", ct);
            }
        }
        catch (Exception ex)
        {
            // Non-fatal: log and proceed without blocking the import of the title
            _logger.LogDebug(ex, "Failed to download cover for manga {MangaId}", mangaId);
        }

        return null;
    }

    // ---------- Query URL Builder ----------

    private static string BuildQueryUrl(BulkImportRequest req, int offset, int limit, DateTime? updatedAtSince, bool isCuratedIds)
    {
        var parameters = new List<string>
        {
            $"limit={limit}",
            $"offset={offset}",
            "includes[]=cover_art",
            "includes[]=author",
            "includes[]=artist",
            "contentRating[]=safe",
            "contentRating[]=suggestive"
        };

        if (updatedAtSince.HasValue)
        {
            parameters.Add($"updatedAtSince={Uri.EscapeDataString(updatedAtSince.Value.ToString("yyyy-MM-ddTHH:mm:ss"))}");
            parameters.Add("order[updatedAt]=asc");
        }
        else
        {
            // most followed first, so even a partial import gets the best-known titles
            parameters.Add("order[followedCount]=desc");
        }

        if (isCuratedIds && req.CuratedIds != null)
        {
            var pageIds = req.CuratedIds.Skip(offset).Take(limit);
            foreach (var id in pageIds)
            {
                parameters.Add($"ids[]={Uri.EscapeDataString(id.Trim())}");
            }
        }
        else
        {
            // Only titles that actually have English chapters on MangaDex (skips empty shells)
            parameters.Add("hasAvailableChapters=true");
            parameters.Add("availableTranslatedLanguage[]=en");

            // Language filtering: "ko" for Manhwa, "zh" for Manhua, "ja" for Manga
            var lang = string.IsNullOrWhiteSpace(req.OriginalLanguage)
                ? (req.Mode.Equals("manhwa", StringComparison.OrdinalIgnoreCase) ? "ko" : null)
                : req.OriginalLanguage.Trim();

            if (!string.IsNullOrEmpty(lang))
            {
                parameters.Add($"originalLanguage[]={Uri.EscapeDataString(lang)}");
            }

            if (!string.IsNullOrWhiteSpace(req.Title))
            {
                parameters.Add($"title={Uri.EscapeDataString(req.Title.Trim())}");
            }

            if (!string.IsNullOrWhiteSpace(req.Tag))
            {
                parameters.Add($"includedTags[]={Uri.EscapeDataString(req.Tag.Trim())}");
            }

            if (!string.IsNullOrWhiteSpace(req.Status))
            {
                parameters.Add($"status[]={Uri.EscapeDataString(req.Status.Trim().ToLowerInvariant())}");
            }
        }

        return $"{MangaDexApiBase}/manga?{string.Join("&", parameters)}";
    }

    // ---------- Helper Methods ----------

    private static async Task<List<Genre>> ResolveGenresAsync(AppDbContext db, List<string> genreNames, CancellationToken ct)
    {
        var result = new List<Genre>();
        foreach (var name in genreNames.Distinct(StringComparer.OrdinalIgnoreCase))
        {
            var trimmed = Cut(name.Trim(), 100);
            var lower = trimmed.ToLowerInvariant();

            var genre = await db.Genres.FirstOrDefaultAsync(g => g.Name.ToLower() == lower, ct);
            if (genre == null)
            {
                genre = new Genre
                {
                    Name = trimmed,
                    Slug = SlugHelper.Slugify(trimmed, "genre")
                };
                db.Genres.Add(genre);
                await db.SaveChangesAsync(ct);
            }
            result.Add(genre);
        }
        return result;
    }

    private static async Task<string> GenerateUniqueSlugAsync(AppDbContext db, string baseSlug, CancellationToken ct)
    {
        var prefix = baseSlug + "-";
        var taken = await db.Mangas
            .Where(m => m.Slug == baseSlug || m.Slug.StartsWith(prefix))
            .Select(m => m.Slug)
            .ToListAsync(ct);

        if (!taken.Contains(baseSlug)) return baseSlug;

        int n = 2;
        while (taken.Contains($"{baseSlug}-{n}")) n++;
        return $"{baseSlug}-{n}";
    }

    private static string? Str(JsonElement e, string name) =>
        e.ValueKind == JsonValueKind.Object && e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

    private static int? Num(JsonElement e, string name) =>
        e.ValueKind == JsonValueKind.Object && e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Number ? v.GetInt32() : null;

    private static string? Lang(JsonElement parent, string name)
    {
        if (!parent.TryGetProperty(name, out var o) || o.ValueKind != JsonValueKind.Object) return null;
        if (Str(o, "en") is { } en) return en;
        foreach (var p in o.EnumerateObject())
            if (p.Value.ValueKind == JsonValueKind.String) return p.Value.GetString();
        return null;
    }

    private static MangaStatus Status(string? s) => (s ?? "").ToUpperInvariant() switch
    {
        "COMPLETED" or "FINISHED" => MangaStatus.Completed,
        "CANCELLED" => MangaStatus.Cancelled,
        "HIATUS" => MangaStatus.Hiatus,
        _ => MangaStatus.Ongoing
    };

    private static string Cut(string s, int max) => s.Length <= max ? s : s[..max];

    private static string? Clean(string? s)
    {
        if (string.IsNullOrWhiteSpace(s)) return null;
        return Cut(s.Trim(), 5000);
    }

    private void Log(string message)
    {
        var entry = $"[{DateTime.UtcNow:HH:mm:ss}] {message}";
        _logger.LogInformation("{LogMessage}", entry);
        lock (_lock)
        {
            _recentLogs.Add(entry);
            if (_recentLogs.Count > 50) _recentLogs.RemoveAt(0);
        }
    }

    private BulkImportCheckpoint? LoadCheckpoint()
    {
        try
        {
            if (File.Exists(_checkpointPath))
            {
                var json = File.ReadAllText(_checkpointPath);
                var cp = JsonSerializer.Deserialize<BulkImportCheckpoint>(json);
                if (cp != null)
                {
                    _currentOffset = cp.Offset;
                    _lastSyncUtc = cp.LastSyncUtc;
                    return cp;
                }
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to load bulk import checkpoint from {Path}", _checkpointPath);
        }
        return null;
    }

    private void SaveCheckpoint(int offset, DateTime? lastSync, string mode)
    {
        try
        {
            var cp = new BulkImportCheckpoint
            {
                Offset = offset,
                LastSyncUtc = lastSync ?? _lastSyncUtc,
                Mode = mode,
                TotalSaved = _totalSaved,
                TotalUpdated = _totalUpdated,
                SavedAtUtc = DateTime.UtcNow
            };
            var json = JsonSerializer.Serialize(cp, new JsonSerializerOptions { WriteIndented = true });
            File.WriteAllText(_checkpointPath, json);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to persist bulk import checkpoint to {Path}", _checkpointPath);
        }
    }
}

