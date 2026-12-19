namespace ClubeManager.Api.Domain;

/// <summary>
/// Cor hexadecimal de clube no formato #rrggbb, usada no círculo de perfil
/// dos membros para identificar visualmente o clube atual.
/// </summary>
public static class ClubColor
{
    public const string Default = "#8b5cf6";

    public static bool TryNormalize(string? raw, out string? normalized)
    {
        normalized = null;

        if (string.IsNullOrWhiteSpace(raw)) return true;

        var value = raw.Trim();
        if (!value.StartsWith('#')) value = $"#{value}";

        if (value.Length == 4)
        {
            value = $"#{value[1]}{value[1]}{value[2]}{value[2]}{value[3]}{value[3]}";
        }

        if (value.Length != 7 || !value[1..].All(Uri.IsHexDigit))
        {
            return false;
        }

        normalized = value.ToLowerInvariant();
        return true;
    }

    /// <summary>Retorna uma cor hexadecimal válida, aplicando o padrão seguro quando vazia ou inválida.</summary>
    public static string Resolve(string? raw) =>
        TryNormalize(raw, out var normalized) ? normalized ?? Default : Default;
}
