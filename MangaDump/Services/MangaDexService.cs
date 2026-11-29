using System.Globalization;
using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;
using MangaDump.Dtos;

namespace MangaDump.Services;

/// <summary>
/// Reads MangaDex live: catalogue, chapters, trending and page images. Nothing is copied into our database.
/// Results are cached briefly in memory. Images are proxied because MangaDex forbids hotlinking.
/// </summary>
public partial class MangaDexService(HttpClient http, ContentCache cache)
{
    const string Api = "https://api.mangadex.org";
    const string CoverBase = "https://uploads.mangadex.org/covers";
    const int MaxTotal = 10_000; // MangaDex refuses offset + limit above 10,000
    const string Ratings = "&contentRating[]=safe&contentRating[]=suggestive";
    const string Avail = "hasAvailableChapters=true&availableTranslatedLanguage[]=en";

    public static bool IsId(string s) => IdRx().IsMatch(s);

    public async Task<MdxHome> HomeAsync(CancellationToken ct) =>
        await cache.Get("mdx:home", TimeSpan.FromMinutes(5), async () =>
        {
            var latest = Search($"limit=24&order[latestUploadedChapter]=desc&{Avail}", ct);
            var added = Search($"limit=12&order[createdAt]=desc&{Avail}", ct);
            var trending = TrendingAsync(ct);
            await Task.WhenAll(latest, added, trending);
            return new MdxHome(await trending, (await latest).Items, (await added).Items);
        }) ?? new MdxHome(new List<MdxTitle>(), new List<MdxTitle>(), new List<MdxTitle>());

    /// <summary>
    /// Five titles that are being followed the most and picked up chapters today (Manhwa + Manga).
    /// MangaDex has no daily trending feed, so when today is quiet this widens to the last week.
    /// </summary>
    public async Task<List<MdxTitle>> TrendingAsync(CancellationToken ct) =>
        await cache.Get("mdx:trending", TimeSpan.FromMinutes(15), async () =>
        {
            var found = new List<MdxTitle>();
            foreach (var days in new[] { 1, 7 })
            {
                var since = Uri.EscapeDataString(DateTime.UtcNow.AddDays(-days).ToString("yyyy-MM-ddTHH:mm:ss"));
                found = (await Search($"limit=5&order[followedCount]=desc&updatedAtSince={since}" +
                                      $"&originalLanguage[]=ko&originalLanguage[]=ja&{Avail}", ct)).Items;
                if (found.Count >= 5) break;
            }
            return found;
        }) ?? new List<MdxTitle>();

    public async Task<PagedResult<MdxTitle>> ListAsync(
        string? q, string? origin, string? status, string sort, int page, int size, CancellationToken ct)
    {
        var offset = (page - 1) * size;
        if (offset >= MaxTotal) return new PagedResult<MdxTitle>(new List<MdxTitle>(), page, size, MaxTotal);

        var parts = new List<string>
        {
            $"limit={size}", $"offset={offset}", Avail,
            $"order[{sort}]={(sort == "title" ? "asc" : "desc")}"
        };
        if (!string.IsNullOrWhiteSpace(q)) parts.Add("title=" + Uri.EscapeDataString(q));
        if (origin is not null) parts.Add("originalLanguage[]=" + origin);
        if (status is not null) parts.Add("status[]=" + status);
        var query = string.Join("&", parts);

        return await cache.Get($"mdx:list:{query}", TimeSpan.FromMinutes(2), async () =>
        {
            var (items, total) = await Search(query, ct);
            return new PagedResult<MdxTitle>(items, page, size, Math.Min(total, MaxTotal));
        }) ?? new PagedResult<MdxTitle>(new List<MdxTitle>(), page, size, 0);
    }

    /// <summary>Looks up many titles at once (up to 100 per MangaDex call). Used for the user's library.</summary>
    public async Task<Dictionary<string, MdxTitle>> TitlesByIdsAsync(IEnumerable<string> ids, CancellationToken ct)
    {
        var map = new Dictionary<string, MdxTitle>();
        foreach (var chunk in ids.Distinct().Chunk(100))
        {
            var (items, _) = await Search(string.Join("&", chunk.Select(id => $"ids[]={id}")) + "&limit=100", ct);
            foreach (var t in items) map[t.Id] = t;
        }
        return map;
    }

