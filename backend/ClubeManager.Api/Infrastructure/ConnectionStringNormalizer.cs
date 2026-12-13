using Npgsql;

namespace ClubeManager.Api.Infrastructure;

/// <summary>
/// Aceita tanto a URI (postgresql://...) exibida pelo Supabase quanto o
/// formato chave=valor do Npgsql, convertendo a URI quando necessário.
/// </summary>
public static class ConnectionStringNormalizer
{
    public static string Normalize(string connectionString)
    {
        var trimmed = connectionString.Trim();

        var isUri = trimmed.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase)
                    || trimmed.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase);

        if (!isUri) return trimmed;

        var uri = new Uri(trimmed);
        var userInfo = uri.UserInfo.Split(':', 2);

        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort ? 5432 : uri.Port,
            Database = uri.AbsolutePath.Trim('/'),
            Username = Uri.UnescapeDataString(userInfo[0]),
            Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : string.Empty,
            SslMode = SslMode.Require,
            Pooling = true,
            Timeout = 30,
            CommandTimeout = 60
        };

        if (!string.IsNullOrWhiteSpace(uri.Query))
        {
            foreach (var pair in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
            {
                var parts = pair.Split('=', 2);
                var key = Uri.UnescapeDataString(parts[0]).ToLowerInvariant();
                var value = parts.Length > 1 ? Uri.UnescapeDataString(parts[1]) : string.Empty;

                switch (key)
                {
                    case "sslmode" when Enum.TryParse<SslMode>(value, true, out var sslMode):
                        builder.SslMode = sslMode;
                        break;
                    case "pooling" when bool.TryParse(value, out var pooling):
                        builder.Pooling = pooling;
                        break;
                    case "connect_timeout" when int.TryParse(value, out var timeout):
                        builder.Timeout = timeout;
                        break;
                }
            }
        }

        return builder.ConnectionString;
    }
}
