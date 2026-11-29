using MangaDump.Data;
using MangaDump.Dtos;
using MangaDump.Models;
using MangaDump.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MangaDump.Controllers.Api;

/// <summary>A member's follows, likes and reading progress for MangaDex titles. Login required.</summary>
[ApiController]
[Authorize]
[Route("api/mdx/me")]
public class MdxLibraryController(AppDbContext db, MangaDexService md) : ControllerBase
{
    string UserId => User.FindFirst("sub")!.Value;

    // GET api/mdx/me/titles/{id}
    [HttpGet("titles/{id}")]
    public async Task<IActionResult> State(string id, CancellationToken ct)
    {
        if (!MangaDexService.IsId(id)) return BadRequest();

        var title = await md.DetailAsync(id, ct);
        if (title is null) return NotFound();

        var row = await db.TitleStates.AsNoTracking()
            .FirstOrDefaultAsync(s => s.UserId == UserId && s.TitleId == id, ct) ?? new TitleState();
        return Ok(ToState(row, title.LastChapter));
    }

    // PUT api/mdx/me/titles/{id}/follow   { "value": true }
    [HttpPut("titles/{id}/follow")]
    public Task<IActionResult> Follow(string id, [FromBody] ToggleBody body, CancellationToken ct) =>
        Update(id, (s, t) =>
        {
            s.IsFollowing = body.Value;
            if (body.Value) s.SeenLastChapter ??= t.LastChapter; // start "caught up" when followed
        }, ct);

    // PUT api/mdx/me/titles/{id}/like   { "value": true }
    [HttpPut("titles/{id}/like")]
    public Task<IActionResult> Like(string id, [FromBody] ToggleBody body, CancellationToken ct) =>
        Update(id, (s, _) => s.IsLiked = body.Value, ct);

    // PUT api/mdx/me/titles/{id}/progress   { "chapterId": "...", "chapterNumber": "12", "page": 7 }
    [HttpPut("titles/{id}/progress")]
    public async Task<IActionResult> Progress(string id, [FromBody] MdxProgress body, CancellationToken ct)
    {
        if (!MangaDexService.IsId(body.ChapterId)) return BadRequest();

        return await Update(id, (s, _) =>
        {
            s.LastChapterId = body.ChapterId;
            s.LastChapterNumber = body.ChapterNumber;
            s.LastPage = Math.Max(1, body.Page);
            s.LastReadAt = DateTime.UtcNow;
        }, ct);
    }

    // POST api/mdx/me/titles/{id}/seen   (clears the "new chapter" badge)
    [HttpPost("titles/{id}/seen")]
    public Task<IActionResult> Seen(string id, CancellationToken ct) =>
        Update(id, (s, t) => s.SeenLastChapter = t.LastChapter, ct);

    // GET api/mdx/me/library?tab=following|liked|history&page=1&pageSize=24
    // Newly updated follows come first. Up to 500 of the user's titles are ranked.
    [HttpGet("library")]
    public async Task<IActionResult> Library(
        [FromQuery] string tab = "following", [FromQuery] int page = 1, [FromQuery] int pageSize = 24,
        CancellationToken ct = default)
    {
        var uid = UserId;
        var rows = db.TitleStates.AsNoTracking().Where(s => s.UserId == uid);
        rows = tab switch
        {
            "liked" => rows.Where(s => s.IsLiked),
            "history" => rows.Where(s => s.LastReadAt != null),
            _ => rows.Where(s => s.IsFollowing)
        };

        var recent = await rows.OrderByDescending(s => s.UpdatedAt).Take(500).ToListAsync(ct);
        var titles = await md.TitlesByIdsAsync(recent.Select(s => s.TitleId), ct);

        var items = recent
            .Where(s => titles.ContainsKey(s.TitleId))
            .Select(s =>
            {
                var t = titles[s.TitleId];
                var hasNew = s.IsFollowing && t.LastChapter is { } latest && latest != s.SeenLastChapter;
                return new MdxLibraryItem(t, s.IsFollowing, s.IsLiked, s.LastChapterId, s.LastChapterNumber,
                    s.LastPage, s.LastReadAt, hasNew);
            });

        var ranked = tab == "history"
            ? items.OrderByDescending(i => i.LastReadAt).ToList()
            : items.OrderByDescending(i => i.HasNew).ThenByDescending(i => i.Title.UpdatedAt).ToList();

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var pageItems = ranked.Skip((page - 1) * pageSize).Take(pageSize).ToList();
        return Ok(new PagedResult<MdxLibraryItem>(pageItems, page, pageSize, ranked.Count));
    }

    // ---------- helpers ----------

    /// <summary>Finds or creates the user's row for a title, applies a change and returns the new state.</summary>
    async Task<IActionResult> Update(string id, Action<TitleState, MdxTitle> apply, CancellationToken ct)
    {
        if (!MangaDexService.IsId(id)) return BadRequest();

        var title = await md.DetailAsync(id, ct);
        if (title is null) return NotFound();

        for (var attempt = 0; ; attempt++)
        {
            var row = await db.TitleStates.FirstOrDefaultAsync(s => s.UserId == UserId && s.TitleId == id, ct);
            if (row is null)
            {
                row = new TitleState { UserId = UserId, TitleId = id };
                db.TitleStates.Add(row);
            }

            apply(row, title);
            row.UpdatedAt = DateTime.UtcNow;

            try
            {
                await db.SaveChangesAsync(ct);
                return Ok(ToState(row, title.LastChapter));
            }
            catch (DbUpdateException) when (attempt == 0)
            {
                // two requests raced to create the same row: reload it and apply again
                db.ChangeTracker.Clear();
            }
        }
    }

    static TitleStateDto ToState(TitleState s, string? latest) => new(
        s.IsFollowing,
        s.IsLiked,
        s.LastChapterId,
        s.LastChapterNumber,
        s.LastPage,
        s.SeenLastChapter,
        latest,
        s.IsFollowing && latest is not null && latest != s.SeenLastChapter);
}
