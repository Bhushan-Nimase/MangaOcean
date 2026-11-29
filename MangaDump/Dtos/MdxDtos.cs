namespace MangaDump.Dtos;

// Titles are read live from MangaDex. Nothing here is stored in our database.

public record MdxTitle(
    string Id,
    string Title,
    string? Cover,
    string Status,
    int? Year,
    string? Origin,
    string? LastChapter,
    DateTime? UpdatedAt,
    List<string> Tags,
    string? Author,
    string? Artist,
    string? Description);

public record MdxChapter(string Id, string? Number, string? Title, DateTime? PublishedAt, int Pages);

public record MdxHome(List<MdxTitle> Trending, List<MdxTitle> Latest, List<MdxTitle> New);

public record MdxReader(
    string Id,
    string MangaId,
    string? MangaTitle,
    string? Number,
    string? Title,
    string Quality,
    string? PrevId,
    string? NextId,
    List<string> Pages);

// ---------- per-user state ----------

public record ToggleBody(bool Value);

public record MdxProgress(string ChapterId, string? ChapterNumber, int Page);

public record TitleStateDto(
    bool IsFollowing,
    bool IsLiked,
    string? LastChapterId,
    string? LastChapterNumber,
    int? LastPage,
    string? SeenLastChapter,
    string? LatestChapter,
    bool HasNew);

public record MdxLibraryItem(
    MdxTitle Title,
    bool IsFollowing,
    bool IsLiked,
    string? LastChapterId,
    string? LastChapterNumber,
    int? LastPage,
    DateTime? LastReadAt,
    bool HasNew);
