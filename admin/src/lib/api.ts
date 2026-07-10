/** Cliente HTTP del backoffice y tipos espejo de los DTOs de `api/Dtos`. */

export const CHATBOT_URL = (process.env.NEXT_PUBLIC_CHATBOT_URL || 'http://localhost:1054').replace(/\/+$/, '');
export const LANDING_URL = (process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:1084').replace(/\/+$/, '');

// ── Bandeja ──
export type InboxStatus = 'waiting' | 'bot' | 'active' | 'closed';
export type InboxRole = 'visitor' | 'bot' | 'agent' | 'system';
export type InboxTab = 'waiting' | 'active' | 'all' | 'closed';
export type InboxChannel = 'web' | 'whatsapp' | 'facebook' | 'instagram';
export type ChannelLabel = 'Web' | 'WhatsApp' | 'Facebook' | 'Instagram';

export type InboxItem = {
  id: number; publicId: string; status: InboxStatus; mode: string; taken: boolean;
  channel: InboxChannel; visitorName: string | null; originPage: string | null;
  device: string | null; location: string | null;
  unreadForAgent: number; lastMessage: string | null; lastVisitorAt: string | null;
  creadoEn: string; hasLead: boolean;
};

export type InboxListResponse = {
  items: InboxItem[];
  counts: Record<InboxTab, number>;
  kpis: { hoy: number; esperan: number; activas: number; resueltasBotPct: number };
};

export type ThreadMessage = {
  id: number; role: InboxRole; content: string; creadoEn: string;
  confidence: number | null; agentId: string | null;
};

/** Todo campo null = "no se capturó". La ficha lo oculta en vez de inventarlo. */
export type InboxLead = {
  name: string | null; email: string | null; phone: string | null;
  company: string | null; companySize: string | null;
  intent: string | null; reason: string | null; consent: boolean;
  channel: string | null; source: string | null; device: string | null; location: string | null;
  placeType: string | null; colony: string | null;
  interestId: string | null; interestName: string | null;
  suggestion: string | null; leadStatus: string | null;
};

export type ThreadResponse = {
  id: number; publicId: string; status: InboxStatus; mode: string; taken: boolean;
  assignedAgentId: string | null; channel: InboxChannel;
  visitorName: string | null; visitorEmail: string | null; originPage: string | null;
  device: string | null; location: string | null; creadoEn: string;
  messages: ThreadMessage[]; lead: InboxLead | null;
};

// ── Leads ──
export type LeadItem = {
  id: number; conversationId: number | null;
  name: string | null; email: string | null; phone: string | null;
  company: string | null; companySize: string | null; message: string | null;
  intent: string | null; reason: string | null; source: string | null; consent: boolean;
  creadoEn: string; actualizadoEn: string | null;
  channel: string | null; status: string | null; originPage: string | null;
  placeType: string | null; colony: string | null;
  interestId: string | null; interestName: string | null;
  suggestion: string | null; leadStatus: string | null;
};

export type LeadKpis = { total: number; conContacto: number; calientes: number; calificando: number; hoy: number; semana: number };
export type LeadListResponse = { items: LeadItem[]; kpis: LeadKpis };

// ── Base de conocimiento ──
export type KbDoc = {
  id: number; slug: string; title: string; category: string | null; content: string;
  activo: boolean; chunkCount: number; creadoEn: string; actualizadoEn: string | null;
};
export type KbListResponse = { items: KbDoc[]; total: number; activos: number; chunks: number };

// ── Catálogo y técnicos ──
export type CatalogItemDto = { id: string; name: string; desc: string; price: number; kw: string[] };
export type TechnicianDto = { id: string; name: string; role: string; zone: string; photo: string; available: boolean };

// ── Cotizaciones ──
export type QuoteItemDto = { id: string; name: string; desc: string; qty: number; price: number; lineTotal: number; detected: boolean };
export type QuoteDto = {
  id: number; conversationId: number | null; folio: string; clientName: string | null;
  summary: string; monto: number; montoLabel: string; channel: string; status: string;
  items: QuoteItemDto[]; creadoEn: string;
};
export type QuoteListResponse = {
  items: QuoteDto[];
  kpis: { mes: number; aceptadas: number; seguimiento: number; montoAceptado: number; montoAceptadoLabel: string };
};

// ── Agenda ──
/** `day` viaja como `YYYY-MM-DD` (DateOnly). Se compara como texto, sin husos horarios. */
export type VisitDto = {
  id: number; conversationId: number | null; clientName: string | null;
  day: string; hour: string; zone: string | null;
  serviceId: string | null; serviceName: string | null;
  technicianId: string | null; technicianName: string | null;
  status: string; creadoEn: string;
};
export type VisitListResponse = {
  items: VisitDto[];
  kpis: { semana: number; hoy: number; porConfirmar: number; tecnicosActivos: number };
};

// ── Mantenimiento ──
export type EquipmentDto = {
  id: number; conversationId: number | null; clientName: string | null; name: string;
  installedOn: string; lastServiceOn: string | null; nextServiceOn: string;
  intervalMonths: number; channel: string; reminderStatus: string;
  dueInDays: number; creadoEn: string;
};
export type EquipmentListResponse = {
  items: EquipmentDto[];
  kpis: { total: number; vencenEsteMes: number; vencidos: number; recordatoriosActivos: number };
  remindersOn: boolean;
};

// ── Reportes ──
export type ReportsResponse = {
  conversaciones: number; leadsConTelefono: number; cotizaciones: number;
  ventasAtribuidas: number; ventasAtribuidasLabel: string;
  conversacionesPorDia: { label: string; value: number }[];
  leadsPorCanal: { name: string; value: number; color: string }[];
  embudo: { name: string; value: number; pct: number }[];
  hallazgos: { value: string; text: string }[];
};

// ── Configuración del bot ──
export type BotSettingsDto = {
  botName: string; greeting: string; tone: string;
  afterHours: boolean; askPhone: boolean; handoff: boolean; calc: boolean;
  priceRule: string; remindersOn: boolean;
};

/** `status` es null cuando la petición nunca llegó a la API (red caída, CORS, túnel abajo). */
export class ApiError extends Error {
  status: number | null;
  constructor(status: number | null, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function api<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${CHATBOT_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init.headers || {}) },
  }).catch((e) => {
    throw new ApiError(null, `No se pudo conectar con la API (${CHATBOT_URL}): ${e instanceof Error ? e.message : String(e)}`);
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new ApiError(res.status, (body.trim() || res.statusText || 'Error de la API').slice(0, 240));
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
