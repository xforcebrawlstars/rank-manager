namespace ClubeManager.Api.Contracts;

public record ClubDto(Guid Id, string Name, int MemberCount, long TotalPoints);

public record CreateClubRequest(string? Name);

public record UpdateClubRequest(string? Name);
