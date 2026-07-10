using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using HandySuites.Chatbot.Api.Models;

namespace HandySuites.Chatbot.Api.Services;

/// <summary>
/// Resultado de extraer datos de UN turno del visitante.
///
/// Es el espejo del esquema de la herramienta `update_lead` que usaria un LLM con
/// tool-calling: cada campo es nullable y `null` significa exactamente
/// "el visitante no lo menciono en este turno" (NO "borralo"). Nunca se rellena
/// con un valor por defecto: `Merge` solo escribe los campos no-null.
///
/// Hoy la extraccion es deterministica (regex + catalogo). Si mas adelante se
/// conecta un LLM con tools, basta con que devuelva este mismo record.
/// </summary>
public sealed record LeadUpdate(
    string? Name = null,
    string? Phone = null,
    string? Email = null,
    // casa | oficina | negocio
    string? PlaceType = null,
    string? Colony = null,
    string? Location = null,
    // Id del catalogo compartido (p5, osof, ...)
    string? InterestId = null,
    // cotizar | agendar | compra
    string? Intent = null,
    bool? Consent = null)
{
    /// <summary>True si el turno aporto al menos un dato.</summary>
    public bool HasAnything =>
        Name is not null || Phone is not null || Email is not null || PlaceType is not null ||
        Colony is not null || Location is not null || InterestId is not null ||
        Intent is not null || Consent is not null;
}

/// <summary>
/// Extraccion deterministica de datos del lead a partir del texto del visitante,
/// y derivacion (backend) de `Suggestion` y `Status`.
///
/// Regla dura: no se inventa nada. Si el visitante no lo dijo, el campo queda null
/// y la ficha del backoffice lo oculta.
/// </summary>
public static class LeadEnricher
{
    // ─────────────────────────── extraccion por turno ───────────────────────────

    private static readonly Regex EmailRx = new(
        @"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}", RegexOptions.Compiled);

    private static readonly Regex PhoneRx = new(
        @"(\+?\d[\d\s().\-]{7,}\d)", RegexOptions.Compiled);

    private static readonly Regex NameRx = new(
        @"(?:me llamo|mi nombre es|soy)\s+([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+)?)",
        RegexOptions.Compiled);

    // "Col. Centro" / "colonia Villa Bonita". El segundo token debe ir en mayuscula para
    // no tragarse el resto de la frase ("col centro al 644..." -> "centro").
    // El prefijo lleva `(?i:...)` en vez de RegexOptions.IgnoreCase: la opcion global
    // haria que `\p{Lu}` tambien casara minusculas y anularia esa guarda.
    private static readonly Regex ColonyRx = new(
        @"\b(?i:col(?:onia)?)\b\.?\s+(\p{L}[\p{L}]{1,20}(?:\s+\p{Lu}[\p{L}]{1,20})?)",
        RegexOptions.Compiled);

    // Solo captura ciudades que el visitante escribio en mayuscula tras "vivo/estoy en".
    // No hay lista de ciudades hardcodeada: eso seria inventar cobertura.
    private static readonly Regex LocationRx = new(
        @"\b(?:vivo|vivimos|estoy|estamos|radico)\s+(?:en|por)\s+(?!col(?:onia)?\b)(\p{Lu}[\p{L}]{2,20}(?:\s+\p{Lu}[\p{L}]{2,20})?)",
        RegexOptions.Compiled);

    private static readonly Regex CasaRx = new(@"\b(casa|hogar|departamento|depto)\b", RegexOptions.Compiled);
    private static readonly Regex OficinaRx = new(@"\b(oficina|despacho)\b", RegexOptions.Compiled);
    private static readonly Regex NegocioRx = new(@"\b(negocio|consultorio|restaurante|local|empresa)\b", RegexOptions.Compiled);

    // Aceptacion explicita del aviso de privacidad.
    private static readonly Regex ConsentRx = new(
        @"\b(?:acepto|estoy de acuerdo con)\b[^.?!]{0,24}\b(?:aviso|privacidad|terminos)\b", RegexOptions.Compiled);

