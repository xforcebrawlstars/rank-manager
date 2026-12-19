using ClubeManager.Api.Contracts;
using ClubeManager.Api.Data;
using ClubeManager.Api.Domain;
using ClubeManager.Api.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace ClubeManager.Api.Services;

public class RankingService(AppDbContext db)
{
    public async Task<IReadOnlyList<SeasonDto>> GetSeasonsAsync(CancellationToken ct = default)
    {
        var seasons = await db.Seasons.AsNoTracking().OrderBy(s => s.Number).ToListAsync(ct);

        var counts = await db.Scores.AsNoTracking()
            .GroupBy(s => s.SeasonId)
            .Select(g => new { SeasonId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.SeasonId, x => x.Count, ct);

        return seasons
            .Select(s => new SeasonDto(s.Id, s.Number, s.Name, s.CreatedAt, counts.GetValueOrDefault(s.Id)))
            .ToList();
    }

    public async Task<SeasonDto?> GetSeasonAsync(Guid id, CancellationToken ct = default)
    {
        var season = await db.Seasons.AsNoTracking().FirstOrDefaultAsync(s => s.Id == id, ct);
        if (season is null) return null;

        var count = await db.Scores.AsNoTracking().CountAsync(s => s.SeasonId == id, ct);
        return new SeasonDto(season.Id, season.Number, season.Name, season.CreatedAt, count);
    }

    /// <summary>Ranking geral da temporada, com evolução em relação à temporada anterior.</summary>
    public async Task<SeasonRankingDto?> GetSeasonRankingAsync(Guid seasonId, CancellationToken ct = default)
    {
        var season = await db.Seasons.AsNoTracking().FirstOrDefaultAsync(s => s.Id == seasonId, ct);
        if (season is null) return null;

        var scores = await db.Scores.AsNoTracking()
            .Where(s => s.SeasonId == seasonId)
            .Include(s => s.Member)
                .ThenInclude(m => m.CurrentClub)
            .ToListAsync(ct);

        var previousSeason = await db.Seasons.AsNoTracking()
            .Where(s => s.Number < season.Number)
            .OrderByDescending(s => s.Number)
            .FirstOrDefaultAsync(ct);

        var previousByMember = new Dictionary<Guid, int>();
        if (previousSeason is not null)
        {
            previousByMember = await db.Scores.AsNoTracking()
                .Where(s => s.SeasonId == previousSeason.Id)
                .ToDictionaryAsync(s => s.MemberId, s => s.Points, ct);
        }

        var ordered = scores
            .OrderByDescending(s => s.Points)
            .ThenBy(s => s.Member.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();

        var ranking = ordered.Select((score, index) =>
        {
            var hasPrevious = previousByMember.TryGetValue(score.MemberId, out var previousPoints);
            var delta = hasPrevious ? score.Points - previousPoints : (int?)null;

            return new SeasonRankingEntryDto(
                index + 1,
                score.MemberId,
                score.Member.Name,
                score.Member.CurrentClubId,
                score.Member.CurrentClub.Name,
                score.Points,
                RankCalculator.GetName(score.Points),
                hasPrevious ? previousPoints : null,
                delta,
                hasPrevious ? RankCalculator.GetPointsTrend(previousPoints, score.Points) : null,
                hasPrevious ? RankCalculator.GetName(previousPoints) : null,
                hasPrevious ? RankCalculator.GetTierChange(previousPoints, score.Points) : null,
                ClubColor.Resolve(score.Member.CurrentClub.Color));
        }).ToList();

        var totalPoints = scores.Sum(s => (long)s.Points);
        var averagePoints = CalculateAverage(totalPoints, scores.Count);

        return new SeasonRankingDto(
            new SeasonDto(season.Id, season.Number, season.Name, season.CreatedAt, scores.Count),
            ranking,
            scores.Count,
            totalPoints,
            averagePoints,
            RankCalculator.GetName(averagePoints));
    }

    /// <summary>Ranking acumulado: soma de todas as pontuações de cada membro.</summary>
    public async Task<IReadOnlyList<OverallRankingEntryDto>> GetOverallRankingAsync(CancellationToken ct = default)
    {
        var members = await db.Members.AsNoTracking()
            .Include(m => m.CurrentClub)
            .ToListAsync(ct);

        var scores = await db.Scores.AsNoTracking()
            .Include(s => s.Season)
            .ToListAsync(ct);

        var byMember = scores
            .GroupBy(s => s.MemberId)
            .ToDictionary(g => g.Key, g => g.OrderBy(s => s.Season.Number).ToList());

        var items = new List<OverallRankingEntryDto>();

        foreach (var member in members)
        {
            if (!byMember.TryGetValue(member.Id, out var list) || list.Count == 0) continue;

            var total = list.Sum(s => (long)s.Points);
            var best = list.OrderByDescending(s => s.Points).ThenByDescending(s => s.Season.Number).First();
            var last = list[^1];

            items.Add(new OverallRankingEntryDto(
                0,
                member.Id,
                member.Name,
                member.CurrentClubId,
                member.CurrentClub.Name,
                total,
                list.Count,
                Math.Round((double)total / list.Count, 1),
                best.Points,
                best.Season.Name,
                last.Points,
                RankCalculator.GetName(last.Points),
                ClubColor.Resolve(member.CurrentClub.Color)));
        }

        return items
            .OrderByDescending(x => x.TotalPoints)
            .ThenByDescending(x => x.SeasonsPlayed)
            .ThenBy(x => x.MemberName, StringComparer.OrdinalIgnoreCase)
            .Select((x, index) => x with { Position = index + 1 })
            .ToList();
    }

    /// <summary>Ranking de clubes por temporada ou acumulado.</summary>
    public async Task<ClubRankingDto> GetClubRankingAsync(Guid? seasonId, CancellationToken ct = default)
    {
        SeasonDto? seasonDto = null;

        if (seasonId is not null)
        {
            var season = await db.Seasons.AsNoTracking().FirstOrDefaultAsync(s => s.Id == seasonId, ct);
            if (season is null)
            {
                return new ClubRankingDto(
                    seasonId,
                    null,
                    Array.Empty<ClubRankingEntryDto>(),
                    0,
                    0,
                    0,
                    RankCalculator.GetName(0));
            }

            var count = await db.Scores.AsNoTracking().CountAsync(s => s.SeasonId == seasonId, ct);
            seasonDto = new SeasonDto(season.Id, season.Number, season.Name, season.CreatedAt, count);
        }

        var clubs = await db.Clubs.AsNoTracking().OrderBy(c => c.Name).ToListAsync(ct);

        var query = db.Scores.AsNoTracking().AsQueryable();
        if (seasonId is not null) query = query.Where(s => s.SeasonId == seasonId);

        var scores = await query
            .Select(s => new { ClubId = s.Member.CurrentClubId, s.MemberId, s.Points })
            .ToListAsync(ct);

        // Os pontos acompanham o clube ATUAL do membro. O ClubId gravado no
        // lançamento é histórico e não deve manter pontos no clube antigo após
        // uma transferência.
        // Cada linha de Score é uma participação pontuada. No Acumulado, somar as
        // participações de todas as temporadas evita dividir pontos de várias
        // temporadas pela quantidade de membros únicos.
        var grouped = scores.GroupBy(s => s.ClubId).ToDictionary(
            g => g.Key,
            g => new
            {
                Total = g.Sum(x => (long)x.Points),
                Participations = g.Count()
            });

        var ranking = clubs
            .Select(club =>
            {
                grouped.TryGetValue(club.Id, out var stats);
                var totalPoints = stats?.Total ?? 0;
                var participations = stats?.Participations ?? 0;
                var averagePoints = CalculateAverage(totalPoints, participations);
                return new ClubRankingEntryDto(
                    0,
                    club.Id,
                    club.Name,
                    totalPoints,
                    participations,
                    averagePoints,
                    RankCalculator.GetName(averagePoints),
                    ClubColor.Resolve(club.Color));
            })
            .OrderByDescending(x => x.TotalPoints)
            .ThenBy(x => x.ClubName, StringComparer.OrdinalIgnoreCase)
            .Select((x, index) => x with { Position = index + 1 })
            .ToList();

        var totalParticipations = ranking.Sum(x => x.ScoredParticipations);
        var seasonTotalPoints = scores.Sum(s => (long)s.Points);
        var seasonAveragePoints = CalculateAverage(seasonTotalPoints, totalParticipations);

        return new ClubRankingDto(
            seasonId,
            seasonDto,
            ranking,
            seasonTotalPoints,
            totalParticipations,
            seasonAveragePoints,
            RankCalculator.GetName(seasonAveragePoints));
    }

    public Task<EvolutionRankingDto> GetEvolutionRankingAsync(Guid? seasonId, CancellationToken ct = default) =>
        GetEvolutionRankingCoreAsync(seasonId, null, null, ct);

    /// <summary>
    /// Maior evolução entre duas temporadas. Sem par explícito, compara a temporada
    /// informada (ou a mais recente) com a imediatamente anterior.
    /// </summary>
    public Task<EvolutionRankingDto> GetEvolutionRankingAsync(
        Guid? seasonId,
        Guid? baseSeasonId,
        Guid? comparedSeasonId,
        CancellationToken ct = default) =>
        GetEvolutionRankingCoreAsync(seasonId, baseSeasonId, comparedSeasonId, ct);

    private async Task<EvolutionRankingDto> GetEvolutionRankingCoreAsync(
        Guid? seasonId,
        Guid? baseSeasonId,
        Guid? comparedSeasonId,
        CancellationToken ct)
    {
        var requestedComparedId = comparedSeasonId ?? seasonId;
        Season? compared;

        if (requestedComparedId is null)
        {
            compared = await db.Seasons.AsNoTracking()
                .OrderByDescending(s => s.Number)
                .FirstOrDefaultAsync(ct);
        }
        else
        {
            var comparedIdValue = requestedComparedId.Value;
            compared = await db.Seasons.AsNoTracking()
                .FirstOrDefaultAsync(s => s.Id == comparedIdValue, ct);
        }

        if (compared is null)
        {
            return new EvolutionRankingDto(null, null, Array.Empty<EvolutionEntryDto>());
        }

        Season? baseSeason;
        if (baseSeasonId is not null)
        {
            var baseSeasonIdValue = baseSeasonId.Value;
            baseSeason = await db.Seasons.AsNoTracking()
                .FirstOrDefaultAsync(s => s.Id == baseSeasonIdValue, ct);
        }
        else
        {
            baseSeason = await db.Seasons.AsNoTracking()
                .Where(s => s.Number < compared.Number)
                .OrderByDescending(s => s.Number)
                .FirstOrDefaultAsync(ct);
        }

        if (baseSeason is not null && baseSeason.Number >= compared.Number)
        {
            throw new ArgumentException(
                "A temporada base (De) deve ser anterior à temporada comparada (Para).");
        }

        var comparedDto = new SeasonDto(
            compared.Id,
            compared.Number,
            compared.Name,
            compared.CreatedAt,
            await db.Scores.CountAsync(s => s.SeasonId == compared.Id, ct));

        if (baseSeason is null)
        {
            return new EvolutionRankingDto(comparedDto, null, Array.Empty<EvolutionEntryDto>());
        }

        var baseDto = new SeasonDto(
            baseSeason.Id,
            baseSeason.Number,
            baseSeason.Name,
            baseSeason.CreatedAt,
            await db.Scores.CountAsync(s => s.SeasonId == baseSeason.Id, ct));

        var comparedScores = await db.Scores.AsNoTracking()
            .Where(s => s.SeasonId == compared.Id)
            .Include(s => s.Member)
                .ThenInclude(m => m.CurrentClub)
            .ToListAsync(ct);

        var baseScores = await db.Scores.AsNoTracking()
            .Where(s => s.SeasonId == baseSeason.Id)
            .ToDictionaryAsync(s => s.MemberId, s => s.Points, ct);

        var entries = comparedScores
            .Where(s => baseScores.ContainsKey(s.MemberId))
            .Select(score =>
            {
                var basePoints = baseScores[score.MemberId];
                var delta = score.Points - basePoints;

                return new EvolutionEntryDto(
                    0,
                    score.MemberId,
                    score.Member.Name,
                    score.Member.CurrentClubId,
                    score.Member.CurrentClub.Name,
                    compared.Id,
                    compared.Number,
                    score.Points,
                    RankCalculator.GetName(score.Points),
                    basePoints,
                    RankCalculator.GetName(basePoints),
                    delta,
                    RankCalculator.GetPointsTrend(basePoints, score.Points),
                    RankCalculator.GetTierChange(basePoints, score.Points),
                    ClubColor.Resolve(score.Member.CurrentClub.Color));
            })
            .OrderByDescending(e => e.DeltaPoints)
            .ThenByDescending(e => e.Points)
            .ThenBy(e => e.MemberName, StringComparer.OrdinalIgnoreCase)
            .Select((e, index) => e with { Position = index + 1 })
            .ToList();

        return new EvolutionRankingDto(comparedDto, baseDto, entries);
    }

    /// <summary>Distribuição de patentes na temporada (todas as faixas, inclusive com 0 membros).</summary>
    public async Task<TierDistributionDto> GetTierDistributionAsync(Guid? seasonId, CancellationToken ct = default)
    {
        var season = seasonId is null
            ? await db.Seasons.AsNoTracking().OrderByDescending(s => s.Number).FirstOrDefaultAsync(ct)
            : await db.Seasons.AsNoTracking().FirstOrDefaultAsync(s => s.Id == seasonId, ct);

        if (season is null)
        {
            return new TierDistributionDto(null, Array.Empty<TierCountDto>());
        }

        var points = await db.Scores.AsNoTracking()
            .Where(s => s.SeasonId == season.Id)
            .Select(s => s.Points)
            .ToListAsync(ct);

        var counts = points
            .GroupBy(RankCalculator.GetName)
            .ToDictionary(g => g.Key, g => g.Count());

        var tiers = RankCalculator.Tiers
            .Select(t => new TierCountDto(t.Name, t.Level, counts.GetValueOrDefault(t.Name)))
            .ToList();

        return new TierDistributionDto(
            new SeasonDto(season.Id, season.Number, season.Name, season.CreatedAt, points.Count),
            tiers);
    }

    /// <summary>Média inteira de pontos por membro; soma zero ou nenhum membro resulta em 0.</summary>
    private static int CalculateAverage(long totalPoints, int members) =>
        members <= 0 ? 0 : (int)Math.Round((double)totalPoints / members, MidpointRounding.AwayFromZero);
}
