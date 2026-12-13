namespace ClubeManager.Api.Domain;

/// <summary>
/// Uma faixa de patente. O limite inferior é inclusivo (>=).
/// </summary>
public sealed record RankTier(int MinPoints, int Level, string Name);

/// <summary>
/// Regras oficiais de patente por pontuação da temporada.
/// Limite inferior inclusivo e limite superior exclusivo, exceto PRO.
/// </summary>
public static class RankCalculator
{
    public static readonly IReadOnlyList<RankTier> Tiers = new List<RankTier>
    {
        new(0, 0, "Bronze I"),
        new(250, 1, "Bronze II"),
        new(500, 2, "Bronze III"),
        new(750, 3, "Prata I"),
        new(1000, 4, "Prata II"),
        new(1250, 5, "Prata III"),
        new(1500, 6, "Ouro I"),
        new(2000, 7, "Ouro II"),
        new(2500, 8, "Ouro III"),
        new(3000, 9, "Diamante I"),
        new(3500, 10, "Diamante II"),
        new(4000, 11, "Diamante III"),
        new(4500, 12, "Mítico I"),
        new(5000, 13, "Mítico II"),
        new(5500, 14, "Mítico III"),
        new(6000, 15, "Lendário I"),
        new(6750, 16, "Lendário II"),
        new(7500, 17, "Lendário III"),
        new(8250, 18, "Mestre I"),
        new(9250, 19, "Mestre II"),
        new(10250, 20, "Mestre III"),
        new(11250, 21, "PRO")
    };

    public static RankTier GetTier(int points)
    {
        var normalized = points < 0 ? 0 : points;
        var current = Tiers[0];

        foreach (var tier in Tiers)
        {
            if (normalized >= tier.MinPoints)
            {
                current = tier;
            }
            else
            {
                break;
            }
        }

        return current;
    }

    public static string GetName(int points) => GetTier(points).Name;

    public static int GetLevel(int points) => GetTier(points).Level;

    /// <summary>Direção da pontuação: Evoluiu, Caiu ou Manteve.</summary>
    public static string GetPointsTrend(int? previousPoints, int currentPoints)
    {
        if (previousPoints is null) return "Sem base anterior";
        if (currentPoints > previousPoints) return "Evoluiu";
        if (currentPoints < previousPoints) return "Caiu";
        return "Manteve";
    }

    /// <summary>Direção da patente: Subiu, Desceu ou Manteve.</summary>
    public static string GetTierChange(int previousPoints, int currentPoints)
    {
        var previousLevel = GetLevel(previousPoints);
        var currentLevel = GetLevel(currentPoints);

        if (currentLevel > previousLevel) return "Subiu";
        if (currentLevel < previousLevel) return "Desceu";
        return "Manteve";
    }
}
