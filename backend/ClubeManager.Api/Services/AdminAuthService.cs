using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using ClubeManager.Api.Contracts;
using Microsoft.IdentityModel.Tokens;

namespace ClubeManager.Api.Services;

public class AdminAuthService(IConfiguration configuration)
{
    public LoginResponse? Authenticate(string? username, string? password)
    {
        if (string.IsNullOrWhiteSpace(username) || string.IsNullOrEmpty(password)) return null;

        var expectedUsername = configuration["Admin:Username"] ?? "admin";
        var expectedPassword = configuration["Admin:Password"] ?? "admin123";

        var userMatches = FixedTimeEquals(username.Trim().ToLowerInvariant(), expectedUsername.Trim().ToLowerInvariant());
        var passwordMatches = FixedTimeEquals(password, expectedPassword);

        if (!userMatches || !passwordMatches) return null;

        var key = configuration["Jwt:Key"]
            ?? throw new InvalidOperationException("Jwt:Key não configurada.");
        var issuer = configuration["Jwt:Issuer"] ?? "clube-manager-api";
        var audience = configuration["Jwt:Audience"] ?? "clube-manager-web";
        var expireMinutes = configuration.GetValue("Jwt:ExpireMinutes", 480);

        var expiresAt = DateTimeOffset.UtcNow.AddMinutes(expireMinutes);

        var claims = new[]
        {
            new Claim(JwtRegisteredClaimNames.Sub, "admin"),
            new Claim(ClaimTypes.Name, expectedUsername),
            new Claim(ClaimTypes.Role, "admin"),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var credentials = new SigningCredentials(
            new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: expiresAt.UtcDateTime,
            signingCredentials: credentials);

        return new LoginResponse(new JwtSecurityTokenHandler().WriteToken(token), expectedUsername, expiresAt);
    }

    private static bool FixedTimeEquals(string left, string right)
    {
        var leftBytes = Encoding.UTF8.GetBytes(left);
        var rightBytes = Encoding.UTF8.GetBytes(right);

        if (leftBytes.Length != rightBytes.Length) return false;

        return CryptographicOperations.FixedTimeEquals(leftBytes, rightBytes);
    }
}
