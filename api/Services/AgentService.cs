using HandySuites.Chatbot.Api.Data;
using HandySuites.Chatbot.Api.Dtos;
using HandySuites.Chatbot.Api.Hubs;
using HandySuites.Chatbot.Api.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace HandySuites.Chatbot.Api.Services;

/// <summary>
/// Logica de la bandeja del agente (consola SA): listar, tomar, responder, cerrar.
/// Tomar/responder ponen mode=human con TTL deslizante (silencio del bot) y empujan al visitante por SSE.
/// </summary>
public class AgentService
{
    public const int HumanTtlHours = 2;
    private const int ListLimit = 100;

    private readonly ChatDbContext _db;
    private readonly ConversationStreamRegistry _reg;
    private readonly IHubContext<InboxHub> _hub;
    private readonly ILogger<AgentService> _log;

    public AgentService(ChatDbContext db, ConversationStreamRegistry reg, IHubContext<InboxHub> hub, ILogger<AgentService> log)
    {
        _db = db;
        _reg = reg;
        _hub = hub;
        _log = log;
    }

    public async Task<InboxListResponse> ListAsync(string? tab, CancellationToken ct)
    {
        var baseQ = _db.Conversations.AsNoTracking();

        var counts = new InboxCounts(
            Waiting: await baseQ.CountAsync(c => c.Status == ConversationStatus.Waiting, ct),
            Active: await baseQ.CountAsync(c => c.Status == ConversationStatus.Active, ct),
            Closed: await baseQ.CountAsync(c => c.Status == ConversationStatus.Closed, ct),
            All: await baseQ.CountAsync(c => c.Status != ConversationStatus.Closed, ct));

        var todayStart = DateTime.UtcNow.Date;
        var hoy = await baseQ.CountAsync(c => c.CreadoEn >= todayStart, ct);
        var resolved = await baseQ.CountAsync(c => c.ResolvedByBot && c.CreadoEn >= todayStart, ct);
        var kpis = new InboxKpis(
            Hoy: hoy,
            Esperan: counts.Waiting,
            Activas: counts.Active,
            ResueltasBotPct: hoy > 0 ? (int)Math.Round(100.0 * resolved / hoy) : 0);

        IQueryable<Conversation> q = baseQ;
        q = tab switch
        {
            "waiting" => q.Where(c => c.Status == ConversationStatus.Waiting),
            "active" => q.Where(c => c.Status == ConversationStatus.Active),
            "closed" => q.Where(c => c.Status == ConversationStatus.Closed),
            _ => q.Where(c => c.Status != ConversationStatus.Closed)
        };

        var rows = await q
            .OrderByDescending(c => c.ActualizadoEn ?? c.CreadoEn)
            .Take(ListLimit)
            .Select(c => new
            {
                c.Id, c.PublicId, c.Status, c.Mode, c.Taken, c.Channel, c.VisitorName,
                c.OriginPage, c.Device, c.Location, c.UnreadForAgent, c.LastVisitorAt, c.CreadoEn,
                Last = c.Messages.OrderByDescending(m => m.Id).Select(m => m.Content).FirstOrDefault(),
                HasLead = _db.Leads.Any(l => l.ConversationId == c.Id)
            })
            .ToListAsync(ct);

        var items = rows.Select(c => new InboxItem(
            c.Id, c.PublicId, StatusStr(c.Status), ModeStr(c.Mode), c.Taken, ChannelStr(c.Channel), c.VisitorName,
            c.OriginPage, c.Device, c.Location, c.UnreadForAgent, c.Last, c.LastVisitorAt, c.CreadoEn, c.HasLead)).ToList();

        return new InboxListResponse(items, counts, kpis);
    }

    public async Task<ThreadResponse?> GetThreadAsync(int id, CancellationToken ct)
    {
        var c = await _db.Conversations
            .Include(x => x.Messages.OrderBy(m => m.Id))
            .FirstOrDefaultAsync(x => x.Id == id, ct);
        if (c is null) return null;

        var lead = await _db.Leads.AsNoTracking().FirstOrDefaultAsync(l => l.ConversationId == id, ct);

        return new ThreadResponse(
            c.Id, c.PublicId, StatusStr(c.Status), ModeStr(c.Mode), c.Taken, c.AssignedAgentId,
            ChannelStr(c.Channel), c.VisitorName, c.VisitorEmail, c.OriginPage, c.Device, c.Location, c.CreadoEn,
            c.Messages.Select(m => new ThreadMessage(m.Id, RoleStr(m.Role), m.Content, m.CreadoEn, m.Confidence, m.AgentId)).ToList(),
            lead is null ? null : ToInboxLead(lead));
    }