    /// <summary>Lee un turno del visitante y devuelve solo lo que realmente dijo.</summary>
    public static LeadUpdate ExtractFromTurn(string? rawMessage)
    {
        if (string.IsNullOrWhiteSpace(rawMessage)) return new LeadUpdate();

        var norm = Normalize(rawMessage);

        var phone = ExtractPhone(rawMessage);
        var email = EmailRx.Match(rawMessage) is { Success: true } em ? em.Value.Trim() : null;
        var name = NameRx.Match(rawMessage) is { Success: true } nm ? nm.Groups[1].Value.Trim() : null;
        var colony = ColonyRx.Match(rawMessage) is { Success: true } cm ? cm.Groups[1].Value.Trim() : null;
        var location = LocationRx.Match(rawMessage) is { Success: true } lm ? lm.Groups[1].Value.Trim() : null;

        string? placeType = null;
        if (CasaRx.IsMatch(norm)) placeType = "casa";
        else if (OficinaRx.IsMatch(norm)) placeType = "oficina";
        else if (NegocioRx.IsMatch(norm)) placeType = "negocio";

        var interest = Catalog.DetectInterest(rawMessage)?.Id;
        var intent = DetectIntent(norm);

        // Consentimiento operativo: dejar un telefono/correo para cotizar ES la aceptacion.
        // Tambien vale la aceptacion explicita del aviso.
        bool? consent = (phone is not null || email is not null || ConsentRx.IsMatch(norm)) ? true : null;

        return new LeadUpdate(name, phone, email, placeType, colony, location, interest, intent, consent);
    }

    /// <summary>
    /// Escribe en el lead SOLO los campos mencionados. Nunca sobreescribe un valor
    /// existente con null, y no pisa PII previa con un dato del mismo turno.
    /// La PII (nombre/telefono/correo) requiere consentimiento (LFPDPPP).
    /// </summary>
    public static void Merge(Lead lead, LeadUpdate u)
    {
        if (u.Consent == true && !lead.Consent)
        {
            lead.Consent = true;
            lead.ConsentAt = DateTime.UtcNow;
        }

        if (lead.Consent)
        {
            if (u.Name is not null) lead.Name = u.Name;
            if (u.Phone is not null) lead.Phone = u.Phone;
            if (u.Email is not null) lead.Email = u.Email;
        }

        if (u.PlaceType is not null) lead.PlaceType = u.PlaceType;
        if (u.Colony is not null) lead.Colony = u.Colony;
        if (u.Location is not null) lead.Location = u.Location;
        if (u.InterestId is not null) lead.InterestId = u.InterestId;
        if (u.Intent is not null) lead.Intent ??= u.Intent;
    }

    // ───────────────────── metadatos de origen (deterministicos) ─────────────────────

    /// <summary>
    /// Canal, origen comercial, dispositivo y telefono de perfil, derivados de la
    /// conversacion. Solo escribe lo que la integracion realmente expone.
    /// </summary>
    public static void ApplySourceMetadata(Lead lead, Conversation conv)
    {
        lead.Channel = AgentService.ChannelStr(conv.Channel);
        lead.Source ??= DeriveSource(conv);

        // Dispositivo: solo el canal web trae User-Agent. WhatsApp/Messenger/IG no
        // exponen dispositivo, y "Meta Messaging" no es un dispositivo.
        if (conv.Channel == ChatChannel.Web && !string.IsNullOrWhiteSpace(conv.Device))
            lead.Device = conv.Device;

        // Nombre de perfil, cuando la integracion lo trajo.
        if (lead.Consent && string.IsNullOrWhiteSpace(lead.Name) && !string.IsNullOrWhiteSpace(conv.VisitorName))
            lead.Name = conv.VisitorName;

        // WhatsApp identifica al usuario por su wa_id, que ES su telefono.
        if (conv.Channel == ChatChannel.Whatsapp && string.IsNullOrWhiteSpace(lead.Phone))
        {
            var waId = WaIdFrom(conv.VisitorId);
            if (waId is not null)
            {
                lead.Phone = waId;
                if (!lead.Consent) { lead.Consent = true; lead.ConsentAt = DateTime.UtcNow; }
            }
        }

        if (string.IsNullOrWhiteSpace(lead.Location) && !string.IsNullOrWhiteSpace(conv.Location))
            lead.Location = conv.Location;
    }

