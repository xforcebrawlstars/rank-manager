namespace ClubeManager.Api.Domain.Entities;

public class Club
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public List<Member> Members { get; set; } = new();
    public List<MemberSeasonScore> Scores { get; set; } = new();
}