    private static InboxLead ToInboxLead(Lead l) => new(
        l.Name, l.Email, l.Phone, l.Company, l.CompanySize, l.Intent, l.Reason, l.Consent,
        l.Channel, l.Source, l.Device, l.Location,
        l.PlaceType, l.Colony, l.InterestId, Catalog.Find(l.InterestId)?.Name,
        l.Suggestion, l.Status);

    /// <summary>
    /// Rastro de sistema en el hilo (cotizacion enviada, visita agendada, equipo registrado).
    /// Lo ve el asesor en la bandeja y el visitante por SSE. No cambia el modo de la conversacion.
    /// </summary>
    public async Task<bool> PostSystemNoteAsync(int conversationId, string text, CancellationToken ct)
    {
        var c = await _db.Conversations.FirstOrDefaultAsync(x => x.Id == conversationId, ct);
        if (c is null) return false;

        var now = DateTime.UtcNow;
        var note = new ChatMessage
        {
            ConversationId = conversationId, Role = MessageRole.System, Content = text, CreadoEn = now
        };
        _db.Messages.Add(note);
        c.ActualizadoEn = now;
        await _db.SaveChangesAsync(ct);

        _reg.Publish(conversationId, new VisitorEvent("system", text, MessageId: note.Id));
        await _hub.Clients.Group("agents").SendAsync("InboxActivity", new { conversationId, at = now }, ct);
        return true;
    }

    public async Task<ThreadResponse?> TakeAsync(int id, string agentId, CancellationToken ct)
    {
        var c = await _db.Conversations.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (c is null) return null;
        if (c.Status == ConversationStatus.Closed) return await GetThreadAsync(id, ct);

        var now = DateTime.UtcNow;
        c.Status = ConversationStatus.Active;
        c.Taken = true;
        c.AssignedAgentId = agentId;
        c.Mode = ConversationMode.Human;
        c.ModeExpiresAt = now.AddHours(HumanTtlHours);
        c.UnreadForAgent = 0;
        c.LastAgentAt = now;
        c.ActualizadoEn = now;
        var joinedMessage = new ChatMessage
        {
            ConversationId = id, Role = MessageRole.System, AgentId = agentId,
            Content = "Un asesor se unio a la conversacion.", CreadoEn = now
        };
        _db.Messages.Add(joinedMessage);
        await _db.SaveChangesAsync(ct);

        _reg.Publish(id, new VisitorEvent("system", "Un asesor se unio a la conversacion.", MessageId: joinedMessage.Id));
        await _hub.Clients.Group("agents").SendAsync("InboxTaken", new { conversationId = id, agentId }, ct);

        return await GetThreadAsync(id, ct);
    }

    public async Task<bool> SendAsync(int id, string agentId, string text, CancellationToken ct)
    {
        text = (text ?? string.Empty).Trim();
        if (text.Length == 0) return false;

        var c = await _db.Conversations.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (c is null || c.Status == ConversationStatus.Closed) return false;

        var now = DateTime.UtcNow;
        var agentMessage = new ChatMessage
        {
            ConversationId = id, Role = MessageRole.Agent, AgentId = agentId, Content = text, CreadoEn = now
        };
        _db.Messages.Add(agentMessage);
        c.LastAgentAt = now;
        c.ActualizadoEn = now;
        c.Mode = ConversationMode.Human;
        c.ModeExpiresAt = now.AddHours(HumanTtlHours); // refresca TTL en cada respuesta
        if (c.Status == ConversationStatus.Waiting)
        {
            c.Status = ConversationStatus.Active;
            c.Taken = true;
            c.AssignedAgentId ??= agentId;
        }
        await _db.SaveChangesAsync(ct);

        _reg.Publish(id, new VisitorEvent("agent_message", text, MessageId: agentMessage.Id));
        await _hub.Clients.Group($"conv:{id}").SendAsync("AgentMessage", new { conversationId = id, text, at = now }, ct);
        return true;
    }

    public async Task<bool> CloseAsync(int id, string agentId, CancellationToken ct)
    {
        var c = await _db.Conversations.FirstOrDefaultAsync(x => x.Id == id, ct);
        if (c is null) return false;

        var now = DateTime.UtcNow;
        c.Status = ConversationStatus.Closed;
        c.Mode = ConversationMode.Bot;
        c.ModeExpiresAt = null;
        c.CerradoEn = now;
        c.ActualizadoEn = now;
        var closedMessage = new ChatMessage
        {
            ConversationId = id, Role = MessageRole.System, AgentId = agentId,
            Content = "La conversacion fue cerrada por el asesor.", CreadoEn = now
        };
        _db.Messages.Add(closedMessage);
        await _db.SaveChangesAsync(ct);

        _reg.Publish(id, new VisitorEvent("closed", "La conversacion se cerro.", MessageId: closedMessage.Id));
        await _hub.Clients.Group("agents").SendAsync("InboxClosed", new { conversationId = id }, ct);
        return true;
    }

