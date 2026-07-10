using System.Globalization;

namespace HandySuites.Chatbot.Api.Services;

/// <summary>Un producto o servicio del catálogo AquaDemo.</summary>
public sealed record CatalogItem(string Id, string Name, string Desc, decimal Price, string[] Kw, string? ImageUrl);

/// <summary>
/// Catálogo AquaDemo — ESPEJO GENERADO. No editar aquí.
///
/// Fuente única: `shared/catalog.ts` en la raíz del monorepo. Los espejos
/// (admin/src/lib/catalog.ts, widget/src/lib/catalog.ts y este archivo) deben
/// mantenerse alineados: `Id`, `Price` y `Kw` son el contrato compartido.
/// El bot detecta por `Kw`, el backoffice cotiza por `Price` y el lead guarda
/// `InterestId`.
/// </summary>
public static class Catalog
{
    public static readonly IReadOnlyList<CatalogItem> Items = new[]
    {
        new CatalogItem("p5", "Purificador 5 etapas", "Ósmosis inversa PKRO100-5P · 100 GPD", 7900m,
            new[] { "5 etapas", "cinco etapas", "pkro", "osmosis", "ósmosis", "purificador" },
            "https://via.placeholder.com/150/0000FF/FFFFFF?text=Purificador5Etapas"),
        new CatalogItem("osof", "Ósmosis inversa · oficina", "Equipo de alto consumo para oficina o negocio", 12900m,
            new[] { "oficina", "negocio", "consultorio", "personas", "empresa" },
            "https://via.placeholder.com/150/00FF00/FFFFFF?text=OsmosisOficina"),
        new CatalogItem("alc", "Módulo agua alcalina", "Mejora de mineralización y pH", 2400m,
            new[] { "alcalina", "alcalino", "ph", "mineraliz" },
            "https://via.placeholder.com/150/FF0000/FFFFFF?text=AguaAlcalina"),
        new CatalogItem("uv", "Lámpara luz ultravioleta", "Esterilización UV del agua", 1850m,
            new[] { "uv", "ultravioleta", "lámpara", "lampara", "esteriliz" },
            "https://via.placeholder.com/150/FFFF00/000000?text=LuzUV"),
        new CatalogItem("filt", "Cambio de filtros", "Prefiltros + carbón · servicio incluido", 1200m,
            new[] { "filtro", "filtros", "repuesto", "cambio de filtro" },
            "https://via.placeholder.com/150/00FFFF/000000?text=CambioFiltros"),
        new CatalogItem("grifo", "Grifo de agua potable", "Grifo de cocina o despachador", 650m,
            new[] { "grifo", "llave", "despachador" },
            "https://via.placeholder.com/150/FF00FF/FFFFFF?text=GrifoAgua"),
        new CatalogItem("inst", "Instalación", "Visita e instalación por técnico", 900m,
            new[] { "instala", "instalación", "instalacion", "montaje" },
            "https://via.placeholder.com/150/800000/FFFFFF?text=Instalacion"),
        new CatalogItem("mant", "Mantenimiento", "Revisión, limpieza y detección de fugas", 850m,
            new[] { "mantenimiento", "servicio", "revisión", "revision", "fuga", "sarro" },
            "https://via.placeholder.com/150/008000/FFFFFF?text=Mantenimiento"),
    };

    /// <summary>Servicios (mano de obra): no requieren una línea de instalación aparte.</summary>
    private static readonly HashSet<string> ServiceIds = new(StringComparer.Ordinal) { "filt", "inst", "mant" };

    public static CatalogItem? Find(string? id)
        => string.IsNullOrWhiteSpace(id) ? null : Items.FirstOrDefault(p => p.Id == id);

    /// <summary>Productos mencionados en un texto libre. Mismo criterio que `detectProducts` en TS.</summary>
    public static IReadOnlyList<CatalogItem> Detect(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return Array.Empty<CatalogItem>();
        var t = text.ToLowerInvariant();
        return Items.Where(p => p.Kw.Any(k => t.Contains(k, StringComparison.Ordinal))).ToList();
    }

    /// <summary>El primer producto detectado, o null.</summary>
    public static CatalogItem? DetectOne(string? text) => Detect(text).FirstOrDefault();

    /// <summary>
    /// Interes del lead. Igual que <see cref="Detect"/> pero exigiendo limite de palabra
    /// en las claves de 1-3 letras ("uv", "ph"): `Contains("uv")` casa dentro de "tuvo",
    /// "estuvo" o "lluvia", y ese falso positivo se persistiria en el lead.
    ///
    /// `Detect` conserva la semantica exacta del espejo TS (`detectProducts`), que se usa
    /// para preseleccionar lineas de cotizacion — ahi un falso positivo es visible y el
    /// asesor lo quita antes de enviar.
    /// </summary>
    public static CatalogItem? DetectInterest(string? text)
    {
        if (string.IsNullOrWhiteSpace(text)) return null;
        var t = text.ToLowerInvariant();
        return Items.FirstOrDefault(p => p.Kw.Any(k => MatchesKeyword(t, k)));
    }

    private static bool MatchesKeyword(string haystack, string keyword)
    {
        if (keyword.Length > 3) return haystack.Contains(keyword, StringComparison.Ordinal);

        // Clave corta: exige que no este pegada a otra letra por ningun lado.
        var from = 0;
        while (true)
        {
            var i = haystack.IndexOf(keyword, from, StringComparison.Ordinal);
            if (i < 0) return false;
            var beforeOk = i == 0 || !char.IsLetter(haystack[i - 1]);
            var after = i + keyword.Length;
            var afterOk = after >= haystack.Length || !char.IsLetter(haystack[after]);
            if (beforeOk && afterOk) return true;
            from = i + 1;
        }
    }

    public static bool IsService(string id) => ServiceIds.Contains(id);

    /// <summary>`$7,900`. Formato fijo (InvariantCulture) para igualar al espejo TS.</summary>
    public static string Money(decimal n)
        => "$" + Math.Round(n, MidpointRounding.AwayFromZero).ToString("N0", CultureInfo.InvariantCulture);

    /// <summary>
    /// Sugerencia derivada del interés detectado — nunca inventada.
    /// Equipo => "&lt;producto&gt; + instalación"; servicio => el servicio tal cual.
    /// </summary>
    public static string? SuggestionFor(string? interestId)
    {
        var item = Find(interestId);
        if (item is null) return null;
        return IsService(item.Id) ? item.Name : $"{item.Name} + instalación";
    }
}
