using ClubeManager.Api.Contracts;
using ClubeManager.Api.Data;
using ClubeManager.Api.Domain;
using ClubeManager.Api.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace ClubeManager.Api.Services;

public class MemberService(AppDbContext db, ClubColorStore clubColors)
{
    public async Task<IReadOnlyList<MemberDto>> ListAsync(Guid? clubId, string? search, CancellationToken ct = default)
    {
        var query = db.Members.AsNoTracking().Include(m => m.CurrentClub).AsQueryable();

        if (clubId is not null)
        {
            query = query.Where(m => m.CurrentClubId == clubId);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(m => m.Name.ToLower().Contains(term));
        }

        var members = await query.OrderBy(m => m.Name).ToListAsync(ct);
        if (members.Count == 0) return Array.Empty<MemberDto>();

        var memberIds = members.Select(m => m.Id).ToList();
        var scores = await db.Scores.AsNoTracking()
            .Include(s => s.Season)
            .Where(s => memberIds.Contains(s.MemberId))
            .ToListAsync(ct);

        var byMember = scores.GroupBy(s => s.MemberId).ToDictionary(g => g.Key, g => g.ToList());

        return members
            .Select(member => Map(
                member,
                byMember.TryGetValue(member.Id, out var list) ? list : new List<MemberSeasonScore>()))
            .ToList();
    }

    public async Task<MemberDetailDto?> GetDetailAsync(Guid id, CancellationToken ct = default)
    {
        var member = await db.Members.AsNoTracking()
            .Include(m => m.CurrentClub)
            .FirstOrDefaultAsync(m => m.Id == id, ct);

        if (member is null) return null;

        var scores = await db.Scores.AsNoTracking()
            .Include(s => s.Season)
            .Include(s => s.Club)
            .Where(s => s.MemberId == id)
            .ToListAsync(ct);

        var ordered = scores.OrderBy(s => s.Season.Number).ToList();
        var history = new List<MemberHistoryEntryDto>(ordered.Count);
        MemberSeasonScore? previous = null;

        foreach (var score in ordered)
        {
            int? delta = previous is null ? null : score.Points - previous.Points;

            history.Add(new MemberHistoryEntryDto(
                score.SeasonId,
                score.Season.Number,
                score.Season.Name,
                score.ClubId,
                score.Club.Name,
                score.Points,
                RankCalculator.GetName(score.Points),
                previous?.Points,
                delta,
                delta is null ? null : RankCalculator.GetPointsTrend(previous!.Points, score.Points),
                previous is null ? null : RankCalculator.GetName(previous.Points),
                previous is null ? null : RankCalculator.GetTierChange(previous.Points, score.Points)));

            previous = score;
        }

        return new MemberDetailDto(Map(member, ordered), history);
    }

    private MemberDto Map(Member member, IReadOnlyCollection<MemberSeasonScore> scores)
    {
        var ordered = scores.OrderBy(s => s.Season.Number).ToList();
        var last = ordered.LastOrDefault();

        return new MemberDto(
            member.Id,
            member.Name,
            member.CurrentClubId,
            member.CurrentClub.Name,
            member.CreatedAt,
            ordered.Count,
            ordered.Sum(s => (long)s.Points),
            last?.Points,
            last is null ? null : RankCalculator.GetName(last.Points),
            clubColors.Get(member.CurrentClubId));
    }
}