    public Task<int> WaitingCountAsync(CancellationToken ct)
        => _db.Conversations.CountAsync(c => c.Status == ConversationStatus.Waiting, ct);

    // ── Leads reales (tabla leads join conversation) ──
    public async Task<LeadListResponse> ListLeadsAsync(CancellationToken ct)
    {
        var rows = await _db.Leads.AsNoTracking()
            .OrderByDescending(l => l.ActualizadoEn ?? l.CreadoEn)
            .Take(ListLimit)
            .Select(l => new
            {
                l.Id, l.ConversationId, l.Name, l.Email, l.Phone, l.Company, l.CompanySize,
                l.Message, l.Intent, l.Reason, l.Source, l.Consent, l.CreadoEn, l.ActualizadoEn,
                l.PlaceType, l.Colony, l.InterestId, l.Suggestion,
                LeadStatus = l.Status,
                LeadChannel = l.Channel,
                ConvChannel = l.Conversation != null ? (ChatChannel?)l.Conversation.Channel : null,
                ConvStatus = l.Conversation != null ? (ConversationStatus?)l.Conversation.Status : null,
                OriginPage = l.Conversation != null ? l.Conversation.OriginPage : null
            })
            .ToListAsync(ct);

        var items = rows.Select(l => new LeadListItem(
            l.Id, l.ConversationId, l.Name, l.Email, l.Phone, l.Company, l.CompanySize,
            l.Message, l.Intent, l.Reason, l.Source, l.Consent, l.CreadoEn, l.ActualizadoEn,
            l.LeadChannel ?? (l.ConvChannel.HasValue ? ChannelStr(l.ConvChannel.Value) : null),
            l.ConvStatus.HasValue ? StatusStr(l.ConvStatus.Value) : null,
            l.OriginPage,
            l.PlaceType, l.Colony, l.InterestId, Catalog.Find(l.InterestId)?.Name,
            l.Suggestion, l.LeadStatus)).ToList();

        var todayStart = DateTime.UtcNow.Date;
        var weekStart = todayStart.AddDays(-7);
        var kpis = new LeadKpis(
            Total: rows.Count,
            ConContacto: rows.Count(l => !string.IsNullOrWhiteSpace(l.Phone) || !string.IsNullOrWhiteSpace(l.Email)),
            Calientes: rows.Count(l => l.LeadStatus == "caliente"),
            Calificando: rows.Count(l => l.LeadStatus == "calificando"),
            Hoy: rows.Count(l => l.CreadoEn >= todayStart),
            Semana: rows.Count(l => l.CreadoEn >= weekStart));

        return new LeadListResponse(items, kpis);
    }

    // ── Base de conocimiento real (kb_documents + conteo de chunks) ──
    public async Task<KbListResponse> ListKbDocumentsAsync(bool includeInactive, CancellationToken ct)
    {
        var q = _db.KbDocuments.AsNoTracking();
        if (!includeInactive) q = q.Where(d => d.Activo);

        var rows = await q
            .OrderByDescending(d => d.Activo)
            .ThenByDescending(d => d.ActualizadoEn ?? d.CreadoEn)
            .Select(d => new KbDocumentItem(
                d.Id, d.Slug, d.Title, d.Category, d.Content, d.Activo,
                d.Embeddings.Count(),
                d.CreadoEn, d.ActualizadoEn))
            .ToListAsync(ct);

        return new KbListResponse(rows, rows.Count, rows.Count(d => d.Activo), rows.Sum(d => d.ChunkCount));
    }

    // ── mapeo enum -> string para el frontend ──
    internal static string StatusStr(ConversationStatus s) => s switch
    {
        ConversationStatus.Waiting => "waiting",
        ConversationStatus.Bot => "bot",
        ConversationStatus.Active => "active",
        ConversationStatus.Closed => "closed",
        _ => "bot"
    };

    internal static string ModeStr(ConversationMode m) => m == ConversationMode.Human ? "human" : "bot";

    internal static string RoleStr(MessageRole r) => r switch
    {
        MessageRole.Visitor => "visitor",
        MessageRole.Bot => "bot",
        MessageRole.Agent => "agent",
        MessageRole.System => "system",
        _ => "system"
    };

    internal static string ChannelStr(ChatChannel c) => c switch
    {
        ChatChannel.Web => "web",
        ChatChannel.Whatsapp => "whatsapp",
        ChatChannel.Facebook => "facebook",
        ChatChannel.Instagram => "instagram",
        _ => "web"
    };
}
