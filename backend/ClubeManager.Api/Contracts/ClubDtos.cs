namespace ClubeManager.Api.Contracts;

public record ClubDto(Guid Id, string Name, int MemberCount, long TotalPoints, string? Color = null);

public record CreateClubRequest(string? Name, string? Color = null);

public record UpdateClubRequest(string? Name, string? Color = null);
