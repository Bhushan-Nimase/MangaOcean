namespace MangaDump.Models;

/// <summary>
/// A user's follow, like and reading position for one MangaDex title.
/// Titles themselves aren't stored; only the user's state is.
/// </summary>
public class TitleState
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    public string TitleId { get; set; } = string.Empty; // MangaDex manga id

    public bool IsFollowing { get; set; }
    public bool IsLiked { get; set; }

    public string? LastChapterId { get; set; }      // MangaDex chapter id
    public string? LastChapterNumber { get; set; }  // "12" or "12.5"
    public int? LastPage { get; set; }
    public DateTime? LastReadAt { get; set; }

    /// <summary>The title's latest chapter number when the user last looked. Anything newer is "new".</summary>
    public string? SeenLastChapter { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public AppUser User { get; set; } = null!;
}
