using System.Globalization;
using System.Text.Json;
using HandySuites.Chatbot.Api.Data;
using HandySuites.Chatbot.Api.Dtos;
using HandySuites.Chatbot.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace HandySuites.Chatbot.Api.Services;

/// <summary>
/// CRM del backoffice: cotizaciones, agenda de visitas, mantenimiento, reportes y
/// configuracion del bot. Todo sale de la base — no hay datos de demostracion
/// cableados: una tabla vacia se muestra vacia.
///
/// Las acciones que tienen contraparte para el cliente (enviar cotizacion, agendar
/// visita, registrar equipo) escriben en el hilo de la conversacion, de modo que el
/// visitante lo ve por SSE y el asesor lo ve en la bandeja.
/// </summary>
public class CrmService
{
    private const int ListLimit = 200;
    private const int ReportWindowDays = 30;
    private const int ReportBarDays = 14;

    private static readonly JsonSerializerOptions Json = new() { PropertyNameCaseInsensitive = true };

    private readonly ChatDbContext _db;
    private readonly AgentService _agents;
    private readonly KbIngestService _kb;
    private readonly ILogger<CrmService> _log;

    public CrmService(ChatDbContext db, AgentService agents, KbIngestService kb, ILogger<CrmService> log)
    {
        _db = db;
        _agents = agents;
        _kb = kb;
        _log = log;
    }

    // ────────────────────────────── cotizaciones ──────────────────────────────

    public async Task<QuoteListResponse> ListQuotesAsync(CancellationToken ct)
    {
        var rows = await _db.Quotes.AsNoTracking()
            .OrderByDescending(q => q.CreadoEn)
            .Take(ListLimit)
            .ToListAsync(ct);

        var items = rows.Select(ToQuoteDto).ToList();

        var monthStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var mes = rows.Where(q => q.CreadoEn >= monthStart).ToList();
        var aceptadas = mes.Where(q => q.Status == "aceptada").ToList();
        var montoAceptado = aceptadas.Sum(q => q.Monto);

        var kpis = new QuoteKpis(
            Mes: mes.Count,
            Aceptadas: aceptadas.Count,
            Seguimiento: mes.Count(q => q.Status == "enviada"),
            MontoAceptado: montoAceptado,
            MontoAceptadoLabel: Catalog.Money(montoAceptado));

        return new QuoteListResponse(items, kpis);
    }

    /// <summary>
    /// Persiste la cotizacion (folio, monto, canal, estado) y le manda al cliente el
    /// detalle por su mismo canal. El servidor recalcula precios desde el catalogo:
    /// nunca confia en el precio que mande el cliente HTTP.
    /// </summary>
    public async Task<QuoteDto?> CreateQuoteAsync(CreateQuoteRequest req, string agentId, CancellationToken ct)
    {
        var lines = (req.Items ?? new List<QuoteLineRequest>())
            .Select(i => new { Item = Catalog.Find(i.Id), i.Qty, i.Detected })
            .Where(x => x.Item is not null && x.Qty > 0)
            .Select(x => new QuoteLine(x.Item!.Id, Math.Min(x.Qty, 99), x.Item.Price, x.Detected))
            .ToList();

        if (lines.Count == 0) return null;

        var conv = req.ConversationId is { } cid
            ? await _db.Conversations.AsNoTracking().FirstOrDefaultAsync(c => c.Id == cid, ct)
            : null;

        var lead = conv is null
            ? null
            : await _db.Leads.AsNoTracking().FirstOrDefaultAsync(l => l.ConversationId == conv.Id, ct);

        var total = lines.Sum(l => l.Price * l.Qty);
        var status = req.Status == "aceptada" ? "aceptada" : "enviada";

        var quote = new Quote
        {
            ConversationId = conv?.Id,
            // Folio temporal: la columna es UNIQUE y el Id definitivo no existe hasta el INSERT.
            Folio = "tmp-" + Guid.NewGuid().ToString("N")[..12],
            ClientName = lead?.Name ?? conv?.VisitorName,
            Summary = SummaryOf(lines),
            Monto = total,
            Channel = conv is null ? "web" : AgentService.ChannelStr(conv.Channel),
            Status = status,
            ItemsJson = JsonSerializer.Serialize(lines, Json),
            CreadoEn = DateTime.UtcNow,
        };
        _db.Quotes.Add(quote);
        await _db.SaveChangesAsync(ct);

        quote.Folio = $"COT-{quote.Id:D4}";
        await _db.SaveChangesAsync(ct);

        if (conv is not null)
        {
            await _agents.PostSystemNoteAsync(conv.Id, $"Cotización {quote.Folio} enviada · {Catalog.Money(total)}", ct);

            // Mensaje al cliente por su mismo canal. Va como respuesta de asesor, asi que
            // usa el camino normal (silencia al bot mientras el asesor atiende).
            var detail = string.Join("\n", lines.Select(l =>
            {
                var item = Catalog.Find(l.Id)!;
                var qty = l.Qty > 1 ? $"{l.Qty}× " : "";
                return $"• {qty}{item.Name} — {Catalog.Money(l.Price * l.Qty)}";
            }));
            var body = $"Te comparto la cotización:\n{detail}\nTotal estimado: {Catalog.Money(total)}. ¿La agendamos?";
            await _agents.SendAsync(conv.Id, agentId, body, ct);
        }

        _log.LogInformation("Cotizacion {Folio} creada ({Monto}) conv={Conv}", quote.Folio, total, conv?.Id);
        return ToQuoteDto(quote);
    }

