using MangaDump.Data;
using MangaDump.Dtos;
using MangaDump.Models;
using MangaDump.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MangaDump.Controllers.Api;

[ApiController]
public class ChaptersController(AppDbContext db, IFileStorage storage, ContentCache content) : ControllerBase
{
    // GET api/manga/one-piece/chapters/12.5   -> everything the reader screen needs
    [HttpGet("api/manga/{slug}/chapters/{number:decimal}")]
    public async Task<ActionResult<ChapterReaderDto>> Read(string slug, decimal number, CancellationToken ct)
    {
        // pages + previous/next in one round trip; cached until an admin edit (the key space is capped)
        var dto = await content.Get($"read:{slug.ToLowerInvariant()}:{number}", TimeSpan.FromMinutes(10), () =>
            db.Chapters
                .AsNoTracking()
                .Where(c => c.Manga.Slug == slug && c.Number == number)
                .Select(c => new ChapterReaderDto(
                    c.Id,
                    c.MangaId,
                    c.Manga.Title,
                    c.Manga.Slug,
                    c.Number,
                    c.Title,
                    c.PublishedAt,
                    c.Pages.OrderBy(p => p.PageNumber).Select(p => new PageDto(p.Id, p.PageNumber, p.ImageUrl)).ToList(),
                    c.Manga.Chapters.Where(x => x.Number < c.Number).OrderByDescending(x => x.Number)
                        .Select(x => (decimal?)x.Number).FirstOrDefault(),
                    c.Manga.Chapters.Where(x => x.Number > c.Number).OrderBy(x => x.Number)
                        .Select(x => (decimal?)x.Number).FirstOrDefault()))
                .FirstOrDefaultAsync(ct));

        if (dto is null) return NotFound();
        return dto;
    }

    // GET api/chapters/7
    [HttpGet("api/chapters/{id:int}")]
    public async Task<ActionResult<ChapterSummaryDto>> GetById(int id, CancellationToken ct)
    {
        var dto = await GetSummaryAsync(id, ct);
        if (dto is null) return NotFound();
        return dto;
    }

    // POST api/manga/5/chapters
    [Authorize(Roles = AppRoles.Admin)]
    [HttpPost("api/manga/{mangaId:int}/chapters")]
    public async Task<ActionResult<ChapterSummaryDto>> Create(int mangaId, ChapterRequest request, CancellationToken ct)
    {
        if (!await db.Mangas.AnyAsync(m => m.Id == mangaId, ct))
            return NotFound();

        if (await db.Chapters.AnyAsync(c => c.MangaId == mangaId && c.Number == request.Number, ct))
            return Duplicate(request.Number);

        var chapter = new Chapter { MangaId = mangaId, Number = request.Number, Title = request.Title };

        db.Chapters.Add(chapter);
        await db.SaveChangesAsync(ct);
        await TouchAsync(mangaId, ct);

        var dto = new ChapterSummaryDto(chapter.Id, chapter.Number, chapter.Title, chapter.PublishedAt, 0);
        return CreatedAtAction(nameof(GetById), new { id = chapter.Id }, dto);
    }

    // PUT api/chapters/7
    [Authorize(Roles = AppRoles.Admin)]
    [HttpPut("api/chapters/{id:int}")]
    public async Task<ActionResult<ChapterSummaryDto>> Update(int id, ChapterRequest request, CancellationToken ct)
    {
        var chapter = await db.Chapters.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (chapter is null) return NotFound();

        if (await db.Chapters.AnyAsync(c => c.MangaId == chapter.MangaId && c.Number == request.Number && c.Id != id, ct))
            return Duplicate(request.Number);

        chapter.Number = request.Number;
        chapter.Title = request.Title;
        await db.SaveChangesAsync(ct);
        await TouchAsync(chapter.MangaId, ct);

        var pages = await db.ChapterPages.CountAsync(p => p.ChapterId == id, ct);
        return new ChapterSummaryDto(chapter.Id, chapter.Number, chapter.Title, chapter.PublishedAt, pages);
    }

