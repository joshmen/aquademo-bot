# Chatbot API (.NET 9) - standalone build (contexto = ./api)
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS base
WORKDIR /app
EXPOSE 1054
RUN apt-get update && apt-get install -y curl procps && rm -rf /var/lib/apt/lists/*

FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY ["HandySuites.Chatbot.Api.csproj", "./"]
RUN dotnet restore "HandySuites.Chatbot.Api.csproj"
COPY . .
RUN dotnet publish "HandySuites.Chatbot.Api.csproj" -c Debug -o /app/publish /p:UseAppHost=false

FROM base AS final
WORKDIR /app
COPY --from=build /app/publish .
RUN mkdir -p /app/logs && chmod 755 /app/logs
ENV ASPNETCORE_HTTP_PORTS=1054
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:1054/health || exit 1
ENTRYPOINT ["dotnet", "HandySuites.Chatbot.Api.dll"]
