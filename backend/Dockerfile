# Build
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ClubeManager.Api/ClubeManager.Api.csproj ClubeManager.Api/
RUN dotnet restore ClubeManager.Api/ClubeManager.Api.csproj

COPY ClubeManager.Api/ ClubeManager.Api/
RUN dotnet publish ClubeManager.Api/ClubeManager.Api.csproj -c Release -o /app/publish /p:UseAppHost=false

# Runtime
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app

ENV ASPNETCORE_ENVIRONMENT=Production
ENV ASPNETCORE_HTTP_PORTS=8080

COPY --from=build /app/publish .

EXPOSE 8080

ENTRYPOINT ["dotnet", "ClubeManager.Api.dll"]
