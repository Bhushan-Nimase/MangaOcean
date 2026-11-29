using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using MangaDump.Dtos;

namespace MangaDump.Services;

/// <summary>
/// Metadata lookups (AniList, MangaDex): titles, descriptions, genres and covers.
/// Never chapter images. Used by the Create-manga autofill and by the bulk catalog import.
/// </summary>
public partial class ImportService(HttpClient http)
{
    // covers can only be fetched from these hosts, so nothing can be pointed at internal addresses
    static readonly HashSet<string> CoverHosts = new(StringComparer.OrdinalIgnoreCase)
        { "s4.anilist.co", "uploads.mangadex.org" };

    const long MaxCover = 10_000_000;

    public Task<List<ImportCandidateDto>> SearchAsync(string source, string q, CancellationToken ct) =>
        source == "mangadex" ? MangaDexSearchAsync(q, ct) : AniListAsync(q, ct);

    // ---------- AniList (GraphQL, no key) ----------

    async Task<List<ImportCandidateDto>> AniListAsync(string q, CancellationToken ct)
    {
        const string gql = "query($q:String){Page(perPage:8){media(search:$q,type:MANGA,isAdult:false,sort:SEARCH_MATCH){" +
            "id title{romaji english} description status startDate{year} countryOfOrigin genres coverImage{extraLarge large} " +
            "staff(perPage:8,sort:RELEVANCE){edges{role node{name{full}}}}}}}";

        using var res = await http.PostAsJsonAsync("https://graphql.anilist.co", new { query = gql, variables = new { q } }, ct);
        res.EnsureSuccessStatusCode();
        using var doc = await JsonDocument.ParseAsync(await res.Content.ReadAsStreamAsync(ct), cancellationToken: ct);

        var list = new List<ImportCandidateDto>();
        foreach (var m in doc.RootElement.GetProperty("data").GetProperty("Page").GetProperty("media").EnumerateArray())
        {
            var t = m.GetProperty("title");
            var title = Str(t, "english") ?? Str(t, "romaji");
            if (title is null) continue;

            // "Story", "Art" or "Story & Art" credits
            string? author = null, artist = null;
            if (m.TryGetProperty("staff", out var staff) && staff.ValueKind == JsonValueKind.Object)
            {
                foreach (var edge in staff.GetProperty("edges").EnumerateArray())
                {
                    var role = Str(edge, "role") ?? "";
                    var name = Str(edge.GetProperty("node").GetProperty("name"), "full");
                    if (name is null) continue;
                    if (author is null && role.Contains("Story", StringComparison.OrdinalIgnoreCase)) author = name;
                    if (artist is null && role.Contains("Art", StringComparison.OrdinalIgnoreCase)) artist = name;
                }
            }

            string? cover = null;
            if (m.TryGetProperty("coverImage", out var ci)) cover = Str(ci, "extraLarge") ?? Str(ci, "large");

            int? year = null;
            if (m.TryGetProperty("startDate", out var sd) && sd.ValueKind == JsonValueKind.Object) year = Num(sd, "year");

            var genres = m.TryGetProperty("genres", out var g) && g.ValueKind == JsonValueKind.Array
                ? g.EnumerateArray().Select(x => x.GetString()).OfType<string>().ToList()
                : [];

            list.Add(new("anilist", m.GetProperty("id").GetInt32().ToString(), Cut(title, 300),
                Clean(Str(m, "description")), author, artist, Status(Str(m, "status")), year,
                Str(m, "countryOfOrigin"), cover, genres));
        }
        return list;
    }

    // ---------- MangaDex (REST, no key for reading) ----------

    const string MdFields = "&contentRating[]=safe&contentRating[]=suggestive" +
                            "&includes[]=cover_art&includes[]=author&includes[]=artist";

    async Task<List<ImportCandidateDto>> MangaDexSearchAsync(string q, CancellationToken ct) =>
        (await MangaDexFetchAsync("https://api.mangadex.org/manga?limit=8&order[relevance]=desc" + MdFields +
                                  "&title=" + Uri.EscapeDataString(q), ct)).Items;

    /// <summary>
    /// One page of the catalogue for bulk import: titles that have readable English chapters,
    /// most followed first. lang is the ORIGINAL language: ja = manga, ko = manhwa, zh = manhua.
    /// MangaDex only allows offset + limit up to 10,000.
    /// </summary>
    public Task<(List<ImportCandidateDto> Items, int Total)> MangaDexPageAsync(string lang, int offset, int limit, CancellationToken ct) =>
        MangaDexFetchAsync($"https://api.mangadex.org/manga?limit={limit}&offset={offset}" +
                           $"&originalLanguage[]={Uri.EscapeDataString(lang)}" +
                           "&availableTranslatedLanguage[]=en&hasAvailableChapters=true&order[followedCount]=desc" + MdFields, ct);