    private static string SummaryOf(IReadOnlyList<QuoteLine> lines)
    {
        if (lines.Count != 1) return $"{lines.Count} productos";
        var only = lines[0];
        var name = Catalog.Find(only.Id)?.Name ?? only.Id;
        return only.Qty > 1 ? $"{only.Qty}× {name}" : name;
    }

    private static QuoteDto ToQuoteDto(Quote q)
    {
        var lines = DeserializeLines(q.ItemsJson);
        var items = lines.Select(l =>
        {
            var item = Catalog.Find(l.Id);
            return new QuoteItemDto(
                l.Id, item?.Name ?? l.Id, item?.Desc ?? "", l.Qty, l.Price, l.Price * l.Qty, l.Detected);
        }).ToList();

        return new QuoteDto(
            q.Id, q.ConversationId, q.Folio, q.ClientName, q.Summary,
            q.Monto, Catalog.Money(q.Monto), q.Channel, q.Status, items, q.CreadoEn);
    }

    private static List<QuoteLine> DeserializeLines(string json)
    {
        try { return JsonSerializer.Deserialize<List<QuoteLine>>(json, Json) ?? new List<QuoteLine>(); }
        catch (JsonException) { return new List<QuoteLine>(); }
    }

    // ────────────────────────────── agenda de visitas ──────────────────────────────

    public async Task<VisitListResponse> ListVisitsAsync(CancellationToken ct)
    {
        var rows = await _db.Visits.AsNoTracking()
            .OrderBy(v => v.Day).ThenBy(v => v.Hour)
            .Take(ListLimit)
            .ToListAsync(ct);

        var items = rows.Select(v => new VisitDto(
            v.Id, v.ConversationId, v.ClientName, v.Day, v.Hour, v.Zone,
            v.ServiceId, v.ServiceName, v.TechnicianId, v.TechnicianName, v.Status, v.CreadoEn)).ToList();

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        // Semana Dom-Sab que contiene hoy (mismo criterio que el calendario del backoffice).
        var weekStart = today.AddDays(-(int)today.DayOfWeek);
        var weekEnd = weekStart.AddDays(6);

        var kpis = new VisitKpis(
            Semana: rows.Count(v => v.Day >= weekStart && v.Day <= weekEnd),
            Hoy: rows.Count(v => v.Day == today),
            PorConfirmar: rows.Count(v => v.Status == "pend"),
            TecnicosActivos: Technicians.All.Count(t => t.Available));

        return new VisitListResponse(items, kpis);
    }

