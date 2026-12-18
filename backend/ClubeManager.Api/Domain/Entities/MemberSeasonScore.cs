namespace ClubeManager.Api.Domain.Entities;

/// <summary>
/// Pontuação final de um membro em uma temporada.
/// O ClubId registra o clube do membro NO MOMENTO do lançamento, preservando o histórico.
/// As agregações por clube usam o clube atual do membro (Member.CurrentClubId).
/// </summary>
public class MemberSeasonScore
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid MemberId { get; set; }
    public Member Member { get; set; } = null!;

    public Guid SeasonId { get; set; }
    public Season Season { get; set; } = null!;

    public Guid ClubId { get; set; }
    public Club Club { get; set; } = null!;

    public int Points { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
}
