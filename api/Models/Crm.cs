using System.ComponentModel.DataAnnotations.Schema;

namespace HandySuites.Chatbot.Api.Models;

/// <summary>
/// Cotizacion enviada por el asesor desde la bandeja. Las lineas se guardan como
/// jsonb (id de catalogo + cantidad + precio congelado al momento de enviar).
/// </summary>
public class Quote
{
    public int Id { get; set; }

    /// <summary>Conversacion de origen. Null cuando el asesor cotiza sin hilo.</summary>
    public int? ConversationId { get; set; }
    public Conversation? Conversation { get; set; }

    /// <summary>Folio visible (COT-0001). Se asigna en el servidor, secuencial por Id.</summary>
    public string Folio { get; set; } = "";

    /// <summary>Nombre mostrado en la tabla. Sale del lead/conversacion, no se inventa.</summary>
    public string? ClientName { get; set; }

    /// <summary>Resumen legible ("2x Purificador 5 etapas" o "3 productos").</summary>
    public string Summary { get; set; } = "";

    /// <summary>Total congelado al enviar (los precios del catalogo pueden cambiar despues).</summary>
    public decimal Monto { get; set; }

    /// <summary>web | whatsapp | facebook | instagram.</summary>
    public string Channel { get; set; } = "web";

    /// <summary>enviada | aceptada.</summary>
    public string Status { get; set; } = "enviada";

    /// <summary>[{"id":"p5","qty":1,"price":7900,"detected":true}] serializado.</summary>
    [Column(TypeName = "jsonb")]
    public string ItemsJson { get; set; } = "[]";

    public DateTime CreadoEn { get; set; } = DateTime.UtcNow;
}

/// <summary>Visita agendada (instalacion o servicio) que aparece en el calendario de Agenda.</summary>
public class Visit
{
    public int Id { get; set; }

    public int? ConversationId { get; set; }
    public Conversation? Conversation { get; set; }

    public string? ClientName { get; set; }

    /// <summary>Fecha de la visita. Se guarda como date (sin hora) para agrupar por dia.</summary>
    public DateOnly Day { get; set; }

    /// <summary>Hora en formato "HH:mm" tal como la captura el asesor.</summary>
    public string Hour { get; set; } = "10:00";

    /// <summary>Zona/colonia de la visita.</summary>
    public string? Zone { get; set; }

    /// <summary>Id del catalogo compartido.</summary>
    public string? ServiceId { get; set; }
    public string? ServiceName { get; set; }

    public string? TechnicianId { get; set; }
    public string? TechnicianName { get; set; }

    /// <summary>pend | ok | mant — controla el color del chip en el calendario.</summary>
    public string Status { get; set; } = "pend";

    public DateTime CreadoEn { get; set; } = DateTime.UtcNow;
}

/// <summary>Equipo instalado con seguimiento de mantenimiento (recordatorio de filtros).</summary>
public class Equipment
{
    public int Id { get; set; }

    public int? ConversationId { get; set; }
    public Conversation? Conversation { get; set; }

    public string? ClientName { get; set; }

    /// <summary>Equipo/modelo tal como lo escribe el asesor.</summary>
    public string Name { get; set; } = "";

    public DateOnly InstalledOn { get; set; }

    /// <summary>Null cuando nunca se le ha dado servicio (equipo nuevo).</summary>
    public DateOnly? LastServiceOn { get; set; }

    /// <summary>Derivado: InstalledOn + IntervalMonths.</summary>
    public DateOnly NextServiceOn { get; set; }

    /// <summary>Cada cuantos meses toca cambio de filtros (6 | 12 | 24).</summary>
    public int IntervalMonths { get; set; } = 12;

    public string Channel { get; set; } = "web";

    /// <summary>programado | enviado | respondido — estado del recordatorio automatico.</summary>
    public string ReminderStatus { get; set; } = "programado";

    public DateTime CreadoEn { get; set; } = DateTime.UtcNow;
}

/// <summary>
/// Configuracion del bot editable desde el backoffice. Fila unica (Id == 1):
/// el demo tiene un solo tenant.
/// </summary>
public class BotSettings
{
    public int Id { get; set; } = 1;

    public string BotName { get; set; } = "AquaDemo";
    public string Greeting { get; set; } = "Hola, soy el asistente. ¿Buscas purificador, filtros o instalación?";

    /// <summary>cercano | neutral | formal.</summary>
    public string Tone { get; set; } = "cercano";

    public bool AfterHours { get; set; } = true;
    public bool AskPhone { get; set; } = true;
    public bool Handoff { get; set; } = true;
    public bool Calc { get; set; } = true;

    /// <summary>never | ranges — que tanto puede decir el bot sobre precios.</summary>
    public string PriceRule { get; set; } = "never";

    /// <summary>Recordatorio automatico de mantenimiento activo.</summary>
    public bool RemindersOn { get; set; } = true;

    public DateTime? ActualizadoEn { get; set; }
}