    public Task<MdxTitle?> DetailAsync(string id, CancellationToken ct) =>
        cache.Get($"mdx:t:{id}", TimeSpan.FromMinutes(15), async () =>
        {
            using var doc = await GetAsync($"{Api}/manga/{id}?includes[]=cover_art&includes[]=author&includes[]=artist", ct, allowMissing: true);
            return doc is null ? null : ToTitle(doc.RootElement.GetProperty("data"), full: true);
        });

    /// <summary>Newest first when page = 1. Chapters hosted on other sites are skipped.</summary>
    public async Task<PagedResult<MdxChapter>> ChaptersAsync(string id, int page, int size, CancellationToken ct)
    {
        var feed = await FeedAsync(id, ct);
        var items = feed.AsEnumerable().Reverse().Skip((page - 1) * size).Take(size).ToList();
        return new PagedResult<MdxChapter>(items, page, size, feed.Count);
    }

    /// <summary>Chapter info, its pages (as proxied URLs) and the previous/next chapter ids.</summary>
    public async Task<MdxReader?> ReaderAsync(string chapterId, string quality, CancellationToken ct)
    {
        var info = await ChapterInfoAsync(chapterId, ct);
        if (info is null) return null;

        var mangaTask = DetailAsync(info.MangaId, ct);
        var feedTask = FeedAsync(info.MangaId, ct);
        var homeTask = AtHomeAsync(chapterId, ct);
        await Task.WhenAll(mangaTask, feedTask, homeTask);

        var feed = await feedTask;
        var i = feed.FindIndex(c => c.Id == chapterId);
        var ah = await homeTask;

        var saver = quality == "data-saver";
        var q = saver ? "data-saver" : "data";
        var files = ah is null ? Array.Empty<string>() : saver ? ah.DataSaver : ah.Data;
        var pages = files.Select((_, idx) => $"/api/mdx/page/{chapterId}/{q}/{idx}").ToList();

        var manga = await mangaTask;
        return new MdxReader(
            chapterId,
            info.MangaId,
            manga?.Title,
            info.Number,
            info.Title,
            q,
            i > 0 ? feed[i - 1].Id : null,
            i >= 0 && i < feed.Count - 1 ? feed[i + 1].Id : null,
            pages);
    }

    public async Task<(byte[] Bytes, string Type)?> PageAsync(string chapterId, string quality, int index, CancellationToken ct)
    {
        var ah = await AtHomeAsync(chapterId, ct);
        if (ah is null) return null;

        var saver = quality == "data-saver";
        var files = saver ? ah.DataSaver : ah.Data;
        if ((uint)index >= (uint)files.Length) return null;

        return await FetchImageAsync($"{ah.BaseUrl}/{(saver ? "data-saver" : "data")}/{ah.Hash}/{files[index]}", ct);
    }

    public async Task<(byte[] Bytes, string Type)?> CoverAsync(string mangaId, string file, int? size, CancellationToken ct)
    {
        if (!FileRx().IsMatch(file)) return null;
        var name = size is 256 or 512 ? $"{file}.{size}.jpg" : file;
        return await FetchImageAsync($"{CoverBase}/{mangaId}/{name}", ct);
    }

    // ---------- internals ----------

    record ChapterInfo(string Id, string? Number, string? Title, string MangaId);

    record AtHome(string BaseUrl, string Hash, string[] Data, string[] DataSaver);

    async Task<(List<MdxTitle> Items, int Total)> Search(string query, CancellationToken ct)
    {
        using var doc = await GetAsync($"{Api}/manga?{query}&includes[]=cover_art{Ratings}", ct);
        var root = doc.RootElement;
        var items = root.GetProperty("data").EnumerateArray().Select(m => ToTitle(m)).ToList();
        return (items, root.GetProperty("total").GetInt32());
    }

