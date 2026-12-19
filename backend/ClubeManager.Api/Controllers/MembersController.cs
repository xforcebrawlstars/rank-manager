using ClubeManager.Api.Contracts;
using ClubeManager.Api.Data;
using ClubeManager.Api.Domain.Entities;
using ClubeManager.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClubeManager.Api.Controllers;

[ApiController]
[Route("api/members")]
public class MembersController(
    AppDbContext db,
    MemberService memberService,
    ClubColorStore clubColors) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<MemberDto>>> GetAll(
        [FromQuery] Guid? clubId,
        [FromQuery] string? search,
        CancellationToken ct)
    {
        return Ok(await memberService.ListAsync(clubId, search, ct));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<MemberDetailDto>> GetById(Guid id, CancellationToken ct)
    {
        var detail = await memberService.GetDetailAsync(id, ct);
        if (detail is null) return NotFound(new { message = "Membro não encontrado." });

        return Ok(detail);
    }

    [Authorize]
    [HttpPost]
    public async Task<ActionResult<MemberDto>> Create([FromBody] CreateMemberRequest request, CancellationToken ct)
    {
        var name = request.Name?.Trim() ?? string.Empty;
        if (name.Length is 0 or > 120)
        {
            return BadRequest(new { message = "O nome do membro deve ter entre 1 e 120 caracteres." });
        }

        var club = await db.Clubs.FirstOrDefaultAsync(c => c.Id == request.ClubId, ct);
        if (club is null)
        {
            return BadRequest(new { message = "Selecione um clube válido para o membro." });
        }

        var member = new Member
        {
            Name = name,
            CurrentClubId = club.Id,
            CurrentClub = club
        };

        db.Members.Add(member);
        await db.SaveChangesAsync(ct);

        var dto = new MemberDto(
            member.Id,
            member.Name,
            club.Id,
            club.Name,
            member.CreatedAt,
            0,
            0,
            null,
            null,
            clubColors.Get(club.Id));
        return CreatedAtAction(nameof(GetById), new { id = member.Id }, dto);
    }

    [Authorize]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<MemberDto>> Update(Guid id, [FromBody] UpdateMemberRequest request, CancellationToken ct)
    {
        var member = await db.Members
            .Include(m => m.CurrentClub)
            .FirstOrDefaultAsync(m => m.Id == id, ct);

        if (member is null) return NotFound(new { message = "Membro não encontrado." });

        var name = request.Name?.Trim() ?? string.Empty;
        if (name.Length is 0 or > 120)
        {
            return BadRequest(new { message = "O nome do membro deve ter entre 1 e 120 caracteres." });
        }

        member.Name = name;

        if (request.ClubId is not null && request.ClubId != member.CurrentClubId)
        {
            var newClub = await db.Clubs.FirstOrDefaultAsync(c => c.Id == request.ClubId, ct);
            if (newClub is null)
            {
                return BadRequest(new { message = "Selecione um clube válido para o membro." });
            }

            // Troca o clube atual. O ClubId dos lançamentos é mantido como registro
            // histórico, mas as agregações por clube contabilizam os pontos no novo clube.
            member.CurrentClubId = newClub.Id;
            member.CurrentClub = newClub;
        }

        await db.SaveChangesAsync(ct);

        var detail = await memberService.GetDetailAsync(member.Id, ct);
        return Ok(detail!.Member);
    }

    [Authorize]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var member = await db.Members.FirstOrDefaultAsync(m => m.Id == id, ct);
        if (member is null) return NotFound(new { message = "Membro não encontrado." });

        db.Members.Remove(member);
        await db.SaveChangesAsync(ct);

        return NoContent();
    }
}