    /// <summary>
    /// "campaña" cuando la conversacion trae referral / ctwa_clid / utm_*;
    /// si no, "directo" en canales de mensajeria y "organico" en la web.
    /// </summary>
    private static string DeriveSource(Conversation conv)
    {
        var origin = conv.OriginPage ?? "";
        if (origin.Contains("ctwa_clid", StringComparison.OrdinalIgnoreCase) ||
            origin.Contains("referral", StringComparison.OrdinalIgnoreCase) ||
            origin.Contains("utm_", StringComparison.OrdinalIgnoreCase))
            return "campaña";

        return conv.Channel == ChatChannel.Web ? "orgánico" : "directo";
    }

    /// <summary>`meta:whatsapp:5216441234567` -> `5216441234567`. Null si no aplica.</summary>
    private static string? WaIdFrom(string? visitorId)
    {
        if (string.IsNullOrWhiteSpace(visitorId)) return null;
        var last = visitorId[(visitorId.LastIndexOf(':') + 1)..];
        return last.Length is >= 10 and <= 15 && last.All(char.IsDigit) ? last : null;
    }

    // ─────────────────────── derivacion backend (suggestion/status) ───────────────────────

    /// <summary>
    /// Recalcula `Suggestion` y `Status` a partir de lo capturado. Idempotente:
    /// llamalo despues de cada escritura al lead.
    ///
    /// caliente     = telefono + interes + intencion de compra
    /// calificando  = algo capturado, pero falta dato para cotizar
    /// frio         = ni contacto ni interes (curioso)
    /// </summary>
    public static void ApplyDerived(Lead lead)
    {
        lead.Suggestion = Catalog.SuggestionFor(lead.InterestId);

        var hasContact = !string.IsNullOrWhiteSpace(lead.Phone) || !string.IsNullOrWhiteSpace(lead.Email);
        var hasInterest = !string.IsNullOrWhiteSpace(lead.InterestId);
        var hasIntent = !string.IsNullOrWhiteSpace(lead.Intent);
        var hasQualifier = !string.IsNullOrWhiteSpace(lead.PlaceType) || !string.IsNullOrWhiteSpace(lead.Colony);

        lead.Status = (hasContact && hasInterest && hasIntent) ? "caliente"
            : (hasContact || hasInterest || hasQualifier) ? "calificando"
            : "frio";

        lead.ActualizadoEn = DateTime.UtcNow;
    }

    // ─────────────────────────────── helpers ───────────────────────────────

    /// <summary>Intencion comercial declarada. Null cuando el turno no la expresa.</summary>
    public static string? DetectIntent(string normalizedText)
    {
        if (normalizedText.Contains("cotiz", StringComparison.Ordinal)) return "cotizar";
        if (normalizedText.Contains("agend", StringComparison.Ordinal) ||
            normalizedText.Contains("instalar", StringComparison.Ordinal) ||
            normalizedText.Contains("instalacion", StringComparison.Ordinal)) return "agendar";
        if (normalizedText.Contains("comprar", StringComparison.Ordinal) ||
            normalizedText.Contains("precio", StringComparison.Ordinal) ||
            normalizedText.Contains("me interesa", StringComparison.Ordinal)) return "compra";
        return null;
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

    /// <summary>Minusculas sin diacriticos: "instalación" -> "instalacion".</summary>
    private static string Normalize(string text)
    {
        var decomposed = text.ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var sb = new StringBuilder(decomposed.Length);
        foreach (var ch in decomposed)
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark) sb.Append(ch);
        return sb.ToString().Normalize(NormalizationForm.FormC);
    }
}
