using System.ComponentModel.DataAnnotations;

namespace MangaDump.Dtos;

/// <summary>One search hit from AniList or MangaDex, shaped like the Create-manga form.</summary>
public record ImportCandidateDto(
    string Source,
    string ExternalId,
    string Title,
    string? Description,
    string? Author,
    string? Artist,
    string Status,
    int? Year,
    string? Origin,
    string? CoverUrl,
    List<string> Genres);

public class CoverImportRequest
{
    [Range(1, int.MaxValue)]
    public int MangaId { get; set; }

    [Required, StringLength(500)]
    public string Url { get; set; } = string.Empty;
}

public class BulkImportRequest
{
    /// <summary>Import mode: "manhwa" (default), "incremental", "resume", "custom", "ids"</summary>
    public string Mode { get; set; } = "manhwa";

    /// <summary>Language filter: "ko" for Manhwa, "ja" for Manga, "zh" for Manhua</summary>
    public string? OriginalLanguage { get; set; } = "ko";

    public string? Title { get; set; }
    public string? Tag { get; set; }
    public string? Status { get; set; }

    public int? StartOffset { get; set; }
    public DateTime? UpdatedAtSince { get; set; }

    /// <summary>Whether to download and store cover art locally (avoids hotlinking)</summary>
    public bool DownloadCovers { get; set; } = true;

    /// <summary>Optional limit on total items to import in this run (null for unlimited)</summary>
    public int? MaxRecords { get; set; }

    /// <summary>Curated MangaDex UUIDs if mode == "ids"</summary>
    public List<string>? CuratedIds { get; set; }
}

public record BulkImportStatusDto(
    bool IsRunning,
    string Status,
    string Mode,
    int CurrentOffset,
    int TotalFetched,
    int TotalSaved,
    int TotalUpdated,
    int TotalSkipped,
    int? EstimatedTotal,
    DateTime? LastSyncUtc,
    string? LastError,
    DateTime? StartedAtUtc,
    List<string> RecentLogs);

public record MangaDexHealthDto(
    bool IsHealthy,
    int StatusCode,
    long LatencyMs,
    string Message,
    string UserAgent);