    public async Task<VisitDto?> CreateVisitAsync(CreateVisitRequest req, CancellationToken ct)
    {
        // `Day` es un DateOnly no anulable: si el cliente lo omite llega como 0001-01-01.
        if (string.IsNullOrWhiteSpace(req.Hour) || req.Day.Year < 2000) return null;

        var conv = req.ConversationId is { } cid
            ? await _db.Conversations.AsNoTracking().FirstOrDefaultAsync(c => c.Id == cid, ct)
            : null;

        var service = Catalog.Find(req.ServiceId);
        var tech = Technicians.Find(req.TechnicianId);
        var status = req.Status is "ok" or "mant" ? req.Status : "pend";

        var visit = new Visit
        {
            ConversationId = conv?.Id,
            ClientName = string.IsNullOrWhiteSpace(req.ClientName) ? conv?.VisitorName : req.ClientName.Trim(),
            Day = req.Day,
            Hour = req.Hour.Trim(),
            Zone = string.IsNullOrWhiteSpace(req.Zone) ? null : req.Zone.Trim(),
            ServiceId = service?.Id,
            ServiceName = service?.Name,
            TechnicianId = tech?.Id,
            TechnicianName = tech?.Name,
            Status = status,
            CreadoEn = DateTime.UtcNow,
        };
        _db.Visits.Add(visit);
        await _db.SaveChangesAsync(ct);

        if (conv is not null)
        {
            var when = visit.Day.ToString("dd/MM/yyyy", CultureInfo.InvariantCulture);
            var who = tech is null ? "" : $" · {tech.Name}";
            await _agents.PostSystemNoteAsync(conv.Id, $"Visita agendada · {when} {visit.Hour}{who}", ct);
        }

        _log.LogInformation("Visita {Id} agendada {Day} {Hour} conv={Conv}", visit.Id, visit.Day, visit.Hour, conv?.Id);
        return new VisitDto(
            visit.Id, visit.ConversationId, visit.ClientName, visit.Day, visit.Hour, visit.Zone,
            visit.ServiceId, visit.ServiceName, visit.TechnicianId, visit.TechnicianName, visit.Status, visit.CreadoEn);
    }

    // ────────────────────────────── mantenimiento ──────────────────────────────

    public async Task<EquipmentListResponse> ListEquipmentAsync(CancellationToken ct)
    {
        var rows = await _db.Equipment.AsNoTracking()
            .OrderBy(e => e.NextServiceOn)
            .Take(ListLimit)
            .ToListAsync(ct);

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var monthEnd = new DateOnly(today.Year, today.Month, DateTime.DaysInMonth(today.Year, today.Month));

        var items = rows.Select(e => new EquipmentDto(
            e.Id, e.ConversationId, e.ClientName, e.Name,
            e.InstalledOn, e.LastServiceOn, e.NextServiceOn, e.IntervalMonths,
            e.Channel, e.ReminderStatus,
            e.NextServiceOn.DayNumber - today.DayNumber, e.CreadoEn)).ToList();

        var settings = await GetSettingsEntityAsync(ct);

        var kpis = new EquipmentKpis(
            Total: rows.Count,
            VencenEsteMes: rows.Count(e => e.NextServiceOn >= today && e.NextServiceOn <= monthEnd),
            Vencidos: rows.Count(e => e.NextServiceOn < today),
            RecordatoriosActivos: CountActiveReminders(rows, settings.RemindersOn));

        return new EquipmentListResponse(items, kpis, settings.RemindersOn);
    }

    /// <summary>
    /// Un recordatorio esta activo cuando esta programado Y el interruptor global del bot
    /// esta encendido. Con el interruptor apagado no se le escribe a nadie, asi que el KPI
    /// cae a cero en vez de seguir contando los equipos.
    /// </summary>
    private static int CountActiveReminders(IEnumerable<Equipment> rows, bool remindersOn)
        => remindersOn ? rows.Count(e => e.ReminderStatus == "programado") : 0;