    async Task<List<MdxChapter>> FeedAsync(string mangaId, CancellationToken ct) =>
        await cache.Get($"mdx:feed:{mangaId}", TimeSpan.FromMinutes(15), async () =>
        {
            var all = new List<MdxChapter>();
            for (var offset = 0; offset <= MaxTotal; offset += 500)
            {
                using var doc = await GetAsync($"{Api}/manga/{mangaId}/feed?limit=500&offset={offset}" +
                                               "&translatedLanguage[]=en&order[chapter]=asc&includeEmptyPages=0" + Ratings,
                                               ct, allowMissing: true);
                if (doc is null) break;

                var root = doc.RootElement;
                foreach (var c in root.GetProperty("data").EnumerateArray())
                {
                    var a = c.GetProperty("attributes");
                    if (a.TryGetProperty("externalUrl", out var ext) && ext.ValueKind == JsonValueKind.String) continue;
                    all.Add(new MdxChapter(Str(c, "id")!, Str(a, "chapter"), Str(a, "title"), Date(a, "publishAt"), Num(a, "pages") ?? 0));
                }

                if (offset + 500 >= root.GetProperty("total").GetInt32()) break;
            }
            return all;
        }) ?? new List<MdxChapter>();

    Task<ChapterInfo?> ChapterInfoAsync(string id, CancellationToken ct) =>
        cache.Get($"mdx:c:{id}", TimeSpan.FromMinutes(30), async () =>
        {
            using var doc = await GetAsync($"{Api}/chapter/{id}", ct, allowMissing: true);
            if (doc is null) return null;

            var d = doc.RootElement.GetProperty("data");
            var mangaId = d.GetProperty("relationships").EnumerateArray()
                .Where(r => Str(r, "type") == "manga")
                .Select(r => Str(r, "id"))
                .FirstOrDefault();
            if (mangaId is null) return null;

            var a = d.GetProperty("attributes");
            return new ChapterInfo(id, Str(a, "chapter"), Str(a, "title"), mangaId);
        });

    Task<AtHome?> AtHomeAsync(string chapterId, CancellationToken ct) =>
        cache.Get($"mdx:ah:{chapterId}", TimeSpan.FromMinutes(10), async () =>
        {
            // MangaDex hands out short-lived image tokens, so this cache stays well under their lifetime
            using var doc = await GetAsync($"{Api}/at-home/server/{chapterId}", ct, allowMissing: true);
            if (doc is null) return null;

            var root = doc.RootElement;
            var c = root.GetProperty("chapter");
            return new AtHome(
                root.GetProperty("baseUrl").GetString()!,
                c.GetProperty("hash").GetString()!,
                Strings(c, "data"),
                Strings(c, "dataSaver"));
        });

    /// <summary>GET with one polite retry on 429. allowMissing returns null for 403/404 instead of throwing.</summary>
    async Task<JsonDocument?> GetAsync(string url, CancellationToken ct, bool allowMissing = false)
    {
        for (var attempt = 1; ; attempt++)
        {
            using var res = await http.GetAsync(url, ct);
            if (allowMissing && res.StatusCode is HttpStatusCode.NotFound or HttpStatusCode.Forbidden) return null;
            if (res.StatusCode == HttpStatusCode.TooManyRequests && attempt == 1)
            {
                await Task.Delay(1500, ct);
                continue;
            }

            res.EnsureSuccessStatusCode();
            return JsonDocument.Parse(await res.Content.ReadAsStringAsync(ct));
        }
    }

    async Task<(byte[] Bytes, string Type)?> FetchImageAsync(string url, CancellationToken ct)
    {
        // MangaDex hosts only, HTTPS only, so this can't be used to fetch arbitrary addresses
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps) return null;
        var host = uri.Host;
        if (!(host == "uploads.mangadex.org" || host.EndsWith(".mangadex.org") || host.EndsWith(".mangadex.network")))
            return null;

        using var res = await http.GetAsync(uri, ct);
        if (!res.IsSuccessStatusCode) return null;

