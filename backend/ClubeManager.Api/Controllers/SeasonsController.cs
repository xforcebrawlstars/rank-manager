using ClubeManager.Api.Contracts;
using ClubeManager.Api.Data;
using ClubeManager.Api.Domain.Entities;
using ClubeManager.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClubeManager.Api.Controllers;

[ApiController]
[Route("api/seasons")]
public class SeasonsController(AppDbContext db, RankingService rankingService) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<SeasonDto>>> GetAll(CancellationToken ct)
    {
        return Ok(await rankingService.GetSeasonsAsync(ct));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<SeasonDto>> GetById(Guid id, CancellationToken ct)
    {
        var season = await rankingService.GetSeasonAsync(id, ct);
        if (season is null) return NotFound(new { message = "Temporada não encontrada." });

        return Ok(season);
    }

    [Authorize]
    [HttpPost]
    public async Task<ActionResult<SeasonDto>> Create([FromBody] CreateSeasonRequest request, CancellationToken ct)
    {
        // A numeração é sequencial: calcula o próximo número e grava. Não usamos transação
        // manual porque o Npgsql (EnableRetryOnFailure) usa uma execution strategy de retry,
        // que não aceita transações iniciadas pelo usuário. Uma corrida entre requisições
        // simultâneas cai no índice único de Number e é tratada como conflito abaixo.
        var nextNumber = (await db.Seasons.MaxAsync(s => (int?)s.Number, ct) ?? 0) + 1;
        var requestedName = request.Name?.Trim();
        var name = string.IsNullOrWhiteSpace(requestedName) ? $"Temporada {nextNumber}" : requestedName;

        if (name.Length > 80)
        {
            return BadRequest(new { message = "O nome da temporada deve ter até 80 caracteres." });
        }

        var season = new Season { Number = nextNumber, Name = name };
        db.Seasons.Add(season);

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            return Conflict(new { message = "Não foi possível criar a temporada. Tente novamente." });
        }

        var dto = new SeasonDto(season.Id, season.Number, season.Name, season.CreatedAt, 0);
        return CreatedAtAction(nameof(GetById), new { id = season.Id }, dto);
    }

    [Authorize]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<SeasonDto>> Update(Guid id, [FromBody] UpdateSeasonRequest request, CancellationToken ct)
    {
        var season = await db.Seasons.FirstOrDefaultAsync(s => s.Id == id, ct);
        if (season is null) return NotFound(new { message = "Temporada não encontrada." });

        var requestedName = request.Name?.Trim();
        var name = string.IsNullOrWhiteSpace(requestedName) ? $"Temporada {season.Number}" : requestedName;

        if (name.Length > 80)
        {
            return BadRequest(new { message = "O nome da temporada deve ter até 80 caracteres." });
        }

        season.Name = name;
        await db.SaveChangesAsync(ct);

        var scoredMembers = await db.Scores.AsNoTracking().CountAsync(s => s.SeasonId == id, ct);
        return Ok(new SeasonDto(season.Id, season.Number, season.Name, season.CreatedAt, scoredMembers));
    }

    [Authorize]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var season = await db.Seasons.FirstOrDefaultAsync(s => s.Id == id, ct);
        if (season is null) return NotFound(new { message = "Temporada não encontrada." });

        // Os lançamentos da temporada são removidos em cascata (configurado no DbContext).
        db.Seasons.Remove(season);
        await db.SaveChangesAsync(ct);

        return NoContent();
    }
}
