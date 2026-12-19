using ClubeManager.Api.Contracts;
using ClubeManager.Api.Data;
using ClubeManager.Api.Domain;
using ClubeManager.Api.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ClubeManager.Api.Controllers;

[ApiController]
[Route("api/footer-social-links")]
public class FooterSocialLinksController(AppDbContext db) : ControllerBase
{
    /// <summary>Lista pública: apenas links ativos, na ordem configurada.</summary>
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<FooterSocialLinkDto>>> GetActive(CancellationToken ct)
    {
        var links = await OrderedQuery()
            .Where(link => link.IsActive)
            .ToListAsync(ct);

        return Ok(links.Select(Map).ToList());
    }

    /// <summary>Lista administrativa: todos os links, inclusive inativos.</summary>
    [Authorize]
    [HttpGet("admin")]
    public async Task<ActionResult<IReadOnlyList<FooterSocialLinkDto>>> GetAll(CancellationToken ct)
    {
        var links = await OrderedQuery().ToListAsync(ct);
        return Ok(links.Select(Map).ToList());
    }

    [Authorize]
    [HttpPost]
    public async Task<ActionResult<FooterSocialLinkDto>> Create(
        [FromBody] CreateFooterSocialLinkRequest request,
        CancellationToken ct)
    {
        if (!FooterSocialLinkRules.TryNormalizePlatform(request.Platform, out var platform))
        {
            return BadRequest(new { message = "Plataforma inválida. Use tiktok, instagram ou youtube." });
        }

        if (!FooterSocialLinkRules.TryNormalizeUsername(request.Username, out var username))
        {
            return BadRequest(new
            {
                message = "Nome de usuário inválido. Use apenas letras, números, ponto, hífen ou sublinhado (até 100 caracteres)."
            });
        }

        if (request.DisplayOrder is < 0)
        {
            return BadRequest(new { message = "A ordem deve ser zero ou positiva." });
        }

        var displayOrder = request.DisplayOrder
            ?? (await db.FooterSocialLinks.MaxAsync(link => (int?)link.DisplayOrder, ct) ?? -1) + 1;

        var link = new FooterSocialLink
        {
            Platform = platform!,
            Username = username!,
            DisplayOrder = displayOrder,
            IsActive = request.IsActive ?? true
        };

        db.FooterSocialLinks.Add(link);
        await db.SaveChangesAsync(ct);

        var dto = Map(link);
        return CreatedAtAction(nameof(GetAll), new { }, dto);
    }

    [Authorize]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<FooterSocialLinkDto>> Update(
        Guid id,
        [FromBody] UpdateFooterSocialLinkRequest request,
        CancellationToken ct)
    {
        var link = await db.FooterSocialLinks.FirstOrDefaultAsync(item => item.Id == id, ct);
        if (link is null) return NotFound(new { message = "Rede social não encontrada." });

        if (request.Platform is not null)
        {
            if (!FooterSocialLinkRules.TryNormalizePlatform(request.Platform, out var platform))
            {
                return BadRequest(new { message = "Plataforma inválida. Use tiktok, instagram ou youtube." });
            }

            link.Platform = platform!;
        }

        if (request.Username is not null)
        {
            if (!FooterSocialLinkRules.TryNormalizeUsername(request.Username, out var username))
            {
                return BadRequest(new
                {
                    message = "Nome de usuário inválido. Use apenas letras, números, ponto, hífen ou sublinhado (até 100 caracteres)."
                });
            }

            link.Username = username!;
        }

        if (request.DisplayOrder is not null)
        {
            if (request.DisplayOrder < 0)
            {
                return BadRequest(new { message = "A ordem deve ser zero ou positiva." });
            }

            link.DisplayOrder = request.DisplayOrder.Value;
        }

        if (request.IsActive is not null)
        {
            link.IsActive = request.IsActive.Value;
        }

        await db.SaveChangesAsync(ct);
        return Ok(Map(link));
    }

    [Authorize]
    [HttpPatch("{id:guid}/active")]
    public async Task<ActionResult<FooterSocialLinkDto>> SetActive(
        Guid id,
        [FromBody] UpdateFooterSocialLinkActiveRequest request,
        CancellationToken ct)
    {
        if (request.IsActive is null)
        {
            return BadRequest(new { message = "Informe se a rede social deve ficar ativa." });
        }

        var link = await db.FooterSocialLinks.FirstOrDefaultAsync(item => item.Id == id, ct);
        if (link is null) return NotFound(new { message = "Rede social não encontrada." });

        link.IsActive = request.IsActive.Value;
        await db.SaveChangesAsync(ct);

        return Ok(Map(link));
    }

    [Authorize]
    [HttpPut("reorder")]
    public async Task<ActionResult<IReadOnlyList<FooterSocialLinkDto>>> Reorder(
        [FromBody] ReorderFooterSocialLinksRequest request,
        CancellationToken ct)
    {
        if (request.Items is null || request.Items.Count == 0)
        {
            return BadRequest(new { message = "Informe ao menos uma rede social para reordenar." });
        }

        if (request.Items.Any(item => item.DisplayOrder < 0))
        {
            return BadRequest(new { message = "A ordem deve ser zero ou positiva." });
        }

        var duplicateIds = request.Items
            .GroupBy(item => item.Id)
            .Any(group => group.Count() > 1);
        if (duplicateIds)
        {
            return BadRequest(new { message = "Há redes sociais repetidas na lista de ordenação." });
        }

        var ids = request.Items.Select(item => item.Id).ToList();
        var links = await db.FooterSocialLinks.Where(item => ids.Contains(item.Id)).ToListAsync(ct);

        if (links.Count != ids.Count)
        {
            return NotFound(new { message = "Uma ou mais redes sociais não foram encontradas." });
        }

        var orderById = request.Items.ToDictionary(item => item.Id, item => item.DisplayOrder);
        foreach (var link in links)
        {
            link.DisplayOrder = orderById[link.Id];
        }

        await db.SaveChangesAsync(ct);

        var updated = await OrderedQuery().ToListAsync(ct);
        return Ok(updated.Select(Map).ToList());
    }

    [Authorize]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var link = await db.FooterSocialLinks.FirstOrDefaultAsync(item => item.Id == id, ct);
        if (link is null) return NotFound(new { message = "Rede social não encontrada." });

        db.FooterSocialLinks.Remove(link);
        await db.SaveChangesAsync(ct);

        return NoContent();
    }

    private IQueryable<FooterSocialLink> OrderedQuery() =>
        db.FooterSocialLinks.AsNoTracking()
            .OrderBy(link => link.DisplayOrder)
            .ThenBy(link => link.CreatedAt)
            .ThenBy(link => link.Username);

    private static FooterSocialLinkDto Map(FooterSocialLink link) =>
        new(
            link.Id,
            link.Platform,
            link.Username,
            FooterSocialLinkRules.BuildProfileUrl(link.Platform, link.Username),
            link.DisplayOrder,
            link.IsActive);
}