        var type = res.Content.Headers.ContentType?.MediaType ?? "";
        if (!type.StartsWith("image/", StringComparison.Ordinal)) return null;

        return (await res.Content.ReadAsByteArrayAsync(ct), type);
    }

    static MdxTitle ToTitle(JsonElement m, bool full = false)
    {
        var id = Str(m, "id") ?? "";
        var a = m.GetProperty("attributes");

        string? cover = null, author = null, artist = null;
        if (m.TryGetProperty("relationships", out var rels))
        {
            foreach (var r in rels.EnumerateArray())
            {
                var ra = r.TryGetProperty("attributes", out var x) ? x : default;
                switch (Str(r, "type"))
                {
                    case "cover_art": cover ??= Str(ra, "fileName"); break;
                    case "author": author ??= Str(ra, "name"); break;
                    case "artist": artist ??= Str(ra, "name"); break;
                }
            }
        }

        var tags = new List<string>();
        if (a.TryGetProperty("tags", out var tagEls))
        {
            foreach (var t in tagEls.EnumerateArray())
            {
                var ta = t.GetProperty("attributes");
                if (Str(ta, "group") is ("genre" or "theme" or "format") && Lang(ta, "name") is { } n)
                    tags.Add(n);
            }
        }

        return new MdxTitle(
            id,
            EnglishTitle(a),
            cover is null ? null : $"/api/mdx/cover/{id}/{cover}",
            Cap(Str(a, "status")),
            Num(a, "year"),
            Str(a, "originalLanguage"),
            Str(a, "lastChapter"),
            Date(a, "updatedAt"),
            tags.Take(full ? 30 : 6).ToList(),
            author,
            artist,
            full ? Lang(a, "description") : null);
    }

    /// <summary>English title first, then an English alternative title, then the romanised original.</summary>
    static string EnglishTitle(JsonElement a)
    {
        var t = a.TryGetProperty("title", out var tt) ? tt : default;
        if (Str(t, "en") is { } en) return en;

        if (a.TryGetProperty("altTitles", out var alts) && alts.ValueKind == JsonValueKind.Array)
        {
            foreach (var alt in alts.EnumerateArray())
                if (Str(alt, "en") is { } altEn) return altEn;
        }

        var romanised = Str(t, "ja-ro") ?? Str(t, "ko-ro") ?? Str(t, "zh-ro");
        return romanised ?? Lang(a, "title") ?? "Untitled";
    }

    static string? Str(JsonElement e, string name) =>
        e.ValueKind == JsonValueKind.Object && e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String
            ? v.GetString()
            : null;

    static int? Num(JsonElement e, string name) =>
        e.ValueKind == JsonValueKind.Object && e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Number
            ? v.GetInt32()
            : null;

    static DateTime? Date(JsonElement e, string name) =>
        Str(e, name) is { } s && DateTime.TryParse(s, CultureInfo.InvariantCulture,
            DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out var dt)
            ? dt
            : null;

    static string[] Strings(JsonElement e, string name) =>
        e.GetProperty(name).EnumerateArray().Select(x => x.GetString()!).ToArray();

    /// <summary>MangaDex text fields look like {"en": "...", "ja-ro": "..."}: prefer English.</summary>
    static string? Lang(JsonElement parent, string name)
    {
        if (!parent.TryGetProperty(name, out var o) || o.ValueKind != JsonValueKind.Object) return null;
        if (Str(o, "en") is { } en) return en;
        foreach (var p in o.EnumerateObject())
            if (p.Value.ValueKind == JsonValueKind.String) return p.Value.GetString();
        return null;
    }

    static string Cap(string? s) =>
        string.IsNullOrEmpty(s) ? "" : char.ToUpperInvariant(s[0]) + s[1..];

    [GeneratedRegex("^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")]
    private static partial Regex IdRx();

    [GeneratedRegex(@"^[A-Za-z0-9._-]{1,200}\.(jpg|jpeg|png|gif|webp)$", RegexOptions.IgnoreCase)]
    private static partial Regex FileRx();
}
