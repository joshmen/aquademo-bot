using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Channels;
using HandySuites.Chatbot.Api.Data;
using HandySuites.Chatbot.Api.Dtos;
using HandySuites.Chatbot.Api.Models;
using HandySuites.Chatbot.Api.Services;
using Microsoft.EntityFrameworkCore;

namespace HandySuites.Chatbot.Api.Endpoints;

/// <summary>
/// Rutas del chatbot por zona: PUBLIC (sin JWT, rate-limited, CORS publico),
/// AGENT (JWT SUPER_ADMIN, stub hasta Fase 1c), INTERNAL (api key).
/// </summary>
public static class ChatbotEndpoints
{
    public static void MapChatbotEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/health", () => Results.Ok(new
        {
            status = "healthy",
            service = "HandySuites Chatbot",
            timestamp = DateTime.UtcNow
        })).WithName("Health");

        MapPublic(app);
        MapAgent(app);
        MapInternal(app);
    }

    // ── PUBLIC (visitante anonimo) ──
    private static void MapPublic(IEndpointRouteBuilder app)
    {
        var pub = app.MapGroup("/public/conversations")
            .RequireCors("ChatbotPublic")
            .RequireRateLimiting("chatbot-anonymous");

        // Iniciar conversacion.
        pub.MapPost("/", async (StartConversationRequest? body, ChatDbContext db, HttpContext ctx, CancellationToken ct) =>
        {
            var conv = new Conversation
            {
                VisitorId = Trunc(body?.VisitorId, 80),
                OriginPage = Trunc(body?.OriginPage, 300),
                Device = Trunc(ctx.Request.Headers.UserAgent.ToString(), 200),
                VisitorIp = TruncateIp(ctx.Connection.RemoteIpAddress),
                Status = ConversationStatus.Bot,
                Mode = ConversationMode.Bot,
                CreadoEn = DateTime.UtcNow
            };
            db.Conversations.Add(conv);
            await db.SaveChangesAsync(ct);
            return Results.Ok(new StartConversationResponse(conv.PublicId, "bot"));
        });

        // Turno de chat RAG (SSE).
        pub.MapPost("/{publicId:guid}/chat", async (
            Guid publicId, ChatRequest? body, ChatService chat, ChatDbContext db, HttpContext ctx, CancellationToken ct) =>
        {
            if (body is null || string.IsNullOrWhiteSpace(body.Message))
                return Results.BadRequest(new { error = "message requerido" });

            var conv = await db.Conversations.FirstOrDefaultAsync(c => c.PublicId == publicId, ct);
            if (conv is null) return Results.NotFound();
            if (conv.Status == ConversationStatus.Closed)
                return Results.Conflict(new { error = "conversacion cerrada" });

            PrepareSse(ctx.Response);
            try
            {
                await foreach (var json in chat.StreamTurnAsync(conv, body.Message, ct))
                {
                    await ctx.Response.WriteAsync($"data: {json}\n\n", ct);
                    await ctx.Response.Body.FlushAsync(ct);
                }
                await ctx.Response.WriteAsync("data: [DONE]\n\n", ct);
                await ctx.Response.Body.FlushAsync(ct);
            }
            catch (OperationCanceledException) { /* cliente desconecto */ }
            return Results.Empty;
        });

        // Canal de recepcion del visitante (SSE): mensajes del agente / sistema.
        pub.MapGet("/{publicId:guid}/stream", async (
            Guid publicId, ChatDbContext db, ConversationStreamRegistry reg, HttpContext ctx, CancellationToken ct) =>
        {
            var conv = await db.Conversations.FirstOrDefaultAsync(c => c.PublicId == publicId, ct);
            if (conv is null) return Results.NotFound();

            PrepareSse(ctx.Response);
            var (subId, reader) = reg.Subscribe(conv.Id);
            Task<VisitorEvent>? pending = null;
            try
            {
                await ctx.Response.WriteAsync(": connected\n\n", ct);
                await ctx.Response.Body.FlushAsync(ct);

                var replay = await db.Messages.AsNoTracking()
                    .Where(m => m.ConversationId == conv.Id &&
                        (m.Role == MessageRole.Agent || m.Role == MessageRole.System))
                    .OrderByDescending(m => m.Id)
                    .Take(20)
                    .OrderBy(m => m.Id)
                    .Select(m => new
                    {
                        m.Id,
                        m.Role,
                        m.Content,
                        m.Confidence
                    })
                    .ToListAsync(ct);

                foreach (var msg in replay)
                {
                    var type = msg.Role == MessageRole.Agent ? "agent_message"
                        : conv.Status == ConversationStatus.Closed ? "closed"
                        : "system";
                    var json = ChatJson.S(new { type, text = msg.Content, confidence = msg.Confidence, messageId = msg.Id, replay = true });
                    await ctx.Response.WriteAsync($"data: {json}\n\n", ct);
                    await ctx.Response.Body.FlushAsync(ct);
                }

                while (!ct.IsCancellationRequested)
                {
                    pending ??= reader.ReadAsync(ct).AsTask();
                    var completed = await Task.WhenAny(pending, Task.Delay(TimeSpan.FromSeconds(20), ct));
                    if (completed == pending)
                    {
                        VisitorEvent ev;
                        try { ev = await pending; }
                        catch (ChannelClosedException) { break; }
                        finally { pending = null; }

                        var json = ChatJson.S(new { type = ev.Type, text = ev.Text, confidence = ev.Confidence, sources = ev.Sources, messageId = ev.MessageId });
                        await ctx.Response.WriteAsync($"data: {json}\n\n", ct);
                    }
                    else
                    {
                        await ctx.Response.WriteAsync(": ping\n\n", ct);
                    }
                    await ctx.Response.Body.FlushAsync(ct);
                }
            }
            catch (OperationCanceledException) { /* cliente desconecto */ }
            catch (IOException) { /* socket cerrado */ }
            finally { reg.Unsubscribe(conv.Id, subId); }
            return Results.Empty;
        });

        // Fallback de polling para túneles/proxies que cortan o bufferizan SSE.
        // publicId es UUID no enumerable; solo devuelve mensajes visibles para el visitante.
        pub.MapGet("/{publicId:guid}/messages", async (
            Guid publicId, long? afterId, ChatDbContext db, CancellationToken ct) =>
        {
            var conv = await db.Conversations.AsNoTracking().FirstOrDefaultAsync(c => c.PublicId == publicId, ct);
            if (conv is null) return Results.NotFound();

            var rows = await db.Messages.AsNoTracking()
                .Where(m => m.ConversationId == conv.Id &&
                    (m.Role == MessageRole.Agent || m.Role == MessageRole.System) &&
                    (!afterId.HasValue || m.Id > afterId.Value))
                .OrderBy(m => m.Id)
                .Take(50)
                .Select(m => new
                {
                    messageId = m.Id,
                    type = m.Role == MessageRole.Agent ? "agent_message"
                        : conv.Status == ConversationStatus.Closed ? "closed"
                        : "system",
                    text = m.Content,
                    confidence = m.Confidence
                })
                .ToListAsync(ct);

            return Results.Ok(new { messages = rows });
        });

        // Handoff a un asesor humano (anti-bot: reCAPTCHA v3).
        pub.MapPost("/{publicId:guid}/handoff", async (
            Guid publicId, HandoffRequest? body, ChatService chat, RecaptchaVerifier recaptcha, ChatDbContext db, CancellationToken ct) =>
        {
            var conv = await db.Conversations.FirstOrDefaultAsync(c => c.PublicId == publicId, ct);
            if (conv is null) return Results.NotFound();
            if (!await recaptcha.VerifyAsync(body?.RecaptchaToken, "chatbot_handoff", ct))
                return Results.Json(new { error = "verificacion fallida" }, statusCode: 403);
            await chat.RequestHandoffAsync(conv, body ?? new HandoffRequest(null, null), ct);
            return Results.Ok(new { status = "waiting" });
        });

        // Captura progresiva de lead (anti-bot: reCAPTCHA v3).
        pub.MapPost("/{publicId:guid}/lead", async (
            Guid publicId, LeadRequest? body, ChatService chat, RecaptchaVerifier recaptcha, ChatDbContext db, CancellationToken ct) =>
        {
            if (body is null) return Results.BadRequest(new { error = "datos requeridos" });
            var conv = await db.Conversations.FirstOrDefaultAsync(c => c.PublicId == publicId, ct);
            if (conv is null) return Results.NotFound();
            if (!await recaptcha.VerifyAsync(body.RecaptchaToken, "chatbot_lead", ct))
                return Results.Json(new { error = "verificacion fallida" }, statusCode: 403);
            await chat.CaptureLeadAsync(conv, body, ct);
            return Results.Ok(new { status = "ok" });
        });
    }

    // ── AGENT (consola SA, JWT SUPER_ADMIN) ──
    private static void MapAgent(IEndpointRouteBuilder app)
    {
        var agent = app.MapGroup("/agent")
            .RequireAuthorization(p => p.RequireRole("SUPER_ADMIN"))
            .RequireCors("ChatbotAgent");

        agent.MapGet("/conversations", async (string? tab, AgentService svc, CancellationToken ct) =>
            Results.Ok(await svc.ListAsync(tab, ct)));

        agent.MapGet("/conversations/{id:int}", async (int id, AgentService svc, CancellationToken ct) =>
            await svc.GetThreadAsync(id, ct) is { } thread ? Results.Ok(thread) : Results.NotFound());

        agent.MapPost("/conversations/{id:int}/take", async (int id, AgentService svc, HttpContext ctx, CancellationToken ct) =>
            await svc.TakeAsync(id, AgentId(ctx), ct) is { } thread ? Results.Ok(thread) : Results.NotFound());

        agent.MapPost("/conversations/{id:int}/messages", async (
            int id, AgentSendRequest? body, AgentService svc, HttpContext ctx, CancellationToken ct) =>
        {
            if (body is null || string.IsNullOrWhiteSpace(body.Message))
                return Results.BadRequest(new { error = "message requerido" });
            return await svc.SendAsync(id, AgentId(ctx), body.Message, ct)
                ? Results.Ok(new { status = "sent" })
                : Results.Conflict(new { error = "conversacion no disponible" });
        });

        agent.MapPost("/conversations/{id:int}/close", async (int id, AgentService svc, HttpContext ctx, CancellationToken ct) =>
            await svc.CloseAsync(id, AgentId(ctx), ct) ? Results.Ok(new { status = "closed" }) : Results.NotFound());

        agent.MapGet("/badges", async (AgentService svc, CancellationToken ct) =>
            Results.Ok(new BadgesResponse(await svc.WaitingCountAsync(ct))));

        // Leads reales (tabla leads join conversacion).
        agent.MapGet("/leads", async (AgentService svc, CancellationToken ct) =>
            Results.Ok(await svc.ListLeadsAsync(ct)));

        // Base de conocimiento real (kb_documents + conteo de chunks). Por defecto solo activos.
        agent.MapGet("/kb-documents", async (bool? includeInactive, AgentService svc, CancellationToken ct) =>
            Results.Ok(await svc.ListKbDocumentsAsync(includeInactive ?? false, ct)));

        agent.MapPost("/kb-documents", async (CreateKbDocRequest? body, CrmService crm, CancellationToken ct) =>
        {
            if (body is null) return Results.BadRequest(new { error = "datos requeridos" });
            try { return Results.Ok(await crm.CreateKbDocumentAsync(body, ct)); }
            catch (ArgumentException ex) { return Results.BadRequest(new { error = ex.Message }); }
        });

        MapCrm(agent);
    }

    // ── CRM del backoffice (cotizaciones, agenda, mantenimiento, reportes, config) ──
    private static void MapCrm(IEndpointRouteBuilder agent)
    {
        // Catalogo y plantilla de tecnicos: constantes del dominio, sin persistencia.
        agent.MapGet("/catalog", () => Results.Ok(
            Catalog.Items.Select(p => new CatalogItemDto(p.Id, p.Name, p.Desc, p.Price, p.Kw))));

        agent.MapGet("/technicians", () => Results.Ok(
            Technicians.All.Select(t => new TechnicianDto(t.Id, t.Name, t.Role, t.Zone, t.Photo, t.Available))));

        agent.MapGet("/quotes", async (CrmService crm, CancellationToken ct) =>
            Results.Ok(await crm.ListQuotesAsync(ct)));

        agent.MapPost("/quotes", async (CreateQuoteRequest? body, CrmService crm, HttpContext ctx, CancellationToken ct) =>
        {
            if (body is null) return Results.BadRequest(new { error = "datos requeridos" });
            var quote = await crm.CreateQuoteAsync(body, AgentId(ctx), ct);
            return quote is null
                ? Results.BadRequest(new { error = "la cotizacion necesita al menos una linea del catalogo" })
                : Results.Ok(quote);
        });

        agent.MapGet("/visits", async (CrmService crm, CancellationToken ct) =>
            Results.Ok(await crm.ListVisitsAsync(ct)));

        agent.MapPost("/visits", async (CreateVisitRequest? body, CrmService crm, CancellationToken ct) =>
        {
            if (body is null) return Results.BadRequest(new { error = "datos requeridos" });
            var visit = await crm.CreateVisitAsync(body, ct);
            return visit is null
                ? Results.BadRequest(new { error = "dia y hora son obligatorios" })
                : Results.Ok(visit);
        });

        agent.MapGet("/equipment", async (CrmService crm, CancellationToken ct) =>
            Results.Ok(await crm.ListEquipmentAsync(ct)));

        agent.MapPost("/equipment", async (CreateEquipmentRequest? body, CrmService crm, CancellationToken ct) =>
        {
            if (body is null) return Results.BadRequest(new { error = "datos requeridos" });
            var equipment = await crm.CreateEquipmentAsync(body, ct);
            return equipment is null
                ? Results.BadRequest(new { error = "el equipo necesita nombre" })
                : Results.Ok(equipment);
        });

        agent.MapGet("/reports", async (CrmService crm, CancellationToken ct) =>
            Results.Ok(await crm.ReportsAsync(ct)));

        agent.MapGet("/settings", async (CrmService crm, CancellationToken ct) =>
            Results.Ok(await crm.GetSettingsAsync(ct)));

        agent.MapPut("/settings", async (BotSettingsDto? body, CrmService crm, CancellationToken ct) =>
            body is null
                ? Results.BadRequest(new { error = "datos requeridos" })
                : Results.Ok(await crm.UpdateSettingsAsync(body, ct)));
    }

    private static string AgentId(HttpContext ctx)
        => ctx.User.FindFirst("sub")?.Value
           ?? ctx.User.FindFirst("nameid")?.Value
           ?? ctx.User.Identity?.Name
           ?? "agent";

    // ── INTERNAL (carga de KB, api key en tiempo constante) ──
    private static void MapInternal(IEndpointRouteBuilder app)
    {
        app.MapPost("/kb/ingest", async (
            KbIngestRequest? body, HttpRequest req, IConfiguration cfg, KbIngestService ingest,
            ILoggerFactory lf, CancellationToken ct) =>
        {
            var log = lf.CreateLogger("kb-ingest-audit");
            var ip = req.HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";
            var provided = req.Headers["X-Internal-Api-Key"].ToString();
            var expected = cfg["INTERNAL_API_KEY"] ?? Environment.GetEnvironmentVariable("INTERNAL_API_KEY");
            if (string.IsNullOrEmpty(provided) || string.IsNullOrEmpty(expected) || !FixedEquals(provided, expected))
            {
                log.LogWarning("kb/ingest: intento NO autorizado desde {Ip}", ip);
                return Results.Unauthorized();
            }
            if (body?.Documents is null || body.Documents.Count == 0)
                return Results.BadRequest(new { error = "documents requerido" });

            var result = await ingest.IngestAsync(body.Documents, ct);
            log.LogInformation("kb/ingest: aceptado desde {Ip} docs={Docs} chunks={Chunks} skipped={Skipped}",
                ip, result.Documents, result.Chunks, result.Skipped);
            return Results.Ok(result);
        });
    }

    // ─────────────────────────────── helpers ───────────────────────────────
    private static void PrepareSse(HttpResponse res)
    {
        res.Headers.ContentType = "text/event-stream";
        res.Headers.CacheControl = "no-cache";
        res.Headers["X-Accel-Buffering"] = "no"; // desactiva buffering en proxies (nginx)
    }

    private static string? Trunc(string? s, int max)
        => string.IsNullOrWhiteSpace(s) ? null : (s.Length <= max ? s : s[..max]);

    /// <summary>Trunca la IP por LFPDPPP: enmascara el ultimo octeto (IPv4) o deja solo el prefijo (IPv6).</summary>
    private static string? TruncateIp(IPAddress? ip)
    {
        if (ip is null) return null;
        if (ip.AddressFamily == AddressFamily.InterNetwork)
        {
            var p = ip.ToString().Split('.');
            if (p.Length == 4) { p[3] = "0"; return string.Join('.', p); }
        }
        var s = ip.ToString();
        return s.Length > 16 ? s[..16] + "::" : s;
    }

    private static bool FixedEquals(string a, string b)
        => CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(a), Encoding.UTF8.GetBytes(b));
}
