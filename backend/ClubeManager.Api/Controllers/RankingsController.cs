using ClubeManager.Api.Contracts;
using ClubeManager.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace ClubeManager.Api.Controllers;

[ApiController]
[Route("api/rankings")]
public class RankingsController(RankingService rankingService) : ControllerBase
{
    [HttpGet("season/{seasonId:guid}")]
    public async Task<ActionResult<SeasonRankingDto>> Season(Guid seasonId, CancellationToken ct)
    {
        var ranking = await rankingService.GetSeasonRankingAsync(seasonId, ct);
        if (ranking is null) return NotFound(new { message = "Temporada não encontrada." });

        return Ok(ranking);
    }

    [HttpGet("overall")]
    public async Task<ActionResult<IReadOnlyList<OverallRankingEntryDto>>> Overall(CancellationToken ct)
    {
        return Ok(await rankingService.GetOverallRankingAsync(ct));
    }

    [HttpGet("clubs")]
    public async Task<ActionResult<ClubRankingDto>> Clubs([FromQuery] Guid? seasonId, CancellationToken ct)
    {
        return Ok(await rankingService.GetClubRankingAsync(seasonId, ct));
    }

    [HttpGet("evolution")]
    public async Task<ActionResult<EvolutionRankingDto>> Evolution(
        [FromQuery] Guid? seasonId,
        [FromQuery] Guid? baseSeasonId,
        [FromQuery] Guid? comparedSeasonId,
        CancellationToken ct)
    {
        try
        {
            return Ok(await rankingService.GetEvolutionRankingAsync(seasonId, baseSeasonId, comparedSeasonId, ct));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("tiers")]
    public async Task<ActionResult<TierDistributionDto>> Tiers([FromQuery] Guid? seasonId, CancellationToken ct)
    {
        return Ok(await rankingService.GetTierDistributionAsync(seasonId, ct));
    }
}
