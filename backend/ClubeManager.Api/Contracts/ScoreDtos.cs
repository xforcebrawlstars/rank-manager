namespace ClubeManager.Api.Contracts;

public record ScoreDto(
    Guid Id,
    Guid MemberId,
    string MemberName,
    Guid SeasonId,
    Guid ClubId,
    string ClubName,
    int Points,
    string Patente);

/// <summary>
/// ClubId é opcional. Em um novo lançamento, se omitido, usa o clube atual do membro.
/// Em uma edição, se omitido, mantém o clube já registrado naquela temporada.
/// </summary>
public record UpsertScoreRequest(int Points, Guid? ClubId);
