using System.Globalization;
using System.Runtime.CompilerServices;
using System.Text;
using System.Text.RegularExpressions;
using HandySuites.Chatbot.Api.Data;
using HandySuites.Chatbot.Api.Dtos;
using HandySuites.Chatbot.Api.Hubs;
using HandySuites.Chatbot.Api.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

namespace HandySuites.Chatbot.Api.Services;

/// <summary>
/// Orquesta el turno de chat (RAG + moderacion + silencio del bot) y el handoff/lead.
/// Contrato SSE hacia el widget: frames `data: {"delta":"..."}` y final `data: {"done":true,...}`.
/// </summary>
public class ChatService
{
    // Umbrales RAG (ajustables). Score = 1 - distancia coseno (1.0 = match perfecto).
    private const double MinScore = 0.25;       // piso de recuperacion
    private const int TopK = 4;                  // chunks de contexto
    private const double HandoffThreshold = 0.32; // por debajo => ofrecer asesor
    private const int MaxMessageLength = 2000;
    private const int HistoryTurns = 10;

    private readonly ChatDbContext _db;
    private readonly OpenAiClient _ai;
    private readonly ConversationStreamRegistry _reg;
    private readonly IHubContext<InboxHub> _hub;
    private readonly AgentNotifier _notifier;
    private readonly IConfiguration _cfg;
    private readonly ILogger<ChatService> _log;

