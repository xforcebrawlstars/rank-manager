namespace ClubeManager.Api.Domain;

/// <summary>
/// Regras de plataforma, normalização de usuário e montagem da URL oficial
/// para as redes sociais exibidas no footer.
/// </summary>
public static class FooterSocialLinkRules
{
    public const int MaxUsernameLength = 100;

    public static bool TryNormalizePlatform(string? raw, out string? normalized)
    {
        normalized = null;

        if (string.IsNullOrWhiteSpace(raw)) return false;

        var value = raw.Trim().ToLowerInvariant();
        if (value is not ("tiktok" or "instagram" or "youtube")) return false;

        normalized = value;
        return true;
    }

    public static bool TryNormalizeUsername(string? raw, out string? normalized)
    {
        normalized = null;

        if (string.IsNullOrWhiteSpace(raw)) return false;

        var value = raw.Trim();

        // Remove um ou mais "@" iniciais e todos os espaços em branco.
        while (value.StartsWith('@'))
        {
            value = value[1..].TrimStart();
        }

        value = string.Concat(value.Where(c => !char.IsWhiteSpace(c)));

        if (value.Length == 0 || value.Length > MaxUsernameLength) return false;

        // Usuários de TikTok, Instagram e YouTube aceitam letras, números, ponto, hífen e sublinhado.
        if (!value.All(c => char.IsAsciiLetterOrDigit(c) || c is '.' or '_' or '-')) return false;

        normalized = value;
        return true;
    }

    public static string BuildProfileUrl(string platform, string username) => platform switch
    {
        "tiktok" => $"https://www.tiktok.com/@{username}",
        "instagram" => $"https://www.instagram.com/{username}/",
        "youtube" => $"https://www.youtube.com/@{username}",
        _ => string.Empty
    };
}