    async Task<(List<ImportCandidateDto> Items, int Total)> MangaDexFetchAsync(string url, CancellationToken ct)
    {
        using var res = await http.GetAsync(url, ct);
        res.EnsureSuccessStatusCode();
        using var doc = await JsonDocument.ParseAsync(await res.Content.ReadAsStreamAsync(ct), cancellationToken: ct);

        var items = new List<ImportCandidateDto>();
        foreach (var m in doc.RootElement.GetProperty("data").EnumerateArray())
            if (ParseMangaDex(m) is { } c) items.Add(c);

        return (items, Num(doc.RootElement, "total") ?? items.Count);
    }

    static ImportCandidateDto? ParseMangaDex(JsonElement m)
    {
        var id = Str(m, "id");
        var a = m.GetProperty("attributes");
        var title = Lang(a, "title");
        if (id is null || title is null) return null;

        string? cover = null, author = null, artist = null;
        foreach (var r in m.GetProperty("relationships").EnumerateArray())
        {
            if (!r.TryGetProperty("attributes", out var ra) || ra.ValueKind != JsonValueKind.Object) continue;
            switch (Str(r, "type"))
            {
                case "cover_art" when Str(ra, "fileName") is { } file:
                    cover = $"https://uploads.mangadex.org/covers/{id}/{file}.512.jpg";
                    break;
                case "author": author ??= Str(ra, "name"); break;
                case "artist": artist ??= Str(ra, "name"); break;
            }
        }

        var genres = new List<string>();
        if (a.TryGetProperty("tags", out var tags) && tags.ValueKind == JsonValueKind.Array)
        {
            foreach (var tag in tags.EnumerateArray())
            {
                var ta = tag.GetProperty("attributes");
                if (Str(ta, "group") == "genre" && Lang(ta, "name") is { } n) genres.Add(n);
            }
        }

        var origin = Str(a, "originalLanguage") switch { "ja" => "JP", "ko" => "KR", "zh" or "zh-hk" => "CN", _ => null };

        return new("mangadex", id, Cut(title, 300), Clean(Lang(a, "description")), author, artist,
            Status(Str(a, "status")), Num(a, "year"), origin, cover, genres);
    }

    // ---------- cover download ----------

    /// <summary>Downloads a cover from an allowed host (HTTPS, no redirects, 10 MB max). Null if anything is off.</summary>
    public async Task<IFormFile?> FetchCoverAsync(string url, CancellationToken ct)
    {
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps || !CoverHosts.Contains(uri.Host))
            return null;

        using var res = await http.GetAsync(uri, HttpCompletionOption.ResponseHeadersRead, ct);
        if (!res.IsSuccessStatusCode || res.Content.Headers.ContentLength > MaxCover) return null;

        await using var body = await res.Content.ReadAsStreamAsync(ct);
        var ms = new MemoryStream();
        var buf = new byte[81920];
        int n;
        while ((n = await body.ReadAsync(buf, ct)) > 0)
        {
            ms.Write(buf, 0, n);
            if (ms.Length > MaxCover) return null;
        }

        var ext = Path.GetExtension(uri.AbsolutePath);
        return new FormFile(ms, 0, ms.Length, "file", "cover" + (string.IsNullOrEmpty(ext) ? ".jpg" : ext));
    }

    // ---------- small helpers ----------

    static string? Str(JsonElement e, string name) =>
        e.ValueKind == JsonValueKind.Object && e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString() : null;

    static int? Num(JsonElement e, string name) =>
        e.ValueKind == JsonValueKind.Object && e.TryGetProperty(name, out var v) && v.ValueKind == JsonValueKind.Number ? v.GetInt32() : null;

    /// <summary>MangaDex text fields are {"en": "...", "ja-ro": "..."}: prefer English, else the first one.</summary>
    static string? Lang(JsonElement parent, string name)
    {
        if (!parent.TryGetProperty(name, out var o) || o.ValueKind != JsonValueKind.Object) return null;
        if (Str(o, "en") is { } en) return en;
        foreach (var p in o.EnumerateObject())
            if (p.Value.ValueKind == JsonValueKind.String) return p.Value.GetString();
        return null;
    }

    static string Status(string? s) => (s ?? "").ToUpperInvariant() switch
    {
        "FINISHED" or "COMPLETED" => "Completed",
        "CANCELLED" => "Cancelled",
        "HIATUS" => "Hiatus",
        _ => "Ongoing"
    };

    static string Cut(string s, int max) => s.Length <= max ? s : s[..max];

    // AniList descriptions contain <br> and <i> tags
    static string? Clean(string? s)
    {
        if (string.IsNullOrWhiteSpace(s)) return null;
        s = WebUtility.HtmlDecode(Tags().Replace(LineBreaks().Replace(s, "\n"), "")).Trim();
        return s.Length == 0 ? null : Cut(s, 5000);
    }

    [GeneratedRegex(@"<br\s*/?>", RegexOptions.IgnoreCase)]
    private static partial Regex LineBreaks();

    [GeneratedRegex("<[^>]+>")]
    private static partial Regex Tags();
}