    public ChatService(
        ChatDbContext db, OpenAiClient ai, ConversationStreamRegistry reg,
        IHubContext<InboxHub> hub, AgentNotifier notifier, IConfiguration cfg, ILogger<ChatService> log)
    {
        _db = db;
        _ai = ai;
        _reg = reg;
        _hub = hub;
        _notifier = notifier;
        _cfg = cfg;
        _log = log;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Turno de chat (SSE). Yields = payloads JSON (sin el prefijo "data: ").
    // ─────────────────────────────────────────────────────────────────────────
    public async IAsyncEnumerable<string> StreamTurnAsync(
        Conversation conv, string message, [EnumeratorCancellation] CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        message = (message ?? string.Empty).Trim();
        if (message.Length > MaxMessageLength) message = message[..MaxMessageLength];

        // Auto-reanudacion perezosa: human vencido => el bot retoma.
        if (conv.Mode == ConversationMode.Human && conv.ModeExpiresAt is { } exp && exp <= now)
        {
            conv.Mode = ConversationMode.Bot;
            conv.ModeExpiresAt = null;
            // Normaliza el estado: cualquier no-cerrada vuelve a bot (evita Waiting+Mode=Bot incoherente).
            if (conv.Status != ConversationStatus.Closed) conv.Status = ConversationStatus.Bot;
            _reg.Publish(conv.Id, new VisitorEvent("system", "El asistente retoma la conversacion."));
            await _hub.Clients.Group("agents").SendAsync("ConversationResumed", new { conversationId = conv.Id }, ct);
        }

        // Persistir mensaje del visitante (visible de inmediato para la bandeja).
        _db.Messages.Add(new ChatMessage
        {
            ConversationId = conv.Id, Role = MessageRole.Visitor, Content = message, CreadoEn = now
        });
        conv.LastVisitorAt = now;
        conv.ActualizadoEn = now;
        if (conv.Mode == ConversationMode.Human) conv.UnreadForAgent += 1;
        await _db.SaveChangesAsync(ct);

        // MODO HUMANO: el bot NO responde. Empuja al agente; el visitante espera por SSE.
        if (conv.Mode == ConversationMode.Human)
        {
            await _hub.Clients.Group($"conv:{conv.Id}")
                .SendAsync("VisitorMessage", new { conversationId = conv.Id, text = message, at = now }, ct);
            await _hub.Clients.Group("agents")
                .SendAsync("InboxActivity", new { conversationId = conv.Id, at = now }, ct);
            yield return ChatJson.S(new { done = true, mode = "human", botSuppressed = true });
            yield break;
        }

        // PII: el LLM (moderacion, embeddings, chat, historial) NUNCA recibe PII cruda.
        // El mensaje original ya quedo persistido arriba para que el asesor lo vea.
        var safeMessage = PiiRedactor.Redact(message);

        // MODO BOT — moderacion de entrada (bloquea ANTES de generar).
        if (await _ai.IsFlaggedAsync(safeMessage, ct))
        {
            const string neutral = "Lo siento, no puedo ayudarte con eso. Puedo responder dudas de AquaDemo: equipos, instalación, mantenimiento y rangos de precio.";
            _db.Messages.Add(new ChatMessage
            {
                ConversationId = conv.Id, Role = MessageRole.Bot, Content = neutral, CreadoEn = DateTime.UtcNow
            });
            await _db.SaveChangesAsync(ct);
            yield return ChatJson.S(new { delta = neutral });
            yield return ChatJson.S(new { done = true, handoff = false });
            yield break;
        }

        // Captura progresiva de lead: si el visitante dejo telefono/email/nombre o intencion de
        // cotizar/agendar, crea/actualiza el lead aunque no haya clic explicito en handoff.
        await TryAutoCaptureLeadAsync(conv, message, ct);

        // HANDOFF EXPLICITO POR TEXTO ("quiero hablar con un asesor humano").
        // Se evalua ANTES del RAG: pedir un humano no es una pregunta que el bot deba responder.
        // La conversacion pasa a Waiting y aparece en la bandeja del agente, igual que con el boton.
        if (WantsHuman(message))
        {
            var at = DateTime.UtcNow;
            MarkWaiting(conv, at);
            await UpsertLeadAsync(conv,
                name: null, email: null, phone: null, company: null, companySize: null,
                message: null, intent: null, reason: "explicit_message", consent: false);

            const string ack = "Claro, te paso con un asesor. En breve continuamos por aquí.";
            _db.Messages.Add(new ChatMessage
            {
                ConversationId = conv.Id, Role = MessageRole.Bot, Content = ack, CreadoEn = at
            });
            await _db.SaveChangesAsync(ct);
            await PublishWaitingAsync(conv, at, ct);

            foreach (var part in ChunkForTyping(ack))
            {
                ct.ThrowIfCancellationRequested();
                yield return ChatJson.S(new { delta = part });
            }
            yield return ChatJson.S(new { done = true, handoff = true, handoffStatus = "waiting" });
            yield break;
        }

        // RAG: recuperar contexto.
        var hits = await SearchKbAsync(safeMessage, ct);
        var topScore = hits.Count > 0 ? hits[0].Score : 0.0;
        var handoff = hits.Count == 0 || topScore < HandoffThreshold;

        var systemPrompt = BuildSystemPrompt(hits);
        var history = await BuildHistoryAsync(conv.Id, ct);
        var stats = new StreamStats();

        // Generar COMPLETO en buffer (para poder moderar la salida antes de mostrarla).
        var sb = new StringBuilder();
        try
        {
            await foreach (var delta in _ai.StreamChatAsync(systemPrompt, history, stats, ct))
                sb.Append(delta);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested)
        {
            throw; // cancelacion real del visitante: propaga para cortar el turno.
        }
        catch (OperationCanceledException)
        {
            // Timeout del HttpClient (no cancelacion del visitante): tratar como fallo temporal.
            stats.Failed = true;
        }
        catch (Exception ex)
        {
            _log.LogWarning(ex, "Fallo de transporte con OpenAI (conv {Id})", conv.Id);
            stats.Failed = true;
        }
        var answer = sb.ToString().Trim();

        if (string.IsNullOrWhiteSpace(answer))
        {
            // OpenAI fallo/timeout/vacio: respuesta amable especifica en vez de dejar al widget sin respuesta.
            _log.LogWarning("Respuesta del modelo vacia (conv {Id}, aiFailed={Failed}); se usa fallback temporal.", conv.Id, stats.Failed);
            answer = "Tuve un problema temporal generando la respuesta. Puedo pasarte con un asesor o puedes intentar de nuevo en unos segundos.";
            handoff = true;
        }
        else if (await _ai.IsFlaggedAsync(answer, ct))
        {
            _log.LogWarning("Salida del modelo marcada por moderacion (conv {Id}); se reemplaza.", conv.Id);
            answer = "Prefiero no responder eso. Puedo ayudarte con dudas de AquaDemo (equipos, instalación, mantenimiento) o pasarte con un asesor.";
            handoff = true;
        }

        // Redaccion de PII en la SALIDA (el bot nunca emite/persiste correo/telefono/RFC/etc.).
        answer = PiiRedactor.Redact(answer);
        answer = SanitizeDemoScope(answer);

        // Emitir la respuesta ya moderada en trozos (efecto de escritura).
        foreach (var part in ChunkForTyping(answer))
        {
            ct.ThrowIfCancellationRequested();
            yield return ChatJson.S(new { delta = part });
        }

        // Persistir respuesta del bot + estado.
        var sourcesJson = hits.Count > 0
            ? ChatJson.S(hits.Select(h => new { slug = h.Slug, title = h.Title, score = Math.Round(h.Score, 3) }))
            : null;
        _db.Messages.Add(new ChatMessage
        {
            ConversationId = conv.Id, Role = MessageRole.Bot, Content = answer,
            Confidence = topScore, Sources = sourcesJson, TokensUsed = stats.CompletionTokens,
            CreadoEn = DateTime.UtcNow
        });
        conv.ResolvedByBot = !handoff;
        conv.ActualizadoEn = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        var clientSources = hits.Select(h => new { title = h.Title, snippet = Truncate(h.ChunkText, 160) });
        yield return ChatJson.S(new { done = true, handoff, sources = clientSources });
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Handoff explicito (boton "Hablar con una persona").
    // ─────────────────────────────────────────────────────────────────────────
    public async Task RequestHandoffAsync(Conversation conv, HandoffRequest body, CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        MarkWaiting(conv, now);

        var reason = string.IsNullOrWhiteSpace(body.Reason) ? "explicit" : body.Reason;
        await UpsertLeadAsync(conv,
            name: body.Lead?.Nombre, email: body.Lead?.Email, phone: body.Lead?.Telefono,
            company: null, companySize: null, message: body.Lead?.Mensaje,
            intent: null, reason: reason, consent: body.Consent);

        await _db.SaveChangesAsync(ct);
        await PublishWaitingAsync(conv, now, ct);
    }

    /// <summary>Deja la conversacion en espera de asesor y anota el rastro de sistema. No persiste.</summary>
    private void MarkWaiting(Conversation conv, DateTime now)
    {
        conv.Status = ConversationStatus.Waiting;
        // Libera el lock human: si un agente estaba activo y el visitante re-solicita asesor,
        // no dejar Waiting+Mode=Human (estado zombie que silencia al bot sin agente asignado).
        conv.Mode = ConversationMode.Bot;
        conv.ModeExpiresAt = null;
        conv.ResolvedByBot = false;
        conv.ActualizadoEn = now;

        _db.Messages.Add(new ChatMessage
        {
            ConversationId = conv.Id, Role = MessageRole.System,
            Content = "El visitante solicito hablar con un asesor.", CreadoEn = now
        });
    }

    /// <summary>Avisa al visitante (SSE) y a la bandeja de agentes (SignalR + correo).</summary>
    private async Task PublishWaitingAsync(Conversation conv, DateTime now, CancellationToken ct)
    {
        _reg.Publish(conv.Id, new VisitorEvent("system", "Te estamos pasando con un asesor. En breve te atienden."));
        await _hub.Clients.Group("agents")
            .SendAsync("InboxWaiting", new { conversationId = conv.Id, publicId = conv.PublicId, at = now }, ct);
        await _notifier.NotifyHandoffAsync(conv, ct);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Captura progresiva de lead (/lead).
    // ─────────────────────────────────────────────────────────────────────────
    public async Task CaptureLeadAsync(Conversation conv, LeadRequest body, CancellationToken ct = default)
    {
        await UpsertLeadAsync(conv,
            body.Name, body.Email, body.Phone, body.Company, body.CompanySize,
            body.Message, body.Intent, reason: "lead_form", consent: body.Consent);
        conv.ActualizadoEn = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────
    private async Task UpsertLeadAsync(
        Conversation conv, string? name, string? email, string? phone, string? company,
        string? companySize, string? message, string? intent, string? reason, bool consent)
    {
        var lead = await _db.Leads.FirstOrDefaultAsync(l => l.ConversationId == conv.Id);
        if (lead == null)
        {
            lead = new Lead { ConversationId = conv.Id, Source = "chatbot-web", CreadoEn = DateTime.UtcNow };
            _db.Leads.Add(lead);
        }

        lead.Reason ??= reason;
        if (!string.IsNullOrWhiteSpace(intent)) lead.Intent = intent;

        // LFPDPPP: solo persistir PII si el visitante dio consentimiento.
        if (consent)
        {
            if (!string.IsNullOrWhiteSpace(name)) lead.Name = name;
            if (!string.IsNullOrWhiteSpace(email)) lead.Email = email;
            if (!string.IsNullOrWhiteSpace(phone)) lead.Phone = phone;
            if (!string.IsNullOrWhiteSpace(company)) lead.Company = company;
            if (!string.IsNullOrWhiteSpace(companySize)) lead.CompanySize = companySize;
            if (!string.IsNullOrWhiteSpace(message)) lead.Message = message;
            if (!lead.Consent) { lead.Consent = true; lead.ConsentAt = DateTime.UtcNow; }
        }

        lead.ActualizadoEn = DateTime.UtcNow;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Captura progresiva de lead a partir del texto del visitante (sin clic explicito).
    // ─────────────────────────────────────────────────────────────────────────
    private static readonly Regex EmailRx = new(
        @"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}", RegexOptions.Compiled);
    private static readonly Regex PhoneRx = new(
        @"(\+?\d[\d\s().\-]{7,}\d)", RegexOptions.Compiled);
    private static readonly Regex NameRx = new(
        @"(?:me llamo|mi nombre es|soy)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)",
        RegexOptions.Compiled);

    private async Task TryAutoCaptureLeadAsync(Conversation conv, string rawMessage, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(rawMessage)) return;

        var email = ExtractEmail(rawMessage);
        var phone = ExtractPhone(rawMessage);
        var name = ExtractName(rawMessage);
        var intent = DetectIntent(rawMessage);
        var hasContact = email != null || phone != null;

        // Sin contacto, sin intencion y sin nombre: no hay nada que capturar.
        if (!hasContact && intent == null && name == null) return;

        var lead = await _db.Leads.FirstOrDefaultAsync(l => l.ConversationId == conv.Id, ct);
        if (lead == null)
        {
            lead = new Lead { ConversationId = conv.Id, Source = "chatbot-web", CreadoEn = DateTime.UtcNow };
            _db.Leads.Add(lead);
        }

        lead.Reason ??= "auto_capture";
        if (intent != null) lead.Intent ??= intent;

        if (hasContact)
        {
            // Consentimiento implicito operativo: el visitante escribio su contacto para cotizacion.
            if (email != null) lead.Email = email;
            if (phone != null) lead.Phone = phone;
            if (name != null && string.IsNullOrWhiteSpace(lead.Name)) lead.Name = name;
            if (!lead.Consent)
            {
                lead.Consent = true;
                lead.ConsentAt = DateTime.UtcNow;
                lead.Reason = "auto_capture";
            }
        }

        // Nombre declarado explicitamente: util para que el asesor salude en la bandeja.
        if (name != null && string.IsNullOrWhiteSpace(conv.VisitorName)) conv.VisitorName = name;

        lead.ActualizadoEn = DateTime.UtcNow;
        _log.LogInformation(
            "Auto-captura de lead (conv {Id}): contacto={Contacto} intent={Intent}", conv.Id, hasContact, intent);
    }

    private static string? ExtractEmail(string text)
    {
        var m = EmailRx.Match(text);
        return m.Success ? m.Value.Trim() : null;
    }

    private static string? ExtractPhone(string text)
    {
        foreach (Match m in PhoneRx.Matches(text))
        {
            var digits = new string(m.Value.Where(char.IsDigit).ToArray());
            if (digits.Length is >= 10 and <= 13) return m.Value.Trim();
        }
        return null;
    }

    private static string? ExtractName(string text)
    {
        var m = NameRx.Match(text);
        return m.Success ? m.Groups[1].Value.Trim() : null;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Deteccion de handoff explicito: el visitante pide expresamente un humano.
    // Tres formas, evaluadas sobre el texto normalizado (minusculas, sin acentos):
    //   1. verbo de contacto + sustantivo humano  -> "quiero hablar con un asesor"
    //   2. verbo de deseo + sustantivo inequivoco -> "necesito un asesor"
    //   3. frase hecha                            -> "asesor humano", "persona real"
    // "persona"/"alguien" solo cuentan en la forma 1: son ambiguos en este dominio
    // ("cotizar para 8 personas" no es una peticion de handoff).
    // ─────────────────────────────────────────────────────────────────────────
    private const string ContactVerb =
        @"hablar|hable|hablen|platicar|chatear|comunicar(?:me|nos)?|contactar(?:me|nos)?|conectar(?:me|nos)?|" +
        @"atender(?:me|nos)?|atienda|atiendan|pas(?:a|as|ar|arme|ame|en|enme)|transferir(?:me)?|derivar(?:me)?";
    private const string DesireVerb = @"quiero|necesito|deseo|quisiera|requiero|dame|mandame|manden";
    private const string StrongNoun =
        @"asesor(?:es|a|as)?|agente(?:s)?|ejecutiv[oa]s?|representante(?:s)?|operador(?:a|es|as)?|" +
        @"human[oa]s?|vendedor(?:a|es|as)?";
    private const string WeakNoun = @"persona|alguien";

    private static readonly Regex ContactHumanRx = new(
        $@"\b(?:{ContactVerb})\b[^.?!]{{0,30}}?\b(?:{StrongNoun}|{WeakNoun})\b", RegexOptions.Compiled);

    private static readonly Regex DesireHumanRx = new(
        $@"\b(?:{DesireVerb})\b[^.?!]{{0,30}}?\b(?:{StrongNoun})\b", RegexOptions.Compiled);

    private static readonly Regex HumanPhraseRx = new(
        @"\b(?:asesor|agente|ejecutivo|representante|operador|vendedor)\s+human[oa]\b|" +
        @"\bpersona\s+real\b|\bser\s+human[oa]\b|\bhumano\s+real\b", RegexOptions.Compiled);

    // Negacion acotada: solo "no <verbo de deseo>" y "sin <sustantivo humano>".
    // Un patron mas amplio marcaria como negativo "sin costo, quiero un asesor".
    private static readonly Regex HandoffNegationRx = new(
        @"\bno\s+(?:quiero|necesito|deseo|quisiera|hace falta)\b|" +
        @"\bsin\s+(?:asesor|agente|human[oa]|persona)\b",
        RegexOptions.Compiled);

    /// <summary>El texto del visitante pide explicitamente atencion humana.</summary>
    internal static bool WantsHuman(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return false;
        var t = Normalize(text);
        if (HandoffNegationRx.IsMatch(t)) return false;
        return ContactHumanRx.IsMatch(t) || DesireHumanRx.IsMatch(t) || HumanPhraseRx.IsMatch(t);
    }

    /// <summary>Minusculas sin diacriticos: "podría" -> "podria", "Asesor" -> "asesor".</summary>
    private static string Normalize(string text)
    {
        var decomposed = text.ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(decomposed.Length);
        foreach (var ch in decomposed)
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark) sb.Append(ch);
        return sb.ToString().Normalize(NormalizationForm.FormC);
    }

    private static string? DetectIntent(string text)
    {
        var t = text.ToLowerInvariant();
        if (t.Contains("cotiz")) return "cotizar";
        if (t.Contains("agend") || t.Contains("instalar") || t.Contains("instalacion") || t.Contains("instalación"))
            return "agendar";
        if (t.Contains("comprar") || t.Contains("precio") || t.Contains("me interesa")) return "compra";
        return null;
    }

    private async Task<List<KbHit>> SearchKbAsync(string query, CancellationToken ct)
    {
        var vec = await _ai.EmbedAsync(query, ct);
        if (vec == null) return new List<KbHit>();

        // Columnas en snake_case: el ChatDbContext usa UseSnakeCaseNamingConvention,
        // que tambien aplica al mapeo de SqlQueryRaw (propiedad ChunkText -> columna chunk_text).
        var rows = await _db.Database.SqlQueryRaw<KbHitRow>(@"
            SELECT d.slug, d.title, e.chunk_text,
                   1 - (e.embedding <=> {0}::vector) AS score
            FROM kb_embeddings e
            JOIN kb_documents d ON d.id = e.document_id
            WHERE d.activo = true
              AND 1 - (e.embedding <=> {0}::vector) >= {1}
            ORDER BY e.embedding <=> {0}::vector
            LIMIT {2}", vec, MinScore, TopK).ToListAsync(ct);

        return rows.Select(r => new KbHit(r.Slug, r.Title, r.ChunkText, r.Score)).ToList();
    }

    private string BuildSystemPrompt(IReadOnlyList<KbHit> hits)
    {
        var basePrompt = _cfg["Ai:PublicSystemPrompt"]
            ?? "Eres el asistente publico de AquaDemo, una demo para negocios de venta, instalacion y mantenimiento de purificadores de agua. " +
               "Responde en espanol mexicano, breve y claro, solo sobre equipos, instalacion, mantenimiento y rangos de precio. " +
               "Nunca menciones Handy Suites, CFDI, ERP, cobranza ni software administrativo. No inventes precios ni disponibilidad; " +
               "si no puedes responder con seguridad, ofrece pasar con un asesor.";

        if (hits.Count == 0)
        {
            return basePrompt +
                "\n\nNo hay contexto de la base de conocimiento para esta pregunta. " +
                "Si no puedes responder con seguridad general sobre el producto, ofrece pasar con un asesor; " +
                "no inventes datos, precios ni funciones.";
        }

        var ctx = string.Join("\n\n", hits.Select((h, i) => $"[{i + 1}] ({h.Slug} - {h.Title})\n{h.ChunkText}"));
        return basePrompt +
            "\n\nUsa EXCLUSIVAMENTE el siguiente CONTEXTO para responder. Si el contexto no contiene la respuesta, " +
            "dilo con honestidad y ofrece un asesor; nunca inventes precios ni funciones. Responde breve y claro.\n\n" +
            "CONTEXTO:\n" + ctx;
    }

    private async Task<List<ChatTurn>> BuildHistoryAsync(int conversationId, CancellationToken ct)
    {
        var recent = await _db.Messages
            .Where(m => m.ConversationId == conversationId &&
                        (m.Role == MessageRole.Visitor || m.Role == MessageRole.Bot || m.Role == MessageRole.Agent))
            .OrderByDescending(m => m.Id)
            .Take(HistoryTurns)
            .ToListAsync(ct);

        recent.Reverse();
        // Redacta PII del historial antes de mandarlo al modelo.
        return recent
            .Select(m => new ChatTurn(m.Role == MessageRole.Visitor ? "user" : "assistant", PiiRedactor.Redact(m.Content)))
            .ToList();
    }

    /// <summary>Trozos de ~28 chars preservando todos los caracteres (incluye saltos de linea).</summary>
    private static IEnumerable<string> ChunkForTyping(string text)
    {
        const int size = 28;
        for (var i = 0; i < text.Length; i += size)
            yield return text.Substring(i, Math.Min(size, text.Length - i));
    }

    private static string Truncate(string s, int max)
        => string.IsNullOrEmpty(s) || s.Length <= max ? s : s[..max].TrimEnd() + "...";

    private static string SanitizeDemoScope(string answer)
    {
        if (string.IsNullOrWhiteSpace(answer)) return answer;
        var banned = new[] { "handy", "cfdi", "erp", "cobranza", "rutas" };
        return banned.Any(term => answer.Contains(term, StringComparison.OrdinalIgnoreCase))
            ? "Ese tema no corresponde a esta demo de purificadores de agua. Te puedo ayudar con equipos, instalación, mantenimiento, rangos de precio o pasar tu solicitud a un asesor."
            : answer;
    }

    private class KbHitRow
    {
        public string Slug { get; set; } = "";
        public string Title { get; set; } = "";
        public string ChunkText { get; set; } = "";
        public double Score { get; set; }
    }
}
