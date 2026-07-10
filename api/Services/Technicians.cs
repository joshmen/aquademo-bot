namespace HandySuites.Chatbot.Api.Services;

/// <summary>Tecnico de campo asignable a una visita.</summary>
public sealed record Technician(string Id, string Name, string Role, string Zone, string Photo, bool Available);

/// <summary>
/// Plantilla de tecnicos del demo. Es personal de la empresa, no datos de cliente:
/// vive en codigo (no en la base) porque no se edita desde el backoffice.
///
/// Las fotos son avatares SVG generados, sin rostro y sin persona real. Si el cliente
/// aporta fotos reales, basta con reemplazar los archivos de `public/assets/`.
/// </summary>
public static class Technicians
{
    public static readonly IReadOnlyList<Technician> All = new[]
    {
        new Technician("luis", "Luis M.", "Instalaciones", "Zona Centro", "/assets/tec-luis.svg", true),
        new Technician("ramon", "Ramón S.", "Ósmosis y luz UV", "Zona Norte", "/assets/tec-ramon.svg", false),
        new Technician("diego", "Diego P.", "Mantenimiento", "Foráneas", "/assets/tec-diego.svg", true),
        new Technician("ivan", "Iván C.", "Instalaciones", "Zona Sur", "/assets/tec-ivan.svg", true),
    };

    public static Technician? Find(string? id)
        => string.IsNullOrWhiteSpace(id) ? null : All.FirstOrDefault(t => t.Id == id);
}