    public async Task<EquipmentDto?> CreateEquipmentAsync(CreateEquipmentRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Name)) return null;

        var months = req.IntervalMonths is 6 or 12 or 24 ? req.IntervalMonths : 12;
        var installed = req.InstalledOn ?? DateOnly.FromDateTime(DateTime.UtcNow);

        var conv = req.ConversationId is { } cid
            ? await _db.Conversations.AsNoTracking().FirstOrDefaultAsync(c => c.Id == cid, ct)
            : null;

        var equipment = new Equipment
        {
            ConversationId = conv?.Id,
            ClientName = string.IsNullOrWhiteSpace(req.ClientName) ? conv?.VisitorName : req.ClientName.Trim(),
            Name = req.Name.Trim(),
            InstalledOn = installed,
            LastServiceOn = null, // equipo recien registrado: nunca se le ha dado servicio
            NextServiceOn = installed.AddMonths(months),
            IntervalMonths = months,
            Channel = conv is null ? "web" : AgentService.ChannelStr(conv.Channel),
            ReminderStatus = "programado",
            CreadoEn = DateTime.UtcNow,
        };
        _db.Equipment.Add(equipment);
        await _db.SaveChangesAsync(ct);

        if (conv is not null)
            await _agents.PostSystemNoteAsync(conv.Id,
                $"Equipo registrado · {equipment.Name} · recordatorio en {months} meses", ct);

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        return new EquipmentDto(
            equipment.Id, equipment.ConversationId, equipment.ClientName, equipment.Name,
            equipment.InstalledOn, equipment.LastServiceOn, equipment.NextServiceOn, equipment.IntervalMonths,
            equipment.Channel, equipment.ReminderStatus,
            equipment.NextServiceOn.DayNumber - today.DayNumber, equipment.CreadoEn);
    }

    // ────────────────────────────── configuracion del bot ──────────────────────────────

    private async Task<BotSettings> GetSettingsEntityAsync(CancellationToken ct)
    {
        var s = await _db.BotSettings.FirstOrDefaultAsync(x => x.Id == 1, ct);
        if (s is not null) return s;

        s = new BotSettings { Id = 1 };
        _db.BotSettings.Add(s);
        await _db.SaveChangesAsync(ct);
        return s;
    }

    public async Task<BotSettingsDto> GetSettingsAsync(CancellationToken ct)
        => ToSettingsDto(await GetSettingsEntityAsync(ct));

    public async Task<BotSettingsDto> UpdateSettingsAsync(BotSettingsDto dto, CancellationToken ct)
    {
        var s = await GetSettingsEntityAsync(ct);

        if (!string.IsNullOrWhiteSpace(dto.BotName)) s.BotName = dto.BotName.Trim();
        if (!string.IsNullOrWhiteSpace(dto.Greeting)) s.Greeting = dto.Greeting.Trim();
        if (dto.Tone is "cercano" or "neutral" or "formal") s.Tone = dto.Tone;
        if (dto.PriceRule is "never" or "ranges") s.PriceRule = dto.PriceRule;

        s.AfterHours = dto.AfterHours;
        s.AskPhone = dto.AskPhone;
        s.Handoff = dto.Handoff;
        s.Calc = dto.Calc;
        s.RemindersOn = dto.RemindersOn;
        s.ActualizadoEn = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return ToSettingsDto(s);
    }

    private static BotSettingsDto ToSettingsDto(BotSettings s) => new(
        s.BotName, s.Greeting, s.Tone, s.AfterHours, s.AskPhone, s.Handoff, s.Calc, s.PriceRule, s.RemindersOn);

    // ────────────────────────────── base de conocimiento ──────────────────────────────

    /// <summary>Alta de documento desde el backoffice. Reusa el pipeline de ingest (trocea + embeddings).</summary>
    public async Task<KbIngestResult> CreateKbDocumentAsync(CreateKbDocRequest req, CancellationToken ct)
    {
        var title = (req.Title ?? "").Trim();
        var content = (req.Content ?? "").Trim();
        if (title.Length == 0 || content.Length == 0)
            throw new ArgumentException("title y content son obligatorios");

        var category = string.IsNullOrWhiteSpace(req.Category) ? "general" : req.Category.Trim();
        var doc = new KbIngestDoc(Slugify(title), title, content, category);
        return await _kb.IngestAsync(new List<KbIngestDoc> { doc }, ct);
    }

    /// <summary>"Promociones de temporada" -> "promociones-de-temporada". Sin acentos, sin simbolos.</summary>
    private static string Slugify(string text)
    {
        var normalized = text.ToLowerInvariant().Normalize(System.Text.NormalizationForm.FormD);
        var chars = normalized
            .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
            .Select(c => char.IsLetterOrDigit(c) ? c : '-')
            .ToArray();

        var slug = new string(chars).Normalize(System.Text.NormalizationForm.FormC);
        while (slug.Contains("--", StringComparison.Ordinal)) slug = slug.Replace("--", "-", StringComparison.Ordinal);
        slug = slug.Trim('-');
        if (slug.Length > 160) slug = slug[..160].Trim('-');
        return slug.Length == 0 ? "documento" : slug;
    }

    // ────────────────────────────── reportes ──────────────────────────────

    /// <summary>
    /// Metricas reales de los ultimos 30 dias. Si la base esta vacia, todo sale en cero:
    /// no hay numeros de demostracion cableados.
    /// </summary>
    public async Task<ReportsResponse> ReportsAsync(CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var from = now.Date.AddDays(-ReportWindowDays);

        var convs = await _db.Conversations.AsNoTracking()
            .Where(c => c.CreadoEn >= from)
            .Select(c => new { c.CreadoEn, c.ResolvedByBot })
            .ToListAsync(ct);

        var leads = await _db.Leads.AsNoTracking()
            .Where(l => l.CreadoEn >= from)
            .Select(l => new { l.Phone, l.Email, l.InterestId, l.Channel })
            .ToListAsync(ct);

        var quotes = await _db.Quotes.AsNoTracking()
            .Where(q => q.CreadoEn >= from)
            .Select(q => new { q.Monto, q.Status })
            .ToListAsync(ct);

        var settings = await GetSettingsEntityAsync(ct);
        var equipmentActive = settings.RemindersOn
            ? await _db.Equipment.AsNoTracking().CountAsync(e => e.ReminderStatus == "programado", ct)
            : 0;

        var conversaciones = convs.Count;
        var calificadas = leads.Count(l => !string.IsNullOrWhiteSpace(l.InterestId));
        var conTelefono = leads.Count(l => !string.IsNullOrWhiteSpace(l.Phone) || !string.IsNullOrWhiteSpace(l.Email));
        var cotizaciones = quotes.Count;
        var aceptadas = quotes.Where(q => q.Status == "aceptada").ToList();
        var ventas = aceptadas.Sum(q => q.Monto);

        // Barras: una por dia natural de las ultimas 2 semanas (incluye hoy).
        var barStart = now.Date.AddDays(-(ReportBarDays - 1));
        var bars = Enumerable.Range(0, ReportBarDays).Select(i =>
        {
            var day = barStart.AddDays(i);
            return new ReportBar(
                day.ToString("dd/MM", CultureInfo.InvariantCulture),
                convs.Count(c => c.CreadoEn >= day && c.CreadoEn < day.AddDays(1)));
        }).ToList();

        var channelColors = new (string Key, string Name, string Color)[]
        {
            ("whatsapp", "WhatsApp", "#1FAF64"),
            ("facebook", "Facebook", "#1877F2"),
            ("instagram", "Instagram", "#C13584"),
            ("web", "Web", "#5C6B72"),
        };
        var porCanal = channelColors
            .Select(c => new ReportChannel(c.Name, leads.Count(l => l.Channel == c.Key), c.Color))
            .ToList();

        var embudo = new List<ReportFunnelStep>
        {
            new("Conversaciones", conversaciones, 100),
            new("Calificadas por el bot", calificadas, Pct(calificadas, conversaciones)),
            new("Leads con contacto", conTelefono, Pct(conTelefono, conversaciones)),
            new("Cotizaciones enviadas", cotizaciones, Pct(cotizaciones, conversaciones)),
            new("Ventas cerradas", aceptadas.Count, Pct(aceptadas.Count, conversaciones)),
        };

        var resueltas = convs.Count(c => c.ResolvedByBot);
        var hallazgos = new List<ReportFinding>
        {
            new($"{Pct(resueltas, conversaciones)}%", "de las conversaciones las resolvió el bot sin intervención humana."),
            new($"{Pct(conTelefono, conversaciones)}%", "de las conversaciones terminaron con un dato de contacto para cotizar."),
            new($"{aceptadas.Count}", $"cotizaciones aceptadas de {cotizaciones} enviadas en los últimos {ReportWindowDays} días."),
            new($"{equipmentActive}", "equipos con recordatorio de mantenimiento programado."),
        };

        return new ReportsResponse(
            conversaciones, conTelefono, cotizaciones, ventas, Catalog.Money(ventas),
            bars, porCanal, embudo, hallazgos);
    }

    private static int Pct(int part, int whole)
        => whole > 0 ? (int)Math.Round(100.0 * part / whole) : 0;
}
