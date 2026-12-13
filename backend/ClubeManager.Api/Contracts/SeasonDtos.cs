namespace ClubeManager.Api.Contracts;

public record SeasonDto(Guid Id, int Number, string Name, DateTimeOffset CreatedAt, int ScoredMembers);

public record CreateSeasonRequest(string? Name);

public record UpdateSeasonRequest(string? Name);
