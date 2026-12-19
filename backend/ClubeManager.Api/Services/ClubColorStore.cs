using System.Text.Json;
using ClubeManager.Api.Domain;

namespace ClubeManager.Api.Services;

/// <summary>
/// Persiste as cores dos clubes em um arquivo JSON local, sem criar colunas,
/// tabelas ou migrations no banco de dados.
/// </summary>
public class ClubColorStore
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        WriteIndented = true
    };

    private readonly object _sync = new();
    private readonly string _filePath;
    private readonly ILogger<ClubColorStore> _logger;
    private Dictionary<Guid, string>? _colors;

    public ClubColorStore(
        IHostEnvironment environment,
        IConfiguration configuration,
        ILogger<ClubColorStore> logger)
    {
        _logger = logger;

        var configuredPath = configuration["ClubColors:FilePath"];
        _filePath = string.IsNullOrWhiteSpace(configuredPath)
            ? Path.Combine(environment.ContentRootPath, "App_Data", "club-colors.json")
            : Path.GetFullPath(configuredPath, environment.ContentRootPath);
    }

    public string? Get(Guid clubId)
    {
        lock (_sync)
        {
            var colors = EnsureLoaded();
            return colors.TryGetValue(clubId, out var color) ? color : null;
        }
    }

    public void Set(Guid clubId, string? rawColor)
    {
        if (!ClubColor.TryNormalize(rawColor, out var color))
        {
            throw new ArgumentException("Cor inválida. Use o formato hexadecimal #RRGGBB.", nameof(rawColor));
        }

        lock (_sync)
        {
            var colors = EnsureLoaded();
            var changed = false;

            if (color is null)
            {
                changed = colors.Remove(clubId);
            }
            else if (!colors.TryGetValue(clubId, out var current) || current != color)
            {
                colors[clubId] = color;
                changed = true;
            }

            if (changed) SaveLocked(colors);
        }
    }

    public void Remove(Guid clubId)
    {
        lock (_sync)
        {
            var colors = EnsureLoaded();
            if (colors.Remove(clubId))
            {
                SaveLocked(colors);
            }
        }
    }

    private Dictionary<Guid, string> EnsureLoaded()
    {
        if (_colors is not null) return _colors;

        var loaded = new Dictionary<Guid, string>();

        try
        {
            if (File.Exists(_filePath))
            {
                var json = File.ReadAllText(_filePath);
                var parsed = JsonSerializer.Deserialize<Dictionary<Guid, string>>(json);

                if (parsed is not null)
                {
                    foreach (var (clubId, rawColor) in parsed)
                    {
                        if (!ClubColor.TryNormalize(rawColor, out var color) || color is null)
                        {
                            continue;
                        }

                        loaded[clubId] = color;
                    }
                }
            }
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException)
        {
            _logger.LogWarning(ex, "Não foi possível ler o arquivo de cores dos clubes em {Path}.", _filePath);
            loaded = new Dictionary<Guid, string>();
        }

        _colors = loaded;
        return _colors;
    }

    private void SaveLocked(Dictionary<Guid, string> colors)
    {
        var directory = Path.GetDirectoryName(_filePath);
        if (!string.IsNullOrWhiteSpace(directory))
        {
            Directory.CreateDirectory(directory);
        }

        var json = JsonSerializer.Serialize(colors, JsonOptions);
        var temporaryPath = $"{_filePath}.tmp";

        File.WriteAllText(temporaryPath, json);
        File.Move(temporaryPath, _filePath, overwrite: true);
    }
}
