namespace ClubeManager.Api.Contracts;

public record LoginRequest(string? Username, string? Password);

public record LoginResponse(string Token, string Username, DateTimeOffset ExpiresAt);

public record SessionDto(string Username, string Role);
