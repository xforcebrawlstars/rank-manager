using ClubeManager.Api.Data;
using ClubeManager.Api.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace ClubeManager.Api.Services;

/// <summary>
/// Popula dados de demonstração quando Seed:Demo=true e o banco está vazio.
/// Em produção deixe Seed__Demo=false.
/// </summary>
public class SeedService(AppDbContext db, IConfiguration configuration, ILogger<SeedService> logger)
{
    private sealed record SeedMember(string Name, int[] Points, int[] ClubIndexes, int CurrentClubIndex);

    public async Task RunAsync(CancellationToken ct = default)
    {
        if (!configuration.GetValue("Seed:Demo", false)) return;

        if (await db.Clubs.AnyAsync(ct))
        {
            logger.LogInformation("Seed de demonstração ignorado: o banco já possui clubes.");
            return;
        }

        var now = DateTimeOffset.UtcNow;
        var clubNames = new[] { "Leões da Arena", "Águias do Norte", "Tubarões Azuis" };

        var clubs = clubNames
            .Select(name => new Club { Name = name, CreatedAt = now.AddDays(-120) })
            .ToList();

        var seasons = Enumerable.Range(1, 3)
            .Select(number => new Season
            {
                Number = number,
                Name = $"Temporada {number}",
                CreatedAt = now.AddDays(-30 * (4 - number))
            })
            .ToList();

        // ClubIndexes representa o clube do membro em cada temporada (permite simular trocas de clube).
        var definitions = new[]
        {
            new SeedMember("Rafael Costa",    new[] { 900, 1500, 2300 },   new[] { 0, 0, 0 }, 0),
            new SeedMember("Marina Alves",    new[] { 1250, 1800, 2750 },  new[] { 1, 1, 1 }, 1),
            new SeedMember("Lucas Prado",     new[] { 2300, 2900, 4100 },  new[] { 0, 0, 0 }, 0),
            new SeedMember("Beatriz Nunes",   new[] { 600, 950, 1700 },    new[] { 2, 2, 1 }, 1),
            new SeedMember("Diego Martins",   new[] { 3200, 3600, 5700 },  new[] { 1, 1, 1 }, 1),
            new SeedMember("Camila Rocha",    new[] { 450, 700, 1050 },    new[] { 2, 2, 2 }, 2),
            new SeedMember("Thiago Lima",     new[] { 5000, 6200, 8300 },  new[] { 0, 0, 0 }, 0),
            new SeedMember("Isabela Souza",   new[] { 1500, 1200, 2000 },  new[] { 1, 1, 1 }, 1),
            new SeedMember("Gustavo Reis",    new[] { 80, 280, 720 },      new[] { 2, 2, 2 }, 2),
            new SeedMember("Larissa Melo",    new[] { 7800, 8600, 10400 }, new[] { 1, 1, 1 }, 1),
            new SeedMember("André Farias",    new[] { 200, 400, 650 },     new[] { 0, 2, 2 }, 2),
            new SeedMember("Juliana Mendes",  new[] { 4000, 4700, 6100 },  new[] { 2, 2, 2 }, 2)
        };

        db.Clubs.AddRange(clubs);
        db.Seasons.AddRange(seasons);

        foreach (var definition in definitions)
        {
            var member = new Member
            {
                Name = definition.Name,
                CurrentClubId = clubs[definition.CurrentClubIndex].Id,
                CurrentClub = clubs[definition.CurrentClubIndex],
                CreatedAt = now.AddDays(-110)
            };

            db.Members.Add(member);

            for (var i = 0; i < seasons.Count; i++)
            {
                db.Scores.Add(new MemberSeasonScore
                {
                    MemberId = member.Id,
                    Member = member,
                    SeasonId = seasons[i].Id,
                    Season = seasons[i],
                    ClubId = clubs[definition.ClubIndexes[i]].Id,
                    Club = clubs[definition.ClubIndexes[i]],
                    Points = definition.Points[i],
                    CreatedAt = now.AddDays(-25 * (3 - i)),
                    UpdatedAt = now.AddDays(-25 * (3 - i))
                });
            }
        }

        await db.SaveChangesAsync(ct);

        logger.LogInformation(
            "Seed de demonstração criado: {Clubs} clubes, {Members} membros e {Seasons} temporadas.",
            clubs.Count,
            definitions.Length,
            seasons.Count);
    }
}
