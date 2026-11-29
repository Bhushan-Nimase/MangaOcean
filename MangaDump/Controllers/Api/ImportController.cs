using MangaDump.Data;
using MangaDump.Dtos;
using MangaDump.Models;
using MangaDump.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MangaDump.Controllers.Api;

/// <summary>
/// Admin metadata import endpoints: single autofill search, cover downloader,
/// and rate-limited bulk background import for MangaDex (including manhwa filtering).
/// </summary>
[ApiController]
[Authorize(Roles = AppRoles.Admin)]
[Route("api/import")]
public class ImportController(
    ImportService import,
    BulkImportService bulk,
    AppDbContext db,
    IFileStorage storage,
    ContentCache content,
    ILogger<ImportController> logger) : ControllerBase
{
    // ---------- Single-manga Autofill Search ----------

    // GET api/import/search?source=anilist|mangadex&q=solo leveling
    [HttpGet("search")]
    public async Task<ActionResult<List<ImportCandidateDto>>> Search(
        [FromQuery] string source = "anilist", [FromQuery] string q = "", CancellationToken ct = default)
    {
        q = q.Trim();
        if (q.Length < 2 || q.Length > 100)
            return Problem(statusCode: StatusCodes.Status400BadRequest, title: "Type between 2 and 100 characters.");

        source = source.Equals("mangadex", StringComparison.OrdinalIgnoreCase) ? "mangadex" : "anilist";

        try
        {
            // 10-minute cache so repeated searches do not consume third-party rate limits
            return (await content.Get($"import:{source}:{q.ToLowerInvariant()}", TimeSpan.FromMinutes(10),
                () => import.SearchAsync(source, q, ct)))!;
        }
        catch (Exception e) when (e is HttpRequestException or System.Text.Json.JsonException
                                      || (e is TaskCanceledException && !ct.IsCancellationRequested))
        {
            logger.LogError(e, "Error fetching from {Source}", source);
            return Problem(
                statusCode: StatusCodes.Status502BadGateway,
                title: $"{(source == "mangadex" ? "MangaDex" : "AniList")} request failed. The upstream service may be busy or rate-limiting. Try again in a moment."
            );
        }
    }

    // POST api/import/cover   { "mangaId": 5, "url": "https://uploads.mangadex.org/..." }
    [HttpPost("cover")]
    public async Task<IActionResult> Cover([FromBody] CoverImportRequest request, CancellationToken ct)
    {
        var manga = await db.Mangas.FirstOrDefaultAsync(m => m.Id == request.MangaId, ct);
        if (manga is null) return NotFound();

        IFormFile? file = null;
        try { file = await import.FetchCoverAsync(request.Url, ct); }
        catch (Exception e) when (e is HttpRequestException || (e is TaskCanceledException && !ct.IsCancellationRequested))
        {
            logger.LogWarning(e, "Cover download failed from {Url}", request.Url);
        }

        string? error = "Couldn't download that cover image.";
        if (file is not null && storage.IsAllowedImage(file, out error))
        {
            var old = manga.CoverImageUrl;
            manga.CoverImageUrl = await storage.SaveAsync(file, "covers", ct);
            manga.UpdatedAt = DateTime.UtcNow;
            await db.SaveChangesAsync(ct);
            content.Clear();
            storage.Delete(old);

            return Ok(new { coverImageUrl = manga.CoverImageUrl });
        }

        return Problem(statusCode: StatusCodes.Status400BadRequest, title: error);
    }

    // ---------- Bulk MangaDex Import System ----------

    // POST api/import/bulk/start
    [HttpPost("bulk/start")]
    public IActionResult StartBulk([FromBody] BulkImportRequest request)
    {
        if (bulk.Start(request, out var message))
        {
            return Ok(new { success = true, message, status = bulk.GetStatus() });
        }

        return Conflict(new { success = false, message, status = bulk.GetStatus() });
    }

    // POST api/import/bulk/stop
    [HttpPost("bulk/stop")]
    public IActionResult StopBulk()
    {
        if (bulk.Stop(out var message))
        {
            return Ok(new { success = true, message, status = bulk.GetStatus() });
        }

        return BadRequest(new { success = false, message, status = bulk.GetStatus() });
    }

    // GET api/import/bulk/status
    [HttpGet("bulk/status")]
    public ActionResult<BulkImportStatusDto> GetBulkStatus()
    {
        return Ok(bulk.GetStatus());
    }

    // POST api/import/bulk/reset
    [HttpPost("bulk/reset")]
    public IActionResult ResetBulk()
    {
        bulk.Reset();
        return Ok(new { success = true, message = "Bulk import offset and state reset to 0.", status = bulk.GetStatus() });
    }

    // GET api/import/mangadex/health
    [HttpGet("mangadex/health")]
    public async Task<ActionResult<MangaDexHealthDto>> GetHealth(CancellationToken ct)
    {
        var health = await bulk.CheckHealthAsync(ct);
        return Ok(health);
    }
}
