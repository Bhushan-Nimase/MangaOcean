using System.Linq.Expressions;
using MangaDump.Dtos;
using MangaDump.Models;

namespace MangaDump.Helpers;

public static class MangaProjections
{
    /// <summary>Card data for lists: cover, genres, newest chapter and how many people follow it.</summary>
    public static readonly Expression<Func<Manga, MangaListItemDto>> ListItem = m => new MangaListItemDto(
        m.Id,
        m.Title,
        m.Slug,
        m.CoverImageUrl,
        m.Status,
        m.Genres.Select(g => g.Name).ToList(),
        m.Chapters.Count,
        m.Chapters.Max(c => (decimal?)c.Number),
        m.Chapters.Max(c => (DateTime?)c.PublishedAt),
        m.LibraryEntries.Count(e => e.IsFollowing));
}
