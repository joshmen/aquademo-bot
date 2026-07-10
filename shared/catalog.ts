/**
 * Catálogo AquaDemo — FUENTE ÚNICA.
 *
 * `admin/` y `widget/` son paquetes npm independientes, cada uno con su propio
 * Dockerfile que solo copia su directorio: un `import '../../shared/catalog'`
 * compila en local pero rompe la imagen. Por eso este archivo se replica como
 * espejo byte a byte en:
 *
 *   - admin/src/lib/catalog.ts   (espejo TS)
 *   - widget/src/lib/catalog.ts  (espejo TS)
 *   - api/Services/Catalog.cs    (espejo C#)
 *
 * Cualquier cambio aquí debe copiarse a los tres. `id`, `price` y `kw` son el
 * contrato compartido: el bot detecta por `kw`, el backoffice cotiza por `price`
 * y el lead guarda `interestId`.
 */

export type CatalogId = 'p5' | 'osof' | 'alc' | 'uv' | 'filt' | 'grifo' | 'inst' | 'mant';

export type CatalogItem = {
  id: CatalogId;
  name: string;
  desc: string;
  price: number;
  /** Palabras clave en minúsculas, con y sin acento, para detección por substring. */
  kw: string[];
};

export const CATALOG: readonly CatalogItem[] = [
  { id: 'p5', name: 'Purificador 5 etapas', desc: 'Ósmosis inversa PKRO100-5P · 100 GPD', price: 7900, kw: ['5 etapas', 'cinco etapas', 'pkro', 'osmosis', 'ósmosis', 'purificador'] },
  { id: 'osof', name: 'Ósmosis inversa · oficina', desc: 'Equipo de alto consumo para oficina o negocio', price: 12900, kw: ['oficina', 'negocio', 'consultorio', 'personas', 'empresa'] },
  { id: 'alc', name: 'Módulo agua alcalina', desc: 'Mejora de mineralización y pH', price: 2400, kw: ['alcalina', 'alcalino', 'ph', 'mineraliz'] },
  { id: 'uv', name: 'Lámpara luz ultravioleta', desc: 'Esterilización UV del agua', price: 1850, kw: ['uv', 'ultravioleta', 'lámpara', 'lampara', 'esteriliz'] },
  { id: 'filt', name: 'Cambio de filtros', desc: 'Prefiltros + carbón · servicio incluido', price: 1200, kw: ['filtro', 'filtros', 'repuesto', 'cambio de filtro'] },
  { id: 'grifo', name: 'Grifo de agua potable', desc: 'Grifo de cocina o despachador', price: 650, kw: ['grifo', 'llave', 'despachador'] },
  { id: 'inst', name: 'Instalación', desc: 'Visita e instalación por técnico', price: 900, kw: ['instala', 'instalación', 'instalacion', 'montaje'] },
  { id: 'mant', name: 'Mantenimiento', desc: 'Revisión, limpieza y detección de fugas', price: 850, kw: ['mantenimiento', 'servicio', 'revisión', 'revision', 'fuga', 'sarro'] },
] as const;

/** Foto por producto. Reutiliza los assets de la landing (no hay fotos inventadas). */
export const PRODUCT_IMAGE: Record<CatalogId, string> = {
  p5: 'bajo-tarja',
  osof: 'familia',
  alc: 'familia',
  uv: 'bajo-tarja',
  filt: 'instalacion',
  grifo: 'grifo',
  inst: 'instalacion',
  mant: 'instalacion',
};

/** Ruta pública de la foto. `admin/` y `widget/` sirven ambos `/demo-assets/renovacion/`. */
export function productImageUrl(id: CatalogId): string {
  return `/demo-assets/renovacion/${PRODUCT_IMAGE[id]}.png`;
}

/**
 * `$7,900`. Separador de miles manual en vez de `toLocaleString('es-MX')`:
 * el ICU del servidor y el del navegador pueden diferir y romper la hidratación.
 */
export function money(n: number): string {
  const v = Math.round(n);
  const sign = v < 0 ? '-' : '';
  return sign + '$' + Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function findProduct(id: string | null | undefined): CatalogItem | undefined {
  return id ? CATALOG.find((p) => p.id === id) : undefined;
}

/** Productos mencionados en un texto libre (una conversación completa, por ejemplo). */
export function detectProducts(text: string | null | undefined): CatalogItem[] {
  if (!text) return [];
  const t = text.toLowerCase();
  return CATALOG.filter((p) => p.kw.some((k) => t.includes(k)));
}

/** El primer producto detectado, o `undefined`. Usado para preseleccionar servicio. */
export function detectProduct(text: string | null | undefined): CatalogItem | undefined {
  return detectProducts(text)[0];
}

/** Servicios (no equipo): se cotizan como mano de obra, no requieren instalación aparte. */
const SERVICE_IDS: ReadonlySet<string> = new Set<CatalogId>(['filt', 'inst', 'mant']);

export function isService(id: string): boolean {
  return SERVICE_IDS.has(id);
}

/**
 * Sugerencia derivada del interés detectado — nunca inventada.
 * Equipo => "<producto> + instalación"; servicio => el servicio tal cual.
 */
export function suggestionFor(interestId: string | null | undefined): string | null {
  const item = findProduct(interestId);
  if (!item) return null;
  return isService(item.id) ? item.name : `${item.name} + instalación`;
}
