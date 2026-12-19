using System.Text;
using ClubeManager.Api.Data;
using ClubeManager.Api.Infrastructure;
using ClubeManager.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Render / containers: escuta na porta definida pela variável PORT.
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

// ---------------------------------------------------------------------------
// Banco de dados (Supabase / PostgreSQL)
// ---------------------------------------------------------------------------
// 1) appsettings.json -> ConnectionStrings:Supabase
// 2) variável de ambiente ConnectionStrings__Supabase (prioridade)
// 3) DATABASE_URL (alternativa, útil em alguns deploys)
var configuredConnection = builder.Configuration.GetConnectionString("Supabase");

if (IsPlaceholder(configuredConnection))
{
    configuredConnection = Environment.GetEnvironmentVariable("DATABASE_URL");
}

if (IsPlaceholder(configuredConnection))
{
    throw new InvalidOperationException(
        "Connection string do Supabase não configurada. Cole em appsettings.json " +
        "(ConnectionStrings:Supabase) ou defina ConnectionStrings__Supabase (ou DATABASE_URL).");
}

var connectionString = ConnectionStringNormalizer.Normalize(configuredConnection!);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString, npgsql =>
        npgsql.EnableRetryOnFailure(3, TimeSpan.FromSeconds(5), null)));

// ---------------------------------------------------------------------------
// Serviços da aplicação
// ---------------------------------------------------------------------------
builder.Services.AddScoped<RankingService>();
builder.Services.AddScoped<MemberService>();
builder.Services.AddScoped<AdminAuthService>();
builder.Services.AddScoped<SeedService>();

// ---------------------------------------------------------------------------
// Autenticação JWT (admin)
// ---------------------------------------------------------------------------
var jwtKey = builder.Configuration["Jwt:Key"];
if (string.IsNullOrWhiteSpace(jwtKey) || Encoding.UTF8.GetByteCount(jwtKey) < 32)
{
    throw new InvalidOperationException(
        "Configure Jwt:Key com pelo menos 32 caracteres (ou a variável de ambiente Jwt__Key).");
}

var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "clube-manager-api";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "clube-manager-web";

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });

builder.Services.AddAuthorization();

// ---------------------------------------------------------------------------
// CORS para o frontend React
// ---------------------------------------------------------------------------
var origins = (builder.Configuration["Cors:AllowedOrigins"]
               ?? "http://localhost:5173,http://localhost:4173")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddCors(options =>
{
    options.AddPolicy("frontend", policy =>
    {
        if (origins.Contains("*"))
        {
            policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod();
        }
        else
        {
            policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod();
        }
    });
});

builder.Services.AddControllers();

var app = builder.Build();

// ---------------------------------------------------------------------------
// Pipeline HTTP
// ---------------------------------------------------------------------------
if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();
}
else
{
    app.UseExceptionHandler(errorApp =>
    {
        errorApp.Run(async context =>
        {
            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            context.Response.ContentType = "application/json";
            await context.Response.WriteAsJsonAsync(new { message = "Erro interno no servidor." });
        });
    });
}

app.UseCors("frontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.MapGet("/", () => Results.Ok(new
{
    service = "Clube Manager API",
    status = "online",
    time = DateTimeOffset.UtcNow,
    docs = new[]
    {
        "GET    /health",
        "GET    /api/clubs",
        "GET    /api/members",
        "GET    /api/seasons",
        "GET    /api/seasons/{seasonId}/scores",
        "GET    /api/rankings/season/{seasonId}",
        "GET    /api/rankings/overall",
        "GET    /api/rankings/clubs?seasonId=",
        "GET    /api/rankings/evolution?seasonId=",
        "GET    /api/rankings/tiers?seasonId=",
        "GET    /api/footer-social-links",
        "GET    /api/footer-social-links/admin",
        "POST   /api/footer-social-links | PUT /api/footer-social-links/{id} | DELETE /api/footer-social-links/{id}",
        "PATCH  /api/footer-social-links/{id}/active | PUT /api/footer-social-links/reorder",
        "POST   /api/auth/login",
        "POST   /api/clubs | PUT /api/clubs/{id} | DELETE /api/clubs/{id}",
        "POST   /api/members | PUT /api/members/{id} | DELETE /api/members/{id}",
        "POST   /api/seasons | PUT /api/seasons/{id} | DELETE /api/seasons/{id}",
        "PUT    /api/seasons/{seasonId}/scores/{memberId}",
        "DELETE /api/scores/{id}"
    }
}));

app.MapGet("/health", () => Results.Ok(new { status = "ok", time = DateTimeOffset.UtcNow }));

app.MapGet("/health/db", async (AppDbContext db, CancellationToken ct) =>
{
    var connected = await db.Database.CanConnectAsync(ct);

    return connected
        ? Results.Ok(new { status = "ok", database = "connected" })
        : Results.Json(new { status = "error", database = "unreachable" }, statusCode: StatusCodes.Status503ServiceUnavailable);
});

// ---------------------------------------------------------------------------
// Avisos de configuração padrão em produção
// ---------------------------------------------------------------------------
if (app.Environment.IsProduction())
{
    if ((app.Configuration["Admin:Password"] ?? "admin123") == "admin123")
    {
        app.Logger.LogWarning(
            "SEGURANÇA: a senha padrão do admin está ativa. Defina Admin__Password no Render.");
    }

    if (jwtKey.Contains("dev-troque", StringComparison.OrdinalIgnoreCase))
    {
        app.Logger.LogWarning("SEGURANÇA: defina um Jwt__Key aleatório e secreto no Render.");
    }

    if (origins.Any(origin => origin.Contains("localhost", StringComparison.OrdinalIgnoreCase)))
    {
        app.Logger.LogWarning(
            "CORS: ainda há origens localhost. Defina Cors__AllowedOrigins com a URL do Cloudflare Pages.");
    }
}

// ---------------------------------------------------------------------------
// Migrations + seed de demonstração
// ---------------------------------------------------------------------------
using (var scope = app.Services.CreateScope())
{
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    const int maxAttempts = 5;

    for (var attempt = 1; attempt <= maxAttempts; attempt++)
    {
        try
        {
            await db.Database.MigrateAsync();
            logger.LogInformation("Banco de dados pronto (migrations aplicadas).");
            break;
        }
        catch (Exception ex) when (attempt < maxAttempts)
        {
            logger.LogWarning(
                ex,
                "Falha ao conectar/migrar o banco (tentativa {Attempt}/{Max}). Nova tentativa em 3s.",
                attempt,
                maxAttempts);

            await Task.Delay(TimeSpan.FromSeconds(3));
        }
    }

    await scope.ServiceProvider.GetRequiredService<SeedService>().RunAsync();
}

app.Run();

static bool IsPlaceholder(string? value)
{
    if (string.IsNullOrWhiteSpace(value)) return true;

    return value.Contains("SEU-PROJETO", StringComparison.OrdinalIgnoreCase)
           || value.Contains("SUA-SENHA", StringComparison.OrdinalIgnoreCase)
           || value.Contains("COLE_AQUI", StringComparison.OrdinalIgnoreCase);
}
