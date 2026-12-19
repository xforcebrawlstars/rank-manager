namespace ClubeManager.Api.Contracts;

public record MemberDto(
    Guid Id,
    string Name,
    Guid CurrentClubId,
    string CurrentClubName,
    DateTimeOffset CreatedAt,
    int SeasonsPlayed,
    long TotalPoints,
    int? LastSeasonPoints,
    string? LastPatente,
    string? CurrentClubColor = null);

public record CreateMemberRequest(string? Name, Guid ClubId);

public record UpdateMemberRequest(string? Name, Guid? ClubId);

public record MemberHistoryEntryDto(
    Guid SeasonId,
    int SeasonNumber,
    string SeasonName,
    Guid ClubId,
    string ClubName,
    int Points,
    string Patente,
    int? PreviousPoints,
    int? DeltaPoints,
    string? PointsTrend,
    string? PreviousPatente,
    string? TierChange);

public record MemberDetailDto(MemberDto Member, IReadOnlyList<MemberHistoryEntryDto> History);