    // DELETE api/chapters/7
    [Authorize(Roles = AppRoles.Admin)]
    [HttpDelete("api/chapters/{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var mangaId = await db.Chapters
            .Where(c => c.Id == id)
            .Select(c => (int?)c.MangaId)
            .FirstOrDefaultAsync(ct);

        if (mangaId is null) return NotFound();

        var files = await db.ChapterPages
            .Where(p => p.ChapterId == id)
            .Select(p => p.ImageUrl)
            .ToListAsync(ct);

        // its pages go with it (cascade)
        await db.Chapters.Where(c => c.Id == id).ExecuteDeleteAsync(ct);
        await TouchAsync(mangaId.Value, ct);

        foreach (var url in files) storage.Delete(url);

        return NoContent();
    }

    // POST api/chapters/7/pages   (multipart/form-data, field name: files, can repeat)
    // Pages are numbered in the order the files are sent, continuing after the last existing page.
    [Authorize(Roles = AppRoles.Admin)]
    [HttpPost("api/chapters/{id:int}/pages")]
    [RequestSizeLimit(300_000_000)]
    [RequestFormLimits(MultipartBodyLengthLimit = 300_000_000)]
    public async Task<ActionResult<List<PageDto>>> UploadPages(
        int id, [FromForm] List<IFormFile> files, CancellationToken ct)
    {
        var mangaId = await db.Chapters
            .Where(c => c.Id == id)
            .Select(c => (int?)c.MangaId)
            .FirstOrDefaultAsync(ct);

        if (mangaId is null) return NotFound();

        if (files.Count == 0)
            return Problem(statusCode: StatusCodes.Status400BadRequest, title: "No files were uploaded.");

        foreach (var file in files)
        {
            if (!storage.IsAllowedImage(file, out var error))
                return Problem(statusCode: StatusCodes.Status400BadRequest, title: error);
        }

        var next = (await db.ChapterPages
            .Where(p => p.ChapterId == id)
            .MaxAsync(p => (int?)p.PageNumber, ct) ?? 0) + 1;

        var urls = new List<string>(files.Count);
        var pages = new List<ChapterPage>(files.Count);

        try
        {
            foreach (var file in files)
            {
                var url = await storage.SaveAsync(file, $"pages/{id}", ct);
                urls.Add(url);
                pages.Add(new ChapterPage { ChapterId = id, PageNumber = next++, ImageUrl = url });
            }

            db.ChapterPages.AddRange(pages); // one batched INSERT round trip
            await db.SaveChangesAsync(ct);
        }
        catch
        {
            // no orphaned files if anything failed
            foreach (var url in urls) storage.Delete(url);
            throw;
        }

        await TouchAsync(mangaId.Value, ct);

        return pages.Select(p => new PageDto(p.Id, p.PageNumber, p.ImageUrl)).ToList();
    }

    // DELETE api/pages/55
    [Authorize(Roles = AppRoles.Admin)]
    [HttpDelete("api/pages/{id:int}")]
    public async Task<IActionResult> DeletePage(int id, CancellationToken ct)
    {
        var url = await db.ChapterPages
            .Where(p => p.Id == id)
            .Select(p => p.ImageUrl)
            .FirstOrDefaultAsync(ct);

        if (url is null) return NotFound();

        await db.ChapterPages.Where(p => p.Id == id).ExecuteDeleteAsync(ct);
        content.Clear();
        storage.Delete(url);

        return NoContent();
    }

    // ---------- helpers ----------

    Task<ChapterSummaryDto?> GetSummaryAsync(int id, CancellationToken ct) =>
        db.Chapters
            .AsNoTracking()
            .Where(c => c.Id == id)
            .Select(c => new ChapterSummaryDto(c.Id, c.Number, c.Title, c.PublishedAt, c.Pages.Count))
            .FirstOrDefaultAsync(ct);

    ObjectResult Duplicate(decimal number) =>
        Problem(statusCode: StatusCodes.Status409Conflict, title: $"Chapter {number} already exists for this manga.");

    // bumps "last updated" on the manga and drops cached reads
    async Task TouchAsync(int mangaId, CancellationToken ct)
    {
        await db.Mangas
            .Where(m => m.Id == mangaId)
            .ExecuteUpdateAsync(s => s.SetProperty(m => m.UpdatedAt, DateTime.UtcNow), ct);
        content.Clear();
    }
}
