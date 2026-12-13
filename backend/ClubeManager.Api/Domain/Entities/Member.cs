namespace ClubeManager.Api.Domain.Entities;

public class Member
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;

    /// <summary>Clube atual do membro. Trocar este vínculo não apaga o histórico.</summary>
    public Guid CurrentClubId { get; set; }
    public Club CurrentClub { get; set; } = null!;

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public List<MemberSeasonScore> Scores { get; set; } = new();
}
