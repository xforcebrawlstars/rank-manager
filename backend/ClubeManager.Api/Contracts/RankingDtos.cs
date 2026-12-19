namespace ClubeManager.Api.Contracts;

public record SeasonRankingEntryDto(
    int Position,
    Guid MemberId,
    string MemberName,
    Guid ClubId,
    string ClubName,
    int Points,
    string Patente,
    int? PreviousPoints,
    int? DeltaPoints,
    string? PointsTrend,
    string? PreviousPatente,
    string? TierChange,
    string? ClubColor = null);

public record SeasonRankingDto(
    SeasonDto Season,
    IReadOnlyList<SeasonRankingEntryDto> Ranking,
    int TotalMembers,
    long TotalPoints,
    int AveragePoints,
    string AverageRankName);

public record OverallRankingEntryDto(
    int Position,
    Guid MemberId,
    string MemberName,
    Guid? CurrentClubId,
    string? CurrentClubName,
    long TotalPoints,
    int SeasonsPlayed,
    double AveragePoints,
    int BestSeasonPoints,
    string BestSeasonName,
    int LastSeasonPoints,
    string? CurrentPatente,
    string? CurrentClubColor = null);

public record ClubRankingEntryDto(
    int Position,
    Guid ClubId,
    string ClubName,
    long TotalPoints,
    int ScoredParticipations,
    int AveragePoints,
    string RankName,
    string? ClubColor = null);

public record ClubRankingDto(
    Guid? SeasonId,
    SeasonDto? Season,
    IReadOnlyList<ClubRankingEntryDto> Ranking,
    long TotalPoints,
    int TotalParticipations,
    int AveragePoints,
    string AverageRankName);

public record EvolutionEntryDto(
    int Position,
    Guid MemberId,
    string MemberName,
    Guid ClubId,
    string ClubName,
    Guid SeasonId,
    int SeasonNumber,
    int Points,
    string Patente,
    int PreviousPoints,
    string PreviousPatente,
    int DeltaPoints,
    string PointsTrend,
    string TierChange,
    string? ClubColor = null);

public record EvolutionRankingDto(
    SeasonDto? Season,
    SeasonDto? PreviousSeason,
    IReadOnlyList<EvolutionEntryDto> Ranking);

public record TierCountDto(string Patente, int Level, int Count);

public record TierDistributionDto(SeasonDto? Season, IReadOnlyList<TierCountDto> Tiers);
