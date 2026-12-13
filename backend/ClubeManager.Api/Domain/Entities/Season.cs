namespace ClubeManager.Api.Domain.Entities;

public class Season
{
    public Guid Id { get; set; } = Guid.NewGuid();

    /// <summary>Número sequencial automático: 1, 2, 3...</summary>
    public int Number { get; set; }

    public string Name { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public List<MemberSeasonScore> Scores { get; set; } = new();
}
