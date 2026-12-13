using ClubeManager.Api.Contracts;
using ClubeManager.Api.Data;
using ClubeManager.Api.Domain;
using ClubeManager.Api.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClubeManager.Api.Controllers;

[ApiController]
public class ScoresController(AppDbContext db) : ControllerBase
{
    private const int MaxPoints = 1_000_000;

    [HttpGet("api/seasons/{seasonId:guid}/scores")]
    public async Task<ActionResult<IReadOnlyList<ScoreDto>>> GetBySeason(Guid seasonId, CancellationToken ct)
    {
        if (!await db.Seasons.AsNoTracking().AnyAsync(s => s.Id == seasonId, ct))
        {
            return NotFound(new { message = "Temporada não encontrada." });
        }

        var scores = await db.Scores.AsNoTracking()
            .Where(s => s.SeasonId == seasonId)
            .Include(s => s.Member)
            .Include(s => s.Club)
            .OrderByDescending(s => s.Points)
            .ThenBy(s => s.Member.Name)
            .ToListAsync(ct);

        return Ok(scores
            .Select(s => new ScoreDto(
                s.Id,
                s.MemberId,
                s.Member.Name,
                s.SeasonId,
                s.ClubId,
                s.Club.Name,
                s.Points,
                RankCalculator.GetName(s.Points)))
            .ToList());
    }

    [Authorize]
    [HttpPut("api/seasons/{seasonId:guid}/scores/{memberId:guid}")]
    public async Task<ActionResult<ScoreDto>> Upsert(
        Guid seasonId,
        Guid memberId,
        [FromBody] UpsertScoreRequest request,
        CancellationToken ct)
    {
        if (request.Points < 0 || request.Points > MaxPoints)
        {
            return BadRequest(new { message = $"A pontuação deve estar entre 0 e {MaxPoints}." });
        }

        if (!await db.Seasons.AsNoTracking().AnyAsync(s => s.Id == seasonId, ct))
        {
            return NotFound(new { message = "Temporada não encontrada." });
        }

        var member = await db.Members
            .Include(m => m.CurrentClub)
            .FirstOrDefaultAsync(m => m.Id == memberId, ct);

        if (member is null) return NotFound(new { message = "Membro não encontrado." });

        var score = await db.Scores.FirstOrDefaultAsync(s => s.SeasonId == seasonId && s.MemberId == memberId, ct);

        var clubId = request.ClubId ?? score?.ClubId ?? member.CurrentClubId;
        var club = await db.Clubs.FirstOrDefaultAsync(c => c.Id == clubId, ct);

        if (club is null)
        {
            return BadRequest(new { message = "Selecione um clube válido para o lançamento." });
        }

        if (score is null)
        {
            score = new MemberSeasonScore
            {
                MemberId = member.Id,
                SeasonId = seasonId,
                ClubId = club.Id,
                Points = request.Points
            };
            db.Scores.Add(score);
        }
        else
        {
            score.Points = request.Points;

            // Só altera o clube registrado se o admin enviar explicitamente outro clube.
            if (request.ClubId is not null)
            {
                score.ClubId = club.Id;
            }

            score.UpdatedAt = DateTimeOffset.UtcNow;
        }

        await db.SaveChangesAsync(ct);

        return Ok(new ScoreDto(
            score.Id,
            member.Id,
            member.Name,
            seasonId,
            club.Id,
            club.Name,
            score.Points,
            RankCalculator.GetName(score.Points)));
    }

    [Authorize]
    [HttpDelete("api/scores/{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var score = await db.Scores.FirstOrDefaultAsync(s => s.Id == id, ct);
        if (score is null) return NotFound(new { message = "Lançamento não encontrado." });

        db.Scores.Remove(score);
        await db.SaveChangesAsync(ct);

        return NoContent();
    }
}
