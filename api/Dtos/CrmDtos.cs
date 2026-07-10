namespace HandySuites.Chatbot.Api.Dtos;

// ── Catálogo y técnicos (lectura, sin persistencia) ──
public record CatalogItemDto(string Id, string Name, string Desc, decimal Price, string[] Kw);
public record TechnicianDto(string Id, string Name, string Role, string Zone, string Photo, bool Available);

// ── Cotizaciones ──
/// <summary>Linea de cotizacion tal como se guarda en `quotes.items_json`.</summary>
public record QuoteLine(string Id, int Qty, decimal Price, bool Detected);

/// <summary>Lo que manda el modal Cotizar. El precio y el total los recalcula el servidor.</summary>
public record QuoteLineRequest(string Id, int Qty, bool Detected = false);

public record CreateQuoteRequest(
    int? ConversationId, List<QuoteLineRequest>? Items, string? Status);

public record QuoteItemDto(string Id, string Name, string Desc, int Qty, decimal Price, decimal LineTotal, bool Detected);

public record QuoteDto(
    int Id, int? ConversationId, string Folio, string? ClientName, string Summary,
    decimal Monto, string MontoLabel, string Channel, string Status,
    List<QuoteItemDto> Items, DateTime CreadoEn);

public record QuoteKpis(int Mes, int Aceptadas, int Seguimiento, decimal MontoAceptado, string MontoAceptadoLabel);
public record QuoteListResponse(List<QuoteDto> Items, QuoteKpis Kpis);

// ── Agenda ──
public record CreateVisitRequest(
    int? ConversationId, string? ClientName, DateOnly Day, string Hour, string? Zone,
    string? ServiceId, string? TechnicianId, string? Status);

public record VisitDto(
    int Id, int? ConversationId, string? ClientName, DateOnly Day, string Hour, string? Zone,
    string? ServiceId, string? ServiceName, string? TechnicianId, string? TechnicianName,
    string Status, DateTime CreadoEn);

public record VisitKpis(int Semana, int Hoy, int PorConfirmar, int TecnicosActivos);
public record VisitListResponse(List<VisitDto> Items, VisitKpis Kpis);

// ── Mantenimiento ──
public record CreateEquipmentRequest(
    int? ConversationId, string? ClientName, string Name, DateOnly? InstalledOn, int IntervalMonths);

public record EquipmentDto(
    int Id, int? ConversationId, string? ClientName, string Name,
    DateOnly InstalledOn, DateOnly? LastServiceOn, DateOnly NextServiceOn, int IntervalMonths,
    string Channel, string ReminderStatus,
    // Dias hasta el proximo servicio. Negativo = vencido.
    int DueInDays, DateTime CreadoEn);

public record EquipmentKpis(int Total, int VencenEsteMes, int Vencidos, int RecordatoriosActivos);
public record EquipmentListResponse(List<EquipmentDto> Items, EquipmentKpis Kpis, bool RemindersOn);

// ── Reportes ──
public record ReportBar(string Label, int Value);
public record ReportChannel(string Name, int Value, string Color);
public record ReportFunnelStep(string Name, int Value, int Pct);
public record ReportFinding(string Value, string Text);

public record ReportsResponse(
    int Conversaciones, int LeadsConTelefono, int Cotizaciones,
    decimal VentasAtribuidas, string VentasAtribuidasLabel,
    List<ReportBar> ConversacionesPorDia,
    List<ReportChannel> LeadsPorCanal,
    List<ReportFunnelStep> Embudo,
    List<ReportFinding> Hallazgos);

// ── Configuración del bot ──
public record BotSettingsDto(
    string BotName, string Greeting, string Tone,
    bool AfterHours, bool AskPhone, bool Handoff, bool Calc,
    string PriceRule, bool RemindersOn);

// ── Base de conocimiento (alta desde el backoffice) ──
public record CreateKbDocRequest(string Title, string? Category, string Content);
