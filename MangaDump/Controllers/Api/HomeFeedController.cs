using MangaDump.Data;
using MangaDump.Dtos;
using MangaDump.Helpers;
using MangaDump.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MangaDump.Controllers.Api;

/// <summary>Public home page feed (no login needed).</summary>
[ApiController]
[Route("api/home")]
public class HomeFeedController(AppDbContext db, ContentCache content) : ControllerBase
{
    // GET api/home   (4 queries once a minute instead of 4 per visitor)
    [HttpGet]
    public async Task<ActionResult<HomeDto>> Get(CancellationToken ct) =>
        (await content.Get("home", TimeSpan.FromSeconds(60), () => Load(ct)))!;

    async Task<HomeDto?> Load(CancellationToken ct)
    {
        var mangas = db.Mangas.AsNoTracking();

        // banner: the five most followed titles
        var featured = await mangas
            .OrderByDescending(m => m.LibraryEntries.Count(e => e.IsFollowing))
            .ThenByDescending(m => m.UpdatedAt)
            .Take(5)
            .Select(m => new FeaturedDto(
                m.Id,
                m.Title,
                m.Slug,
                m.CoverImageUrl,
                m.Description,
                m.Status,
                m.Genres.Select(g => g.Name).ToList(),
                m.LibraryEntries.Count(e => e.IsFollowing),
                m.LibraryEntries.Count(e => e.IsLiked),
                m.Chapters.Min(c => (decimal?)c.Number)))
            .ToListAsync(ct);

        // newest chapter first, only titles that have one
        var latest = await mangas
            .Where(m => m.Chapters.Any())
            .OrderByDescending(m => m.Chapters.Max(c => c.PublishedAt))
            .Take(24)
            .Select(MangaProjections.ListItem)
            .ToListAsync(ct);

        var top = await mangas
            .OrderByDescending(m => m.LibraryEntries.Count(e => e.IsFollowing))
            .ThenByDescending(m => m.LibraryEntries.Count(e => e.IsLiked))
            .ThenBy(m => m.Title)
            .Take(10)
            .Select(MangaProjections.ListItem)
            .ToListAsync(ct);

        var added = await mangas
            .OrderByDescending(m => m.CreatedAt)
            .Take(12)
            .Select(MangaProjections.ListItem)
            .ToListAsync(ct);

        return new HomeDto(featured, latest, top, added);
    }
}
