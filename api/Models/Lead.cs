namespace HandySuites.Chatbot.Api.Models;

/// <summary>
/// Lead capturado durante una conversacion del chatbot (handoff / captura progresiva).
/// LFPDPPP: no se persiste PII (name/email/phone/company) salvo que Consent == true.
///
/// Enriquecimiento (Fase AquaDemo): los campos de abajo se llenan SOLO con lo que el
/// visitante dijo o con lo que se deriva de forma determinista (canal, dispositivo).
/// Un campo null significa "no se capturo": la ficha lo oculta en vez de inventarlo.
/// </summary>
public class Lead
{
    public int Id { get; set; }

    /// <summary>Conversacion de origen (unica por lead). Opcional: un lead puede crearse sin conversacion.</summary>
    public int? ConversationId { get; set; }
    public Conversation? Conversation { get; set; }

    // --- PII (solo con consentimiento) ---
    public string? Name { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Company { get; set; }

    /// <summary>Tamano de empresa declarado (ej. "1-5", "6-20", "20+"). Captura progresiva.</summary>
    public string? CompanySize { get; set; }

    /// <summary>Mensaje libre del visitante asociado al lead.</summary>
    public string? Message { get; set; }

    // --- Clasificacion ---
    /// <summary>Intencion inferida (ej. "cotizar", "agendar", "compra").</summary>
    public string? Intent { get; set; }

    /// <summary>Motivo del handoff (ej. "explicit", "low_confidence", "auto_capture").</summary>
    public string? Reason { get; set; }

    /// <summary>
    /// Origen comercial. Campana cuando la conversacion trae referral/ctwa_clid/utm;
    /// si no, "directo" (el visitante escribio al negocio) u "organico".
    /// </summary>
    public string? Source { get; set; }

    // --- Enriquecimiento derivado (nunca inventado) ---
    /// <summary>Canal de la integracion por la que entro: web | whatsapp | facebook | instagram.</summary>
    public string? Channel { get; set; }

    /// <summary>User-Agent resumido. Solo para canal web: WhatsApp/Meta no exponen dispositivo.</summary>
    public string? Device { get; set; }

    /// <summary>Ciudad/zona declarada por el visitante o inferida por la conversacion.</summary>
    public string? Location { get; set; }

    /// <summary>Tipo de lugar declarado: "casa" | "oficina" | "negocio".</summary>
    public string? PlaceType { get; set; }

    /// <summary>Colonia declarada por el visitante (ej. "Centro").</summary>
    public string? Colony { get; set; }

    /// <summary>Id del catalogo compartido (p5, osof, alc, uv, filt, grifo, inst, mant).</summary>
    public string? InterestId { get; set; }

    /// <summary>Sugerencia derivada de InterestId. Ver Services.Catalog.SuggestionFor.</summary>
    public string? Suggestion { get; set; }

    /// <summary>Estado derivado en backend: "caliente" | "calificando" | "frio".</summary>
    public string? Status { get; set; }

    // --- Consentimiento LFPDPPP ---
    /// <summary>El visitante acepto el aviso de privacidad. Sin esto, no se guarda PII.</summary>
    public bool Consent { get; set; }
    public DateTime? ConsentAt { get; set; }

    // --- Conversion a cliente (Fase 2) ---
    public int? ConvertedClienteId { get; set; }
    public int? ConvertedTenantId { get; set; }

    /// <summary>True si ya se notifico al asesor por este lead (idempotencia de notificacion).</summary>
    public bool Notificado { get; set; }

    public DateTime CreadoEn { get; set; } = DateTime.UtcNow;
    public DateTime? ActualizadoEn { get; set; }
}
