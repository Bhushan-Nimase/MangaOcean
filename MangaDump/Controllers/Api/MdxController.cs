using MangaDump.Services;
using Microsoft.AspNetCore.Mvc;

namespace MangaDump.Controllers.Api;

/// <summary>Public, read-only MangaDex browsing. Everything is fetched live and cached briefly.</summary>
[ApiController]
[Route("api/mdx")]
public class MdxController(MangaDexService md) : ControllerBase
{
    static readonly HashSet<string> Langs = ["ja", "ko", "zh", "zh-hk"];
    static readonly HashSet<string> Statuses = ["ongoing", "completed", "hiatus", "cancelled"];

    // GET api/mdx/home
    [HttpGet("home")]
    public Task<IActionResult> Home(CancellationToken ct) =>
        Run(async () => Ok(await md.HomeAsync(ct)));

    // GET api/mdx/titles?q=&lang=ko&status=ongoing&sort=followedCount|latest|new|title&page=1&pageSize=24
    [HttpGet("titles")]
    public Task<IActionResult> Titles(
        [FromQuery] string? q, [FromQuery] string? lang, [FromQuery] string? status, [FromQuery] string? sort,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 24, CancellationToken ct = default) =>
        Run(async () => Ok(await md.ListAsync(
            q?.Trim(),
            Langs.Contains(lang ?? "") ? lang : null,
            Statuses.Contains(status ?? "") ? status : null,
            SortKey(sort),
            Math.Max(1, page),
            Math.Clamp(pageSize, 1, 48),
            ct)));

    // GET api/mdx/titles/{id}
    [HttpGet("titles/{id}")]
    public Task<IActionResult> Title(string id, CancellationToken ct) => Run(async () =>
    {
        if (!MangaDexService.IsId(id)) return BadRequest();
        var t = await md.DetailAsync(id, ct);
        if (t is null) return NotFound();
        return Ok(t);
    });

    // GET api/mdx/titles/{id}/chapters?page=1&pageSize=50
    [HttpGet("titles/{id}/chapters")]
    public Task<IActionResult> Chapters(string id, [FromQuery] int page = 1, [FromQuery] int pageSize = 50,
        CancellationToken ct = default) => Run(async () =>
    {
        if (!MangaDexService.IsId(id)) return BadRequest();
        return Ok(await md.ChaptersAsync(id, Math.Max(1, page), Math.Clamp(pageSize, 1, 100), ct));
    });

    // GET api/mdx/chapters/{id}?quality=data|data-saver
    [HttpGet("chapters/{id}")]
    public Task<IActionResult> Reader(string id, [FromQuery] string? quality, CancellationToken ct = default) => Run(async () =>
    {
        if (!MangaDexService.IsId(id)) return BadRequest();
        var r = await md.ReaderAsync(id, quality == "data-saver" ? "data-saver" : "data", ct);
        if (r is null) return NotFound();
        return Ok(r);
    });

    // GET api/mdx/cover/{mangaId}/{file}?size=256|512   (proxied: MangaDex blocks direct linking)
    [HttpGet("cover/{mangaId}/{file}")]
    public Task<IActionResult> Cover(string mangaId, string file, [FromQuery] int? size, CancellationToken ct) => Run(async () =>
    {
        if (!MangaDexService.IsId(mangaId)) return BadRequest();
        var img = await md.CoverAsync(mangaId, file, size, ct);
        if (img is null) return NotFound();
        Response.Headers.CacheControl = "public, max-age=604800";
        return File(img.Value.Bytes, img.Value.Type);
    });

    // GET api/mdx/page/{chapterId}/data|data-saver/{index}   (page images, proxied)
    [HttpGet("page/{chapterId}/{quality}/{index:int}")]
    public Task<IActionResult> Page(string chapterId, string quality, int index, CancellationToken ct) => Run(async () =>
    {
        if (!MangaDexService.IsId(chapterId)) return BadRequest();
        var img = await md.PageAsync(chapterId, quality == "data-saver" ? "data-saver" : "data", index, ct);
        if (img is null) return NotFound();
        Response.Headers.CacheControl = "public, max-age=86400";
        return File(img.Value.Bytes, img.Value.Type);
    });

    static string SortKey(string? s) => s switch
    {
        "latest" => "latestUploadedChapter",
        "new" => "createdAt",
        "title" => "title",
        _ => "followedCount"
    };

    // Turns upstream failures into clear JSON errors instead of a 500
    async Task<IActionResult> Run(Func<Task<IActionResult>> action)
    {
        try
        {
            return await action();
        }
        catch (HttpRequestException)
        {
            return Problem(statusCode: StatusCodes.Status502BadGateway, title: "MangaDex didn't respond. Try again in a moment.");
        }
        catch (TaskCanceledException) when (!HttpContext.RequestAborted.IsCancellationRequested)
        {
            return Problem(statusCode: StatusCodes.Status504GatewayTimeout, title: "MangaDex took too long to respond.");
        }
    }
}
