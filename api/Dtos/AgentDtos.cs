namespace HandySuites.Chatbot.Api.Dtos;

// ── Bandeja (lista + counts + KPIs) ──
public record InboxItem(
    int Id, Guid PublicId, string Status, string Mode, bool Taken,
    string Channel, string? VisitorName, string? OriginPage, string? Device, string? Location,
    int UnreadForAgent, string? LastMessage, DateTime? LastVisitorAt, DateTime CreadoEn, bool HasLead);

public record InboxCounts(int Waiting, int Active, int Closed, int All);

/// <summary>KPIs del header de la bandeja.</summary>
public record InboxKpis(int Hoy, int Esperan, int Activas, int ResueltasBotPct);

public record InboxListResponse(List<InboxItem> Items, InboxCounts Counts, InboxKpis Kpis);

// ── Hilo (detalle) ──
public record ThreadMessage(long Id, string Role, string Content, DateTime CreadoEn, double? Confidence, string? AgentId);

/// <summary>
/// Ficha del lead. Todo campo null significa "no se capturo": el backoffice lo
/// oculta en vez de pintar un placeholder.
/// </summary>
public record InboxLead(
    string? Name, string? Email, string? Phone, string? Company, string? CompanySize,
    string? Intent, string? Reason, bool Consent,
    string? Channel, string? Source, string? Device, string? Location,
    string? PlaceType, string? Colony, string? InterestId, string? InterestName,
    string? Suggestion, string? LeadStatus);

public record ThreadResponse(
    int Id, Guid PublicId, string Status, string Mode, bool Taken, string? AssignedAgentId,
    string Channel, string? VisitorName, string? VisitorEmail, string? OriginPage, string? Device, string? Location,
    DateTime CreadoEn, List<ThreadMessage> Messages, InboxLead? Lead);

public record AgentSendRequest(string Message);

public record BadgesResponse(int InboxWaiting);

// ── Leads (lista real desde tabla leads + conversacion asociada) ──
/// <summary>`Status` es el estado de la CONVERSACION; `LeadStatus` el del lead (caliente/calificando/frio).</summary>
public record LeadListItem(
    int Id, int? ConversationId, string? Name, string? Email, string? Phone, string? Company,
    string? CompanySize, string? Message, string? Intent, string? Reason, string? Source, bool Consent,
    DateTime CreadoEn, DateTime? ActualizadoEn,
    string? Channel, string? Status, string? OriginPage,
    string? PlaceType, string? Colony, string? InterestId, string? InterestName,
    string? Suggestion, string? LeadStatus);

/// <summary>KPIs del header de Leads (todos reales).</summary>
public record LeadKpis(int Total, int ConContacto, int Calientes, int Calificando, int Hoy, int Semana);

public record LeadListResponse(List<LeadListItem> Items, LeadKpis Kpis);

// ── Base de conocimiento (kb_documents + conteo de chunks desde kb_embeddings) ──
public record KbDocumentItem(
    int Id, string Slug, string Title, string? Category, string Content, bool Activo, int ChunkCount,
    DateTime CreadoEn, DateTime? ActualizadoEn);

public record KbListResponse(List<KbDocumentItem> Items, int Total, int Activos, int Chunks);
