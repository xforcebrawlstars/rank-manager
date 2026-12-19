using ClubeManager.Api.Contracts;
using ClubeManager.Api.Data;
using ClubeManager.Api.Domain;
using ClubeManager.Api.Domain.Entities;
using ClubeManager.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClubeManager.Api.Controllers;

[ApiController]
[Route("api/clubs")]
public class ClubsController(AppDbContext db, ClubColorStore clubColors) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ClubDto>>> GetAll(CancellationToken ct)
    {
        var clubs = await db.Clubs.AsNoTracking().OrderBy(c => c.Name).ToListAsync(ct);

        var memberCounts = await db.Members.AsNoTracking()
            .GroupBy(m => m.CurrentClubId)
            .Select(g => new { ClubId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.ClubId, x => x.Count, ct);

        var totals = await db.Scores.AsNoTracking()
            .Join(
                db.Members.AsNoTracking(),
                score => score.MemberId,
                member => member.Id,
                (score, member) => new { member.CurrentClubId, score.Points })
            .GroupBy(x => x.CurrentClubId)
            .Select(g => new { ClubId = g.Key, Total = g.Sum(x => (long)x.Points) })
            .ToDictionaryAsync(x => x.ClubId, x => x.Total, ct);

        var result = clubs
            .Select(c => new ClubDto(
                c.Id,
                c.Name,
                memberCounts.GetValueOrDefault(c.Id),
                totals.GetValueOrDefault(c.Id),
                clubColors.Get(c.Id)))
            .ToList();

        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ClubDto>> GetById(Guid id, CancellationToken ct)
    {
        var club = await db.Clubs.AsNoTracking().FirstOrDefaultAsync(c => c.Id == id, ct);
        if (club is null) return NotFound(new { message = "Clube não encontrado." });

        var memberCount = await db.Members.AsNoTracking().CountAsync(m => m.CurrentClubId == id, ct);
        var total = await db.Scores.AsNoTracking()
            .Where(s => s.Member.CurrentClubId == id)
            .SumAsync(s => (long?)s.Points, ct) ?? 0;

        return Ok(new ClubDto(club.Id, club.Name, memberCount, total, clubColors.Get(club.Id)));
    }

    [Authorize]
    [HttpPost]
    public async Task<ActionResult<ClubDto>> Create([FromBody] CreateClubRequest request, CancellationToken ct)
    {
        var name = request.Name?.Trim() ?? string.Empty;

        if (name.Length is 0 or > 100)
        {
            return BadRequest(new { message = "O nome do clube deve ter entre 1 e 100 caracteres." });
        }

        if (await db.Clubs.AnyAsync(c => c.Name.ToLower() == name.ToLower(), ct))
        {
            return Conflict(new { message = "Já existe um clube com esse nome." });
        }

        if (!ClubColor.TryNormalize(request.Color, out var normalizedColor))
        {
            return BadRequest(new { message = "Cor inválida. Use o formato hexadecimal #RRGGBB." });
        }

        var color = normalizedColor ?? ClubColor.Default;

        var club = new Club { Name = name };
        db.Clubs.Add(club);

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "Já existe um clube com esse nome." });
        }

        clubColors.Set(club.Id, color);

        return CreatedAtAction(nameof(GetById), new { id = club.Id }, new ClubDto(club.Id, club.Name, 0, 0, color));
    }

    [Authorize]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ClubDto>> Update(Guid id, [FromBody] UpdateClubRequest request, CancellationToken ct)
    {
        var club = await db.Clubs.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (club is null) return NotFound(new { message = "Clube não encontrado." });

        var name = request.Name?.Trim() ?? string.Empty;
        if (name.Length is 0 or > 100)
        {
            return BadRequest(new { message = "O nome do clube deve ter entre 1 e 100 caracteres." });
        }

        if (await db.Clubs.AnyAsync(c => c.Id != id && c.Name.ToLower() == name.ToLower(), ct))
        {
            return Conflict(new { message = "Já existe um clube com esse nome." });
        }

        if (!ClubColor.TryNormalize(request.Color, out var normalizedColor))
        {
            return BadRequest(new { message = "Cor inválida. Use o formato hexadecimal #RRGGBB." });
        }

        club.Name = name;

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "Já existe um clube com esse nome." });
        }

        // Color ausente (null) preserva a cor atual; string vazia remove a cor.
        if (request.Color is not null)
        {
            clubColors.Set(club.Id, normalizedColor);
        }

        var memberCount = await db.Members.AsNoTracking().CountAsync(m => m.CurrentClubId == id, ct);
        var total = await db.Scores.AsNoTracking()
            .Where(s => s.Member.CurrentClubId == id)
            .SumAsync(s => (long?)s.Points, ct) ?? 0;

        return Ok(new ClubDto(club.Id, club.Name, memberCount, total, clubColors.Get(club.Id)));
    }

    [Authorize]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var club = await db.Clubs.FirstOrDefaultAsync(c => c.Id == id, ct);
        if (club is null) return NotFound(new { message = "Clube não encontrado." });

        var hasMembers = await db.Members.AnyAsync(m => m.CurrentClubId == id, ct);
        var hasScores = await db.Scores.AnyAsync(s => s.ClubId == id, ct);

        if (hasMembers || hasScores)
        {
            return Conflict(new
            {
                message = "Este clube possui membros ou lançamentos vinculados. Mova os membros para outro clube antes de excluir."
            });
        }

        db.Clubs.Remove(club);
        await db.SaveChangesAsync(ct);
        clubColors.Remove(id);

        return NoContent();
    }
}
