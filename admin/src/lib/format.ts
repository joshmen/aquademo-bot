import type { ChannelLabel, InboxChannel, InboxStatus } from './api';

export const STATUS: Record<InboxStatus, { lbl: string; c: string }> = {
  waiting: { lbl: 'Espera asesor', c: 'warn' },
  bot: { lbl: 'Con el bot', c: 'infb' },
  active: { lbl: 'En vivo', c: 'okb' },
  closed: { lbl: 'Cerrada', c: 'mutb' },
};

/** Estado derivado del lead (backend): caliente | calificando | frio. */
export const LEAD_STATUS: Record<string, { lbl: string; c: string }> = {
  caliente: { lbl: 'Caliente', c: 'warn' },
  calificando: { lbl: 'Calificando', c: 'infb' },
  frio: { lbl: 'Frío', c: 'mutb' },
};

/** Estado de una cotización. */
export const QUOTE_STATUS: Record<string, { lbl: string; c: string }> = {
  enviada: { lbl: 'Enviada', c: 'infb' },
  aceptada: { lbl: 'Aceptada', c: 'okb' },
};

/** Color de canal: chip de la lista, y color/letra del badge sobre el avatar. */
export const CHX: Record<ChannelLabel, { chip: string; b: string; t: string }> = {
  WhatsApp: { chip: 'cwa', b: 'bwa', t: 'W' },
  Facebook: { chip: 'cfb', b: 'bfb', t: 'F' },
  Instagram: { chip: 'cig', b: 'bgi', t: 'I' },
  Web: { chip: 'cwe', b: 'bwe', t: '/' },
};

export const CHANNEL_FILTERS: ChannelLabel[] = ['WhatsApp', 'Facebook', 'Instagram', 'Web'];

export function channelLabel(channel?: InboxChannel | string | null): ChannelLabel {
  return channel === 'instagram' ? 'Instagram'
    : channel === 'facebook' ? 'Facebook'
    : channel === 'whatsapp' ? 'WhatsApp'
    : 'Web';
}

export function chx(channel?: InboxChannel | string | null) {
  return CHX[channelLabel(channel)];
}

/** Los canales de mensajería no exponen dispositivo; solo el widget web trae User-Agent. */
export function isWebChannel(channel?: InboxChannel | string | null): boolean {
  return channelLabel(channel) === 'Web';
}

export function relative(value: string | null | undefined): string {
  if (!value) return '';
  const d = new Date(value);
  const min = Math.floor((Date.now() - d.getTime()) / 60000);
  if (!Number.isFinite(min) || min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `hace ${days} d` : d.toLocaleDateString('es-MX');
}

export function initials(name?: string | null, id?: number): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    const s = ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
    if (s) return s;
  }
  return `#${String(id ?? '').slice(-1) || '?'}`;
}

/** Nombre visible de una conversación cuando el visitante no dio el suyo. */
export function displayName(name: string | null | undefined, id: number): string {
  return name && name.trim() ? name : `Conversación #${id}`;
}

/** "casa" -> "Casa". Solo capitaliza; no traduce ni inventa. */
export function capitalize(s: string | null | undefined): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
}

/**
 * "Casa · Col. Centro" a partir de lo capturado. Devuelve null si no hay ninguno
 * de los dos: la ficha oculta la fila en vez de pintar un guion.
 */
export function placeLabel(placeType: string | null, colony: string | null): string | null {
  const parts = [capitalize(placeType), colony ? `Col. ${colony}` : ''].filter(Boolean);
  return parts.length ? parts.join(' · ') : null;
}

/** `2026-07-10` -> `10/07/2026`. Sin `new Date` para no correr el día por huso horario. */
export function isoToShort(iso: string | null | undefined): string {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

/** Etiqueta del vencimiento de mantenimiento, derivada de los días restantes. */
export function dueLabel(days: number): { lbl: string; c: string } {
  if (days < 0) return { lbl: `Vencido · ${Math.abs(days)} d`, c: 'warn' };
  if (days <= 7) return { lbl: 'Esta semana', c: 'warn' };
  if (days <= 30) return { lbl: `En ${days} días`, c: 'infb' };
  return { lbl: `En ${Math.round(days / 30)} meses`, c: 'okb' };
}
