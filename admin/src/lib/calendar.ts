/** Utilidades de calendario compartidas por la Agenda y el datepicker del modal. */

export const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

/** Domingo → Sábado, igual que la rejilla. */
export const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const WEEKDAYS_MINI = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
export const WEEKDAYS_LONG = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export type CalCell = { date: Date; out: boolean };

/**
 * 42 celdas (6 semanas) empezando en domingo, con los días de relleno del mes
 * anterior/siguiente marcados `out`. Tamaño fijo: la rejilla no salta de alto al
 * cambiar de mes.
 */
export function monthGrid(year: number, month: number): CalCell[] {
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: CalCell[] = [];

  for (let i = 0; i < firstWeekday; i++) cells.push({ date: new Date(year, month, i - firstWeekday + 1), out: true });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ date: new Date(year, month, d), out: false });
  for (let n = 1; cells.length < 42; n++) cells.push({ date: new Date(year, month + 1, n), out: true });

  return cells;
}

/**
 * `YYYY-MM-DD` en hora LOCAL. `toISOString()` convierte a UTC y en México (UTC-6/-7)
 * devuelve el día anterior para cualquier fecha antes de las 06:00, que es como una
 * visita agendada el día 8 aparece el 7 en el calendario.
 */
export function isoDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayIso(): string {
  return isoDay(new Date());
}

/** "Viernes 10 de julio, 2026" para la etiqueta del datepicker. */
export function longDateLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const date = new Date(y, m - 1, d);
  return `${WEEKDAYS_LONG[date.getDay()]} ${d} de ${MONTHS[m - 1].toLowerCase()}, ${y}`;
}

export function addMonths(year: number, month: number, delta: number): { year: number; month: number } {
  const total = year * 12 + month + delta;
  return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
}
