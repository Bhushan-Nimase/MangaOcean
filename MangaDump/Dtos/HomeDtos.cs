using MangaDump.Models;

namespace MangaDump.Dtos;

/// <summary>Big banner entry on the home page.</summary>
public record FeaturedDto(
    int Id,
    string Title,
    string Slug,
    string? CoverImageUrl,
    string? Description,
    MangaStatus Status,
    List<string> Genres,
    int FollowerCount,
    int LikeCount,
    decimal? FirstChapterNumber);

/// <summary>Everything the home page shows, in one request.</summary>
public record HomeDto(
    List<FeaturedDto> Featured,
    List<MangaListItemDto> Latest,
    List<MangaListItemDto> TopFollowed,
    List<MangaListItemDto> NewlyAdded);
