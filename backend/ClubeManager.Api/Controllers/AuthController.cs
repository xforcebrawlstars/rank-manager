using ClubeManager.Api.Contracts;
using ClubeManager.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ClubeManager.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(AdminAuthService auth) : ControllerBase
{
    [HttpPost("login")]
    public ActionResult<LoginResponse> Login([FromBody] LoginRequest request)
    {
        var result = auth.Authenticate(request.Username, request.Password);

        if (result is null)
        {
            return Unauthorized(new { message = "Usuário ou senha inválidos." });
        }

        return Ok(result);
    }

    [Authorize]
    [HttpGet("me")]
    public ActionResult<SessionDto> Me()
    {
        return Ok(new SessionDto(User.Identity?.Name ?? "admin", "admin"));
    }
}
