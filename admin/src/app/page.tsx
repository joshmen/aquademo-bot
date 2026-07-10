'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';

type InboxStatus = 'waiting' | 'bot' | 'active' | 'closed';
type InboxRole = 'visitor' | 'bot' | 'agent' | 'system';
type InboxTab = 'waiting' | 'active' | 'all' | 'closed';
type InboxChannel = 'web' | 'whatsapp' | 'facebook' | 'instagram';
type ChannelLabel = 'Web' | 'WhatsApp' | 'Facebook' | 'Instagram';
type AdminPageKey = 'inbox' | 'leads' | 'cot' | 'ag' | 'rec' | 'rep' | 'kb' | 'ch' | 'cfg';

type InboxItem = { id: number; publicId: string; status: InboxStatus; channel: InboxChannel; visitorName: string | null; originPage: string | null; unreadForAgent: number; lastMessage: string | null; lastVisitorAt: string | null; creadoEn: string; hasLead: boolean; };
type InboxListResponse = { items: InboxItem[]; counts: Record<InboxTab, number>; kpis: { hoy: number; esperan: number; activas: number; resueltasBotPct: number }; };
type ThreadMessage = { id: number; role: InboxRole; content: string; creadoEn: string; confidence: number | null; agentId: string | null };
type ThreadResponse = { id: number; publicId: string; status: InboxStatus; channel: InboxChannel; taken: boolean; assignedAgentId: string | null; visitorName: string | null; visitorEmail: string | null; originPage: string | null; messages: ThreadMessage[]; lead: { name: string | null; email: string | null; phone: string | null; reason: string | null; consent: boolean } | null; };

const CHATBOT_URL = (process.env.NEXT_PUBLIC_CHATBOT_URL || 'http://localhost:1054').replace(/\/+$/, '');
const LANDING_URL = (process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:1084').replace(/\/+$/, '');

const TABS: { key: InboxTab; label: string }[] = [{ key: 'waiting', label: 'Esperan agente' }, { key: 'active', label: 'Activas' }, { key: 'all', label: 'Todas' }, { key: 'closed', label: 'Cerradas' }];

// La barra superior agrupa páginas; el grupo activo despliega su subnavegación.
const NAV: { key: string; label: string; pages: AdminPageKey[] }[] = [
  { key: 'inbox', label: 'Bandeja', pages: ['inbox'] },
  { key: 'ventas', label: 'Ventas', pages: ['leads', 'cot', 'ag', 'rec'] },
  { key: 'rep', label: 'Reportes', pages: ['rep'] },
  { key: 'bot', label: 'Bot', pages: ['kb', 'ch', 'cfg'] },
];
const SUBLBL: Record<string, string> = { leads: 'Leads', cot: 'Cotizaciones', ag: 'Agenda', rec: 'Mantenimiento', kb: 'Base de conocimiento', ch: 'Canales', cfg: 'Configuración' };

type LeadItem = { id: number; conversationId: number | null; name: string | null; email: string | null; phone: string | null; company: string | null; companySize: string | null; message: string | null; intent: string | null; reason: string | null; source: string | null; consent: boolean; creadoEn: string; actualizadoEn: string | null; channel: string | null; status: string | null; originPage: string | null; };
type LeadKpis = { total: number; conContacto: number; conConsentimiento: number; hoy: number; semana: number };
type LeadListResponse = { items: LeadItem[]; kpis: LeadKpis };
type KbDoc = { id: number; slug: string; title: string; category: string | null; content: string; activo: boolean; chunkCount: number; creadoEn: string; actualizadoEn: string | null };
type KbListResponse = { items: KbDoc[]; total: number; activos: number; chunks: number };

const STATUS: Record<InboxStatus, { lbl: string; c: string }> = {
  waiting: { lbl: 'Espera asesor', c: 'warn' },
  bot: { lbl: 'Con el bot', c: 'infb' },
  active: { lbl: 'En vivo', c: 'okb' },
  closed: { lbl: 'Cerrada', c: 'mutb' },
};

// Color de canal: chip de la lista, y color/letra del badge sobre el avatar.
const CHX: Record<ChannelLabel, { chip: string; b: string; t: string }> = {
  WhatsApp: { chip: 'cwa', b: 'bwa', t: 'W' },
  Facebook: { chip: 'cfb', b: 'bfb', t: 'F' },
  Instagram: { chip: 'cig', b: 'bgi', t: 'I' },
  Web: { chip: 'cwe', b: 'bwe', t: '/' },
};
const CHFS: ChannelLabel[] = ['WhatsApp', 'Facebook', 'Instagram', 'Web'];

const TONES = [{ k: 'cercano', lbl: 'Cercano' }, { k: 'neutral', lbl: 'Neutral' }, { k: 'formal', lbl: 'Formal' }];
type CfgSwKey = 'afterHours' | 'askPhone' | 'handoff' | 'calc';
const CFGSW: { k: CfgSwKey; n: string; d: string }[] = [
  { k: 'afterHours', n: 'Responder fuera de horario', d: 'El bot atiende de noche y fines de semana; el asesor retoma al día siguiente.' },
  { k: 'askPhone', n: 'Pedir teléfono antes de cotizar', d: 'No se genera cotización sin un número de contacto.' },
  { k: 'handoff', n: 'Ofrecer pasar con una persona', d: 'Muestra el botón de asesor humano en todo momento.' },
  { k: 'calc', n: 'Calculadora de garrafones', d: 'Convierte el consumo semanal en gasto mensual durante el chat.' },
];
const PRICERULES = [
  { k: 'never', n: 'Nunca dar cifras', d: 'El bot explica que el técnico confirma el precio instalado y captura los datos.' },
  { k: 'ranges', n: 'Dar rangos orientativos', d: 'El bot comparte rangos del catálogo y aclara que el precio final lo confirma el asesor.' },
];

const TECS = [
  { name: 'Luis Moreno', role: 'Instalaciones', zone: 'Zona Centro', on: true },
  { name: 'Ramón Sáter', role: 'Ósmosis y luz UV', zone: 'Zona Norte', on: false },
  { name: 'Diego Parra', role: 'Mantenimiento', zone: 'Foráneas', on: true },
  { name: 'Iván Cota', role: 'Instalaciones', zone: 'Zona Sur', on: true },
];

const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const WD_LONG = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// ── Datos de demostración ──
// Agenda, cotizaciones, mantenimiento, reportes y configuración no tienen endpoint
// en la API: son las vistas de demo del diseño. Cada pantalla lo dice en su copy.
type VisitSt = 'ok' | 'pend' | 'mant';
type Visit = { date: Date; h: string; name: string; what: string; zone: string; tec: string; st: VisitSt };
const VISIT_SEED: { off: number; h: string; name: string; what: string; zone: string; tec: string; st: VisitSt }[] = [
  { off: 0, h: '10:00', name: 'Jorge R.', what: 'Instalación Purikor 5 etapas', zone: 'Villa Bonita', tec: 'Luis Moreno', st: 'ok' },
  { off: 0, h: '17:00', name: 'María G.', what: 'Cambio de filtros Purikor', zone: 'Col. Centro', tec: 'Luis Moreno', st: 'pend' },
  { off: 1, h: '11:00', name: 'Roberto S.', what: 'Instalación 5 etapas · oficina', zone: 'Col. Norte', tec: 'Ramón Sáter', st: 'ok' },
  { off: 1, h: '16:00', name: 'Carmen V.', what: 'Grifo + instalación', zone: 'Col. Cortinas', tec: 'Luis Moreno', st: 'pend' },
  { off: 2, h: '09:30', name: 'Consultorio Dra. Peña', what: 'Mantenimiento · lámpara UV', zone: 'Col. Centro', tec: 'Ramón Sáter', st: 'mant' },
  { off: 3, h: '10:00', name: 'Karla P.', what: 'Visita de cobertura', zone: 'Esperanza', tec: 'Ramón Sáter', st: 'pend' },
];

type QuoteSt = 'env' | 'vis' | 'acc' | 'ven';
const QST: Record<QuoteSt, { c: string; lbl: string }> = {
  env: { c: 'infb', lbl: 'Enviada' },
  vis: { c: 'warn', lbl: 'Vista · sin respuesta' },
  acc: { c: 'okb', lbl: 'Aceptada' },
  ven: { c: 'mutb', lbl: 'Vencida' },
};
type Cot = { folio: string; name: string; eq: string; monto: string; ch: ChannelLabel; st: QuoteSt; time: string };
const COTS: Cot[] = [
  { folio: 'COT-0148', name: 'Jorge R.', eq: 'Purikor 5 etapas instalado', monto: '$7,980', ch: 'Facebook', st: 'vis', time: 'hace 1 h' },
  { folio: 'COT-0147', name: 'Roberto S.', eq: '5 etapas · oficina 8 personas', monto: '$8,450', ch: 'Web', st: 'acc', time: 'ayer' },
  { folio: 'COT-0146', name: 'María G.', eq: 'Cambio completo de filtros', monto: '$1,350', ch: 'WhatsApp', st: 'env', time: 'ayer' },
  { folio: 'COT-0145', name: 'Carmen V.', eq: 'Grifo potable + instalación', monto: '$1,890', ch: 'WhatsApp', st: 'env', time: 'ayer' },
  { folio: 'COT-0143', name: 'Despacho Nogales', eq: 'Ósmosis + plan de mantenimiento', monto: '$11,200', ch: 'Web', st: 'ven', time: 'hace 6 días' },
];

type Rec = { name: string; eq: string; inst: string; last: string; due: string; dueC: string; ch: ChannelLabel; rec: string; recC: string };
const RECS: Rec[] = [
  { name: 'Hotel Kino', eq: '2 equipos · ósmosis inversa', inst: 'sep 2024', last: 'dic 2025', due: 'Vencido · 20 días', dueC: 'warn', ch: 'Instagram', rec: 'Enviado · sin respuesta', recC: 'warn' },
  { name: 'María G.', eq: 'Purikor 5 etapas · casa', inst: 'jul 2025', last: 'jul 2025', due: 'Vencido · 12 meses', dueC: 'warn', ch: 'WhatsApp', rec: 'Respondió · cotizada', recC: 'okb' },
  { name: 'Consultorio Dra. Peña', eq: 'Ósmosis + lámpara UV', inst: 'feb 2024', last: 'jul 2025', due: 'Esta semana', dueC: 'warn', ch: 'WhatsApp', rec: 'Agendado', recC: 'okb' },
  { name: 'Fam. Gastélum', eq: 'Purikor 5 etapas · casa', inst: 'mar 2025', last: 'mar 2025', due: 'En 12 días', dueC: 'infb', ch: 'WhatsApp', rec: 'Recordatorio enviado', recC: 'infb' },
  { name: 'Contadores Yaqui', eq: 'Ósmosis inversa · oficina', inst: 'ene 2025', last: 'ene 2026', due: 'En 3 semanas', dueC: 'infb', ch: 'Facebook', rec: 'Programado', recC: 'mutb' },
  { name: 'Carmen V.', eq: 'Grifo + equipo existente', inst: 'jul 2026', last: 'nuevo', due: 'En 6 meses', dueC: 'okb', ch: 'WhatsApp', rec: 'Sin recordatorio aún', recC: 'mutb' },
];

const REPDAYS = [8, 11, 7, 13, 10, 4, 6, 12, 15, 11, 17, 14, 9, 19];
const REPCH = [
  { n: 'WhatsApp', v: 36, col: '#1FAF64' },
  { n: 'Facebook', v: 23, col: '#1877F2' },
  { n: 'Instagram', v: 17, col: '#C13584' },
  { n: 'Web', v: 13, col: '#5C6B72' },
];
const REPFUN = [
  { n: 'Conversaciones', v: 214, p: '100%' },
  { n: 'Calificadas por el bot', v: 132, p: '62%' },
  { n: 'Leads con teléfono', v: 89, p: '42%' },
  { n: 'Cotizaciones enviadas', v: 31, p: '14%' },
  { n: 'Ventas cerradas', v: 11, p: '5%' },
];

function Drop({ size = 20, fill = 'var(--acc)' }: { size?: number; fill?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24"><path d="M12 2C12 2 5 10.2 5 15a7 7 0 0 0 14 0C19 10.2 12 2 12 2Z" style={{ fill }}></path></svg>;
}
function IcoUser() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ color: 'var(--acc)', flex: 'none' }}><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5" /></svg>; }
function IcoCal() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ color: 'var(--acc)', flex: 'none' }}><rect x="3" y="4.5" width="18" height="16" rx="2" /><path d="M3 9.5h18M8 2.5v4M16 2.5v4" /></svg>; }
function IcoSearch() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M21 21l-4-4" /></svg>; }

function relative(value: string | null) { if (!value) return ''; const d = new Date(value); const min = Math.floor((Date.now() - d.getTime()) / 60000); if (!Number.isFinite(min) || min < 0) return 'ahora'; if (min < 1) return 'ahora'; if (min < 60) return `hace ${min} min`; const hours = Math.floor(min / 60); return hours < 24 ? `hace ${hours} h` : d.toLocaleDateString('es-MX'); }
function channelLabel(channel?: InboxChannel | string | null): ChannelLabel { return channel === 'instagram' ? 'Instagram' : channel === 'facebook' ? 'Facebook' : channel === 'whatsapp' ? 'WhatsApp' : 'Web'; }
function chx(channel?: InboxChannel | string | null) { return CHX[channelLabel(channel)]; }
function initials(name?: string | null, id?: number) { if (name && name.trim()) { const p = name.trim().split(/\s+/); const s = ((p[0]?.[0] ?? '') + (p[1]?.[0] ?? '')).toUpperCase(); if (s) return s; } return `#${String(id ?? '').slice(-1) || '?'}`; }
function tecInitials(name: string) { const p = name.trim().split(/\s+/); return ((p[0]?.[0] ?? '') + (p[1]?.[0] ?? '')).toUpperCase(); }
function sameDay(a: Date, b: Date) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
function startOfDay(d: Date) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
// 42 celdas: relleno del mes anterior, el mes en curso, y relleno del siguiente.
function monthGrid(year: number, month: number) {
  const start = new Date(year, month, 1).getDay();
  const dim = new Date(year, month + 1, 0).getDate();
  const cells: { date: Date; out: boolean }[] = [];
  for (let i = 0; i < start; i++) cells.push({ date: new Date(year, month, i - start + 1), out: true });
  for (let d = 1; d <= dim; d++) cells.push({ date: new Date(year, month, d), out: false });
  let n = 1;
  while (cells.length < 42) cells.push({ date: new Date(year, month + 1, n++), out: true });
  return cells;
}

async function api<T>(path: string, token: string, init: RequestInit = {}): Promise<T> { const res = await fetch(`${CHATBOT_URL}${path}`, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init.headers || {}) } }); if (!res.ok) throw new Error(`${res.status} ${await res.text()}`); if (res.status === 204) return undefined as T; return res.json() as Promise<T>; }

type Sched = { convoId: number | null; name: string; date: Date; calMonth: Date; hora: string; what: string; zone: string; tec: string; cliOpen: boolean; calOpen: boolean; tecOpen: boolean; cliQuery: string; tecQuery: string };
type Quote = { name: string; eq: string; monto: string; ch: ChannelLabel; st: QuoteSt };
type Equipo = { name: string; eq: string; inst: string; meses: number; ch: ChannelLabel };

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [page, setPage] = useState<AdminPageKey>('inbox');
  const [tab, setTab] = useState<InboxTab>('all');
  const [chf, setChf] = useState<'all' | ChannelLabel>('all');
  const [list, setList] = useState<InboxListResponse | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [thread, setThread] = useState<ThreadResponse | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [kbSel, setKbSel] = useState(0);
  const [chOn, setChOn] = useState({ whatsapp: true, facebook: true, instagram: true, web: true });
  const [leads, setLeads] = useState<LeadListResponse | null>(null);
  const [kb, setKb] = useState<KbListResponse | null>(null);

  // Estado de las vistas de demostración.
  const today = useMemo(() => startOfDay(new Date()), []);
  const [visits, setVisits] = useState<Visit[]>(() => { const t = startOfDay(new Date()); return VISIT_SEED.map((v) => ({ ...v, date: addDays(t, v.off) })); });
  const [cots, setCots] = useState<Cot[]>(COTS);
  const [recs, setRecs] = useState<Rec[]>(RECS);
  const [recOn, setRecOn] = useState(true);
  const [cal, setCal] = useState(() => { const t = new Date(); return { y: t.getFullYear(), m: t.getMonth() }; });
  const [calView, setCalView] = useState<'month' | 'week'>('month');
  const [cfg, setCfg] = useState({ botName: 'AquaDemo', greet: 'Hola, soy el asistente. ¿Buscas purificador, filtros o instalación?', tone: 'cercano', priceRule: 'never' });
  const [cfgSw, setCfgSw] = useState<Record<CfgSwKey, boolean>>({ afterHours: true, askPhone: true, handoff: true, calc: true });
  const [sched, setSched] = useState<Sched | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [equipo, setEquipo] = useState<Equipo | null>(null);

  const tokenRef = useRef<string | null>(null); tokenRef.current = token;
  const selectedRef = useRef<number | null>(null); selectedRef.current = selectedId;
  const tbodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { const saved = window.localStorage.getItem('chatbot-admin-token'); if (saved) setToken(saved); }, []);
  const loadList = useCallback(async () => { if (!tokenRef.current) return; setList(await api<InboxListResponse>(`/agent/conversations?tab=${tab}`, tokenRef.current)); }, [tab]);
  const loadThread = useCallback(async (id: number) => { if (!tokenRef.current) return; setThread(await api<ThreadResponse>(`/agent/conversations/${id}`, tokenRef.current)); }, []);
  const loadLeads = useCallback(async () => { if (!tokenRef.current) return; setLeads(await api<LeadListResponse>('/agent/leads', tokenRef.current)); }, []);
  const loadKb = useCallback(async () => { if (!tokenRef.current) return; setKb(await api<KbListResponse>('/agent/kb-documents', tokenRef.current)); }, []);
  useEffect(() => { void loadList(); }, [loadList, token]);
  useEffect(() => { if (page === 'leads') void loadLeads(); if (page === 'kb') void loadKb(); }, [page, loadLeads, loadKb, token]);
  useEffect(() => { setKbSel(0); }, [kb]);
  useEffect(() => { if (selectedId) void loadThread(selectedId); else setThread(null); }, [selectedId, loadThread]);
  // Autoselecciona la primera conversación cuando no hay ninguna seleccionada.
  useEffect(() => { if (!selectedId && list && list.items.length > 0) setSelectedId(list.items[0].id); }, [list, selectedId]);
  useEffect(() => { const el = tbodyRef.current; if (el) el.scrollTop = el.scrollHeight; }, [thread]);

  useEffect(() => {
    if (!token) return;
    const conn = new signalR.HubConnectionBuilder().withUrl(`${CHATBOT_URL}/hubs/inbox`, { accessTokenFactory: () => tokenRef.current || '' }).withAutomaticReconnect().build();
    const refresh = (payload?: { conversationId?: number }) => { void loadList(); const openId = selectedRef.current; if (openId && (!payload?.conversationId || payload.conversationId === openId)) void loadThread(openId); };
    conn.on('InboxWaiting', refresh); conn.on('InboxActivity', refresh); conn.on('VisitorMessage', refresh); conn.on('InboxTaken', refresh); conn.on('InboxClosed', refresh);
    conn.start().catch(() => {});
    const poll = window.setInterval(refresh, 15000);
    return () => { window.clearInterval(poll); conn.stop().catch(() => {}); };
  }, [token, loadList, loadThread]);

  const selectedItem = useMemo(() => list?.items.find((x) => x.id === selectedId) || null, [list, selectedId]);

  async function login(e: React.FormEvent) { e.preventDefault(); setLoginError(null); const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }); if (!res.ok) { setLoginError('Credenciales inválidas'); return; } const data = await res.json(); window.localStorage.setItem('chatbot-admin-token', data.token); setToken(data.token); }
  async function take() { if (!token || !selectedId) return; setBusy(true); try { setThread(await api<ThreadResponse>(`/agent/conversations/${selectedId}/take`, token, { method: 'POST' })); await loadList(); } finally { setBusy(false); } }
  async function send() { if (!token || !selectedId || !message.trim()) return; setBusy(true); try { await api<void>(`/agent/conversations/${selectedId}/messages`, token, { method: 'POST', body: JSON.stringify({ message }) }); setMessage(''); await loadThread(selectedId); await loadList(); } finally { setBusy(false); } }
  async function close() { if (!token || !selectedId) return; setBusy(true); try { await api<void>(`/agent/conversations/${selectedId}/close`, token, { method: 'POST' }); await loadThread(selectedId); await loadList(); } finally { setBusy(false); } }

  if (!token) return (
    <main className="login">
      <form className="card" onSubmit={login}>
        <div className="brand"><div className="logo">CA</div><div className="brandText"><strong>AquaDemo</strong><span>Backoffice</span></div></div>
        <h1>Inicia sesión</h1>
        <p className="loginHint">Acceso temporal para revisar leads, conversaciones, conocimiento y canales.</p>
        {loginError && <p className="error">{loginError}</p>}
        <label className="field">Email<input value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
        <button className="btn" type="submit">Entrar</button>
        <p className="loginHint">Demo operativa: conversa desde el panel y verifica el mensaje en el widget del visitante.</p>
      </form>
    </main>
  );

  const counts = list?.counts;
  const allItems = list?.items ?? [];
  const items = chf === 'all' ? allItems : allItems.filter((c) => channelLabel(c.channel) === chf);

  // Estado del hilo seleccionado.
  const closed = thread?.status === 'closed';
  const isHuman = !!thread?.taken && !closed;
  const canTake = !!thread && !closed && !thread.taken;
  const canClose = !!thread && !closed;

  const group = NAV.find((g) => g.pages.includes(page)) ?? NAV[0];
  const kbDocs = kb?.items ?? [];
  const doc = kbDocs[kbSel] ?? kbDocs[0] ?? null;

  function openSched(date: Date) {
    const name = thread?.visitorName || selectedItem?.visitorName || (selectedId ? `Conversación #${selectedId}` : 'Nuevo lead');
    setSched({ convoId: selectedId, name, date, calMonth: new Date(date.getFullYear(), date.getMonth(), 1), hora: '10:00', what: thread?.lead?.reason || 'Instalación', zone: thread?.originPage || '', tec: TECS[0].name, cliOpen: false, calOpen: false, tecOpen: false, cliQuery: '', tecQuery: '' });
  }
  function patchSched(p: Partial<Sched>) { setSched((s) => (s ? { ...s, ...p } : s)); }
  function saveSched() {
    if (!sched) return;
    setVisits((v) => [...v, { date: sched.date, h: sched.hora || '10:00', name: sched.name, what: sched.what, zone: sched.zone, tec: sched.tec, st: 'pend' }]);
    setCal({ y: sched.date.getFullYear(), m: sched.date.getMonth() });
    setSched(null);
    setPage('ag');
  }
  function saveQuote() {
    if (!quote) return;
    let m = quote.monto.trim(); if (m && m[0] !== '$') m = '$' + m; if (!m) m = 'a definir';
    const folio = `COT-0${149 + (cots.length - COTS.length)}`;
    setCots((c) => [{ folio, name: quote.name, eq: quote.eq, monto: m, ch: quote.ch, st: quote.st, time: 'ahora' }, ...c]);
    setQuote(null);
    setPage('cot');
  }
  function saveEquipo() {
    if (!equipo) return;
    setRecs((r) => [{ name: equipo.name, eq: equipo.eq, inst: equipo.inst || '—', last: 'nuevo', due: `En ${equipo.meses} meses`, dueC: 'okb', ch: equipo.ch, rec: 'Programado', recC: 'mutb' }, ...r]);
    setEquipo(null);
    setPage('rec');
  }
  function leadName() { return thread?.visitorName || selectedItem?.visitorName || (selectedId ? `Conversación #${selectedId}` : 'Nuevo lead'); }

  const visitsToday = visits.filter((v) => sameDay(v.date, today));
  const calCells = (() => {
    const cells = monthGrid(cal.y, cal.m);
    if (calView !== 'week') return cells;
    let idx = cells.findIndex((c) => !c.out && sameDay(c.date, today));
    if (idx < 0) idx = cells.findIndex((c) => !c.out);
    const row = Math.floor(Math.max(idx, 0) / 7);
    return cells.slice(row * 7, row * 7 + 7);
  })();

  return (
    <div className="app">
      <div className="top">
        <div className="tin">
          <span className="logo"><Drop size={20} /><span>AquaDemo</span><span className="bo">Backoffice</span></span>
          <div className="tnav">
            {NAV.map((n) => (
              <span key={n.key} className={n.pages.includes(page) ? 'tlink tact' : 'tlink'} onClick={() => setPage(n.pages[0])}>{n.label}</span>
            ))}
          </div>
          <a className="uchip" href={LANDING_URL} style={{ color: 'rgba(255,255,255,.7)' }}>← Landing</a>
          <span className="uchip"><span className="gdot"></span>Bot activo</span>
          <span className="uav">AQ</span>
        </div>
      </div>

      {group.pages.length > 1 && (
        <div className="subnav">
          {group.pages.map((p) => (
            <span key={p} className={page === p ? 'snl snlon' : 'snl'} onClick={() => setPage(p)}>{SUBLBL[p]}</span>
          ))}
        </div>
      )}

      {page === 'inbox' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">Plataforma · Bandeja del bot</div>
              <h1 className="ttl">Conversaciones</h1>
              <p className="sub">Todo lo que entra por la landing, Facebook e Instagram, calificado por el bot.</p>
            </div>
            <button className="ghost" onClick={() => void loadList()}>↻ Actualizar</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">{counts?.waiting ?? list?.kpis?.esperan ?? '—'}</div><div className="kl">Esperan agente</div></div>
            <div className="kpi"><div className="kv">{counts?.active ?? list?.kpis?.activas ?? '—'}</div><div className="kl">Activas</div></div>
            <div className="kpi"><div className="kv">{list?.kpis?.resueltasBotPct ?? '—'}%</div><div className="kl">Resueltas por el bot</div></div>
            <div className="kpi"><div className="kv">{list?.kpis?.hoy ?? '—'}</div><div className="kl">Conversaciones hoy</div></div>
          </div>
          <div className="tabs">
            {TABS.map((t) => (
              <button key={t.key} className={t.key === tab ? 'tab ton' : 'tab'} onClick={() => setTab(t.key)}>{t.label}<span className="tct">{counts?.[t.key] ?? 0}</span></button>
            ))}
            <span className="tsep"></span>
            <button className={chf === 'all' ? 'tab ton' : 'tab'} onClick={() => setChf('all')}>Todos<span className="tct">{allItems.length}</span></button>
            {CHFS.map((f) => (
              <button key={f} className={chf === f ? 'tab ton' : 'tab'} onClick={() => setChf(f)}>{f}<span className="tct">{allItems.filter((c) => channelLabel(c.channel) === f).length}</span></button>
            ))}
          </div>
          <div className="main">
            <div className="pane">
              <div className="phead">Conversaciones</div>
              <div className="list">
                {items.map((c) => {
                  const st = STATUS[c.status]; const human = c.status === 'active'; const cx = chx(c.channel);
                  return (
                    <div key={c.id} className={c.id === selectedId ? 'crow sel' : 'crow'} onClick={() => setSelectedId(c.id)}>
                      <span className="avr">
                        <span className={human ? 'av hum' : 'av'}>{initials(c.visitorName, c.id)}</span>
                        <span className={`avb ${cx.b}`}>{cx.t}</span>
                      </span>
                      <div className="cbody">
                        <div className="cname"><span>{c.visitorName || `Conversación #${c.id}`}</span>{c.unreadForAgent > 0 && <span className="unrd">{c.unreadForAgent}</span>}</div>
                        <div className="clast">{c.lastMessage || 'Sin mensajes'}</div>
                        <div className="cmeta"><span className={`bdg ${st.c}`}>{st.lbl}</span><span className={`chn ${cx.chip}`}>{channelLabel(c.channel)}</span><span className="ctime">{relative(c.lastVisitorAt || c.creadoEn)}</span></div>
                      </div>
                    </div>
                  );
                })}
                {items.length === 0 && <div className="cnote" style={{ borderTop: 0 }}>Sin conversaciones en esta vista.</div>}
              </div>
            </div>

            <div className="pane">
              {thread ? (
                <>
                  <div className="thead">
                    <span className="avr">
                      <span className={isHuman ? 'av hum' : 'av'}>{initials(thread.visitorName, thread.id)}</span>
                      <span className={`avb ${chx(thread.channel).b}`}>{chx(thread.channel).t}</span>
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="cname">{thread.visitorName || `Conversación #${thread.id}`}</div>
                      <div className="fx ac gap6" style={{ marginTop: 4 }}>
                        <span className={`bdg ${STATUS[thread.status].c}`}>{STATUS[thread.status].lbl}</span>
                        <span className={`chn ${chx(thread.channel).chip}`}>{channelLabel(thread.channel)}</span>
                        {isHuman && <span className="chn" style={{ borderStyle: 'dashed' }}>bot en silencio</span>}
                      </div>
                    </div>
                    <div className="fx ac gap8" style={{ marginLeft: 'auto' }}>
                      {!closed && <button className="bsched" onClick={() => openSched(today)}>＋ Agendar visita</button>}
                      {canTake && <button className="btake" disabled={busy} onClick={take}>✋ Tomar</button>}
                      {canClose && <button className="bclose" disabled={busy} onClick={close}>Cerrar</button>}
                    </div>
                  </div>
                  <div className="tbody" ref={tbodyRef}>
                    {thread.messages.map((m) => {
                      const cls = m.role === 'visitor' ? 'msg mv' : m.role === 'bot' ? 'msg mb' : m.role === 'agent' ? 'msg ma' : 'msys';
                      const showLabel = m.role === 'bot' || m.role === 'agent';
                      return (
                        <div key={m.id} className={cls}>
                          {showLabel && <span className="mlabel">{m.role === 'bot' ? 'Bot' : 'Asesor · AquaDemo'}</span>}
                          {m.content}
                          {m.role !== 'system' && <span className="mtime">{relative(m.creadoEn)}</span>}
                        </div>
                      );
                    })}
                  </div>
                  {closed ? (
                    <div className="cnote">Esta conversación está cerrada</div>
                  ) : (
                    <div className="comp">
                      <input className="cin" value={message} disabled={!isHuman} placeholder={isHuman ? 'Escribe tu respuesta…' : 'Toma la conversación para responder en vivo…'} onChange={(e) => setMessage(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void send(); } }} />
                      <button className="csend" disabled={!isHuman || busy || !message.trim()} onClick={send}>Enviar</button>
                    </div>
                  )}
                </>
              ) : (
                <div className="cnote" style={{ margin: 'auto', border: 0 }}>Selecciona una conversación para ver el hilo.</div>
              )}
            </div>

            <div className="pane">
              <div className="phead">Contexto del lead</div>
              <div className="ctx">
                <div className="xrow"><span className="xl">Origen</span><span className="xv">{thread?.originPage || selectedItem?.originPage || '—'}</span></div>
                <div className="xrow"><span className="xl">Canal</span><span className="xv">{channelLabel(thread?.channel || selectedItem?.channel)}</span></div>
                <div className="xrow"><span className="xl">Público</span><span className="xv">{thread?.publicId?.slice(0, 8) || '—'}</span></div>
                <div className="xrow"><span className="xl">Estado</span><span className="xv">{thread ? STATUS[thread.status].lbl : '—'}</span></div>
                <div className="lhd"><span className="ldot"></span>Lead{thread?.lead && <span className={`bdg ${thread.lead.consent ? 'okb' : 'mutb'}`} style={{ marginLeft: 'auto' }}>{thread.lead.consent ? 'Con consentimiento' : 'Sin consentimiento'}</span>}</div>
                {thread?.lead ? (
                  <>
                    <div className="xrow"><span className="xl">Nombre</span><span className="xv">{thread.lead.name || '—'}</span></div>
                    <div className="xrow"><span className="xl">Email</span><span className="xv">{thread.lead.email || '—'}</span></div>
                    <div className="xrow"><span className="xl">Teléfono</span><span className="xv">{thread.lead.phone || '—'}</span></div>
                    <div className="xrow"><span className="xl">Motivo</span><span className="xv">{thread.lead.reason || '—'}</span></div>
                  </>
                ) : (
                  <p className="note">El bot sigue calificando. Aún no captura datos de contacto.</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {page === 'leads' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">Plataforma · Leads</div>
              <h1 className="ttl">Leads</h1>
              <p className="sub">Prospectos capturados por el bot en la conversación. Clic en un lead abre su conversación.</p>
            </div>
            <button className="ghost" onClick={() => void loadLeads()}>↻ Actualizar</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">{leads?.kpis.total ?? '—'}</div><div className="kl">Total</div></div>
            <div className="kpi"><div className="kv">{leads?.kpis.semana ?? '—'}</div><div className="kl">Esta semana</div></div>
            <div className="kpi"><div className="kv">{leads?.kpis.conContacto ?? '—'}</div><div className="kl">Con contacto</div></div>
            <div className="kpi"><div className="kv">{leads?.kpis.conConsentimiento ?? '—'}</div><div className="kl">Con consentimiento</div></div>
          </div>
          <div style={{ flex: 1, display: 'flex', padding: '14px 22px 18px', minHeight: 0 }}>
            <div className="pane" style={{ flex: 1 }}>
              <div className="lgrid lhd2"><span>Lead</span><span>Empresa</span><span>Interés</span><span>Mensaje</span><span>Canal</span><span>Estado</span><span>Recibido</span></div>
              <div className="list">
                {(leads?.items ?? []).map((l) => {
                  const contact = l.phone || l.email;
                  const hasContact = !!contact;
                  return (
                    <div key={l.id} className={l.conversationId ? 'lgrid lrowc' : 'lgrid'} onClick={() => { if (l.conversationId) { setSelectedId(l.conversationId); setPage('inbox'); } }}>
                      <div><div className="lname">{l.name || (l.conversationId ? `Conversación #${l.conversationId}` : `Lead #${l.id}`)}</div><div className="ltel">{contact || 'sin contacto aún'}</div></div>
                      <span className="lcell">{l.company || l.companySize || '—'}</span>
                      <span className="lcell">{l.intent || l.reason || '—'}</span>
                      <span className="lcell">{l.message || '—'}</span>
                      <span className={`chn ${chx(l.channel).chip}`} style={{ justifySelf: 'start' }}>{channelLabel(l.channel)}</span>
                      <span className={`bdg ${hasContact ? 'okb' : 'mutb'}`} style={{ justifySelf: 'start' }}>{hasContact ? 'Con contacto' : 'Calificando'}</span>
                      <span className="ltel">{relative(l.creadoEn)}</span>
                    </div>
                  );
                })}
                {leads && leads.items.length === 0 && <div className="cnote" style={{ borderTop: 0 }}>Aún no hay leads capturados.</div>}
              </div>
            </div>
          </div>
        </>
      )}

      {page === 'cot' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">Plataforma · Cotizaciones</div>
              <h1 className="ttl">Cotizaciones enviadas</h1>
              <p className="sub">Lo que el asesor cotizó a leads del bot, con su estado. Datos de demostración.</p>
            </div>
            <button className="primb" onClick={() => setQuote({ name: leadName(), eq: thread?.lead?.reason || 'Purificador', monto: '', ch: channelLabel(thread?.channel), st: 'env' })}>＋ Nueva cotización</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">9</div><div className="kl">Enviadas este mes</div></div>
            <div className="kpi"><div className="kv">4</div><div className="kl">Aceptadas</div></div>
            <div className="kpi"><div className="kv">3</div><div className="kl">Por dar seguimiento</div></div>
            <div className="kpi"><div className="kv">$31,400</div><div className="kl">Monto aceptado</div></div>
          </div>
          <div style={{ flex: 1, display: 'flex', padding: '14px 22px 18px', minHeight: 0 }}>
            <div className="pane" style={{ flex: 1 }}>
              <div className="qgrid lhd2"><span>Cotización</span><span>Equipo / servicio</span><span>Monto</span><span>Canal</span><span>Estado</span><span>Enviada</span></div>
              <div className="list">
                {cots.map((q) => (
                  <div key={q.folio} className="qgrid">
                    <div><div className="lname">{q.name}</div><div className="qmono">{q.folio}</div></div>
                    <span className="lcell">{q.eq}</span>
                    <span className="qmt">{q.monto}</span>
                    <span className={`chn ${CHX[q.ch].chip}`} style={{ justifySelf: 'start' }}>{q.ch}</span>
                    <span className={`bdg ${QST[q.st].c}`} style={{ justifySelf: 'start' }}>{QST[q.st].lbl}</span>
                    <span className="ltel">{q.time}</span>
                  </div>
                ))}
              </div>
              <div className="cnote">Montos de demostración · en producción salen de tu lista de precios</div>
            </div>
          </div>
        </>
      )}

      {page === 'ag' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">Plataforma · Agenda</div>
              <h1 className="ttl">Calendario de visitas</h1>
              <p className="sub">Programa las visitas que salen de los leads del bot. Clic en un día para agendar. Datos de demostración.</p>
            </div>
            <button className="primb" onClick={() => openSched(today)}>＋ Programar visita</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">{visits.length}</div><div className="kl">Visitas esta semana</div></div>
            <div className="kpi"><div className="kv">{visitsToday.length}</div><div className="kl">Hoy</div></div>
            <div className="kpi"><div className="kv">{visits.filter((v) => v.st === 'pend').length}</div><div className="kl">Por confirmar</div></div>
            <div className="kpi"><div className="kv">{TECS.filter((t) => t.on).length}</div><div className="kl">Técnicos activos</div></div>
          </div>
          <div className="calbar">
            <span className="navb" onClick={() => setCal((c) => (c.m === 0 ? { y: c.y - 1, m: 11 } : { y: c.y, m: c.m - 1 }))}>‹</span>
            <span className="calmo">{MES[cal.m]} {cal.y}</span>
            <span className="navb" onClick={() => setCal((c) => (c.m === 11 ? { y: c.y + 1, m: 0 } : { y: c.y, m: c.m + 1 }))}>›</span>
            <span className="today-b" onClick={() => setCal({ y: today.getFullYear(), m: today.getMonth() })}>Hoy</span>
            <span className="f1"></span>
            <div className="vtoggle">
              <span className={calView === 'month' ? 'vtb on' : 'vtb'} onClick={() => setCalView('month')}>Mes</span>
              <span className={calView === 'week' ? 'vtb on' : 'vtb'} onClick={() => setCalView('week')}>Semana</span>
            </div>
          </div>
          <div style={{ flex: 1, display: 'flex', padding: '0 22px 18px', minHeight: 0 }}>
            <div className={calView === 'week' ? 'bcal week' : 'bcal'}>
              <div className="bcwd"><span>Dom</span><span>Lun</span><span>Mar</span><span>Mié</span><span>Jue</span><span>Vie</span><span>Sáb</span></div>
              <div className="bcgrid">
                {calCells.map((cell, i) => {
                  const dv = cell.out ? [] : visits.filter((v) => sameDay(v.date, cell.date)).sort((a, b) => a.h.localeCompare(b.h));
                  const isToday = !cell.out && sameDay(cell.date, today);
                  return (
                    <div key={i} className={`bcell${cell.out ? ' bcout' : ''}${isToday ? ' bctoday' : ''}`} onClick={cell.out ? undefined : () => openSched(cell.date)}>
                      <span className="bcn">{cell.date.getDate()}</span>
                      {dv.slice(0, 3).map((v, j) => (
                        <div key={j} className={`vchip vc-${v.st}`} onClick={(e) => e.stopPropagation()} title={`${v.what} · ${v.zone} · ${v.tec}`}><b>{v.h}</b> {v.name}</div>
                      ))}
                      {dv.length > 3 && <span className="vmore">+{dv.length - 3} más</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}

      {page === 'rec' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">Plataforma · Mantenimiento</div>
              <h1 className="ttl">Recordatorios de mantenimiento</h1>
              <p className="sub">Equipos instalados con su próximo cambio de filtros. Datos de demostración.</p>
            </div>
            <button className="primb" onClick={() => setEquipo({ name: leadName(), eq: 'Purificador 5 etapas', inst: '—', meses: 12, ch: channelLabel(thread?.channel) })}>＋ Registrar equipo</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">18</div><div className="kl">Equipos con seguimiento</div></div>
            <div className="kpi"><div className="kv">5</div><div className="kl">Vencen este mes</div></div>
            <div className="kpi"><div className="kv">3</div><div className="kl">Recordatorios activos</div></div>
            <div className="kpi"><div className="kv">2</div><div className="kl">Reactivados este mes</div></div>
          </div>
          <div style={{ padding: '14px 22px 0' }}>
            <div className="chcard">
              <div className="chtop">
                <span className="chic">↻</span>
                <div style={{ flex: 1, minWidth: 0 }}><div className="chname">Recordatorio automático</div><div className="chdesc">El bot escribe al cliente 15 días antes del cambio, por su mismo canal, y ofrece agendar el servicio.</div></div>
                <span className={`bdg ${recOn ? 'okb' : 'mutb'}`}>{recOn ? 'Activo' : 'Pausado'}</span>
                <span className={recOn ? 'sw on' : 'sw'} onClick={() => setRecOn((v) => !v)}><span className="swk"></span></span>
              </div>
            </div>
          </div>
          <div style={{ flex: 1, display: 'flex', padding: '14px 22px 18px', minHeight: 0 }}>
            <div className="pane" style={{ flex: 1 }}>
              <div className="rgrid2 lhd2"><span>Cliente / equipo</span><span>Instalado</span><span>Último servicio</span><span>Próximo cambio</span><span>Canal</span><span>Recordatorio</span></div>
              <div className="list">
                {recs.map((r, i) => (
                  <div key={i} className="rgrid2">
                    <div><div className="lname">{r.name}</div><div className="ltel">{r.eq}</div></div>
                    <span className="ltel">{r.inst}</span>
                    <span className="ltel">{r.last}</span>
                    <span className={`bdg ${r.dueC}`} style={{ justifySelf: 'start' }}>{r.due}</span>
                    <span className={`chn ${CHX[r.ch].chip}`} style={{ justifySelf: 'start' }}>{r.ch}</span>
                    <span className={`bdg ${r.recC}`} style={{ justifySelf: 'start' }}>{r.rec}</span>
                  </div>
                ))}
              </div>
              <div className="cnote">El recordatorio reactiva clientes existentes — servicio recurrente sin buscar leads nuevos</div>
            </div>
          </div>
        </>
      )}

      {page === 'rep' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">Plataforma · Reportes</div>
              <h1 className="ttl">Métricas del bot</h1>
              <p className="sub">Últimos 30 días · datos de demostración. Lo que el dueño revisa en 2 minutos cada lunes.</p>
            </div>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">214</div><div className="kl">Conversaciones</div></div>
            <div className="kpi"><div className="kv">89</div><div className="kl">Leads con teléfono</div></div>
            <div className="kpi"><div className="kv">31</div><div className="kl">Cotizaciones</div></div>
            <div className="kpi"><div className="kv">$86,400</div><div className="kl">Ventas atribuidas</div></div>
          </div>
          <div className="repmain">
            <div className="chcard">
              <div className="rept">Conversaciones por día</div>
              <div className="repd">Últimas 2 semanas · todos los canales</div>
              <div className="bars">{REPDAYS.map((v, i) => <div key={i} className="bar" style={{ height: `${Math.round((v / 19) * 100)}%` }} title={`${v} conversaciones`}></div>)}</div>
              <div className="bxl"><span>hace 2 sem</span><span>hace 1 sem</span><span>hoy</span></div>
            </div>
            <div className="chcard">
              <div className="rept">Leads por canal</div>
              <div className="repd">89 leads capturados este mes</div>
              <div style={{ marginTop: 8 }}>
                {REPCH.map((c) => (
                  <div key={c.n} className="hrow">
                    <span className="hl">{c.n}</span>
                    <div className="htrack"><div className="hfill" style={{ width: `${Math.round((c.v / 36) * 100)}%`, background: c.col }}></div></div>
                    <span className="hv">{c.v}</span>
                  </div>
                ))}
              </div>
              <p className="repd" style={{ marginTop: 14 }}>WhatsApp genera 4 de cada 10 leads — el canal que hoy se atiende a mano.</p>
            </div>
            <div className="chcard">
              <div className="rept">Del mensaje a la venta</div>
              <div className="repd">Embudo del mes</div>
              {REPFUN.map((f, i) => (
                <div key={f.n} className="frow">
                  <div className="ftop"><span>{f.n}</span><span className="fpct">{f.v} · {f.p}</span></div>
                  <div className="ftrack"><div className="ffill" style={{ width: `${Math.round((f.v / 214) * 100)}%`, background: `color-mix(in oklab, var(--acc) ${100 - i * 16}%, #07222E)` }}></div></div>
                </div>
              ))}
            </div>
            <div className="chcard">
              <div className="rept">Hallazgos del mes</div>
              <div className="repd">Los números que justifican el bot</div>
              <div style={{ marginTop: 4 }}>
                <div className="insrow"><span className="insn">41%</span><span className="insd">de los mensajes llegan fuera de horario. Antes se contestaban al día siguiente; hoy el bot responde al momento.</span></div>
                <div className="insrow"><span className="insn">&lt; 5 s</span><span className="insd">primera respuesta en cualquier canal, contra 3.2 h de promedio atendiendo a mano.</span></div>
                <div className="insrow"><span className="insn">71%</span><span className="insd">de conversaciones resueltas sin intervención humana: precio, cobertura, mantenimiento y agenda.</span></div>
                <div className="insrow" style={{ borderBottom: 0 }}><span className="insn">12</span><span className="insd">clientes existentes reactivados por recordatorios de mantenimiento este trimestre.</span></div>
              </div>
            </div>
          </div>
        </>
      )}

      {page === 'kb' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">Plataforma · Conocimiento</div>
              <h1 className="ttl">Base de conocimiento</h1>
              <p className="sub">Lo que el bot sabe responder. {kb?.total ?? 0} documentos · {kb?.chunks ?? 0} fragmentos indexados · se actualiza sin tocar código.</p>
            </div>
            <button className="ghost" onClick={() => void loadKb()}>↻ Actualizar</button>
          </div>
          <div className="main" style={{ gridTemplateColumns: '340px 1fr' }}>
            <div className="pane">
              <div className="phead">Documentos</div>
              <div className="list">
                {kbDocs.map((d, i) => (
                  <div key={d.id} className={i === kbSel ? 'kbrow sel' : 'kbrow'} onClick={() => setKbSel(i)}>
                    <div className="kbt">{d.title}</div>
                    <div className="kbm">
                      <span className="chn">{d.category || 'general'}</span>
                      <span className={`bdg ${d.activo ? 'okb' : 'mutb'}`}>{d.activo ? 'Activo' : 'Inactivo'}</span>
                      <span className={`bdg ${d.chunkCount > 0 ? 'okb' : 'warn'}`}>{d.chunkCount > 0 ? 'Indexado' : 'Sin indexar'}</span>
                      <span className="ctime">{relative(d.actualizadoEn || d.creadoEn)}</span>
                    </div>
                  </div>
                ))}
                {kb && kbDocs.length === 0 && <div className="cnote" style={{ borderTop: 0 }}>Aún no hay documentos en la base de conocimiento.</div>}
              </div>
            </div>
            <div className="pane">
              <div className="phead">Contenido</div>
              {doc ? (
                <div className="kdoc">
                  <span className="chn">{doc.category || 'general'}</span>
                  <h2 className="kttl">{doc.title}</h2>
                  <div className="kbody">{doc.content}</div>
                  <div className="kmeta">
                    <span className={`bdg ${doc.activo ? 'okb' : 'mutb'}`}>{doc.activo ? 'Activo' : 'Inactivo'}</span>
                    <span className={`bdg ${doc.chunkCount > 0 ? 'okb' : 'warn'}`}>{doc.chunkCount > 0 ? 'Indexado' : 'Sin indexar'}</span>
                    <span className="ltel">{doc.chunkCount} fragmentos · actualizado {relative(doc.actualizadoEn || doc.creadoEn)}</span>
                  </div>
                </div>
              ) : (
                <div className="cnote" style={{ margin: 'auto', border: 0 }}>Selecciona un documento para ver su contenido.</div>
              )}
            </div>
          </div>
        </>
      )}

      {page === 'ch' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">Plataforma · Canales</div>
              <h1 className="ttl">Canales</h1>
              <p className="sub">Un mismo bot y una sola bandeja para todos los canales donde preguntan.</p>
            </div>
          </div>
          <div className="chmain">
            <div className="chcol">
              <ChannelCard ic="WA" name="WhatsApp Business" desc="Se habilita con número verificado" on={chOn.whatsapp} onLbl="Demo" toggle={() => setChOn((s) => ({ ...s, whatsapp: !s.whatsapp }))} />
              <ChannelCard ic="FB" name="Facebook Messenger" desc="Configuración demo · conecta tu página cuando esté listo" on={chOn.facebook} onLbl="Demo" toggle={() => setChOn((s) => ({ ...s, facebook: !s.facebook }))} />
              <ChannelCard ic="IG" name="Instagram DM" desc="Configuración demo · conecta tu cuenta cuando esté listo" on={chOn.instagram} onLbl="Demo" toggle={() => setChOn((s) => ({ ...s, instagram: !s.instagram }))} />
              <ChannelCard ic="‹/›" name="Widget web" desc="Instalado en la landing demo" on={chOn.web} onLbl="Activo" toggle={() => setChOn((s) => ({ ...s, web: !s.web }))} snip={'<scr' + 'ipt src="https://aquademo.mx/embed.js" async></scr' + 'ipt>'} />
            </div>
            <div className="pane">
              <div className="phead">Así se ve la cajita en tu página</div>
              <div className="prevb"><div style={{ width: 'min(340px, 100%)', height: 480, maxWidth: '100%' }}><WidgetPreview name={cfg.botName} greet={cfg.greet} /></div></div>
            </div>
          </div>
        </>
      )}

      {page === 'cfg' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">Plataforma · Configuración</div>
              <h1 className="ttl">Configuración del bot</h1>
              <p className="sub">Nombre, tono y reglas del asistente. Los cambios se ven al instante en la vista previa.</p>
            </div>
          </div>
          <div className="chmain">
            <div className="chcol">
              <div className="chcard">
                <div className="chname">Identidad</div>
                <span className="fld">Nombre del asistente</span>
                <input className="cin w100" value={cfg.botName} onChange={(e) => setCfg((c) => ({ ...c, botName: e.target.value }))} />
                <span className="fld">Saludo inicial</span>
                <input className="cin w100" value={cfg.greet} onChange={(e) => setCfg((c) => ({ ...c, greet: e.target.value }))} />
                <span className="fld">Tono de conversación</span>
                <div className="seg">
                  {TONES.map((t) => <span key={t.k} className={cfg.tone === t.k ? 'sgb sgon' : 'sgb'} onClick={() => setCfg((c) => ({ ...c, tone: t.k }))}>{t.lbl}</span>)}
                </div>
              </div>
              <div className="chcard">
                <div className="chname">Comportamiento</div>
                <div style={{ marginTop: 6 }}>
                  {CFGSW.map((w) => (
                    <div key={w.k} className="swrow">
                      <div className="swt"><div className="swn">{w.n}</div><div className="swd">{w.d}</div></div>
                      <span className={cfgSw[w.k] ? 'sw on' : 'sw'} onClick={() => setCfgSw((s) => ({ ...s, [w.k]: !s[w.k] }))}><span className="swk"></span></span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="chcard">
                <div className="chname">Precios en el chat</div>
                {PRICERULES.map((p) => (
                  <div key={p.k} className={cfg.priceRule === p.k ? 'rrow ron' : 'rrow'} onClick={() => setCfg((c) => ({ ...c, priceRule: p.k }))}>
                    <span className="rdot2"></span>
                    <div><div className="swn">{p.n}</div><div className="swd">{p.d}</div></div>
                  </div>
                ))}
              </div>
            </div>
            <div className="pane">
              <div className="phead">Vista previa en vivo</div>
              <div className="prevb"><div style={{ width: 'min(340px, 100%)', height: 480, maxWidth: '100%' }}><WidgetPreview name={cfg.botName} greet={cfg.greet} /></div></div>
              <div className="cnote">Configuración de demostración · en producción se guarda en tu panel</div>
            </div>
          </div>
        </>
      )}

      {sched && (
        <div className="ovl" onClick={() => setSched(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="mh">
              <div><div className="mtl">Agendar visita</div><div className="msubx">Para {sched.name} · sale del lead del bot</div></div>
              <button className="mx" onClick={() => setSched(null)}>×</button>
            </div>
            <div className="mbd">
              <span className="fld" style={{ marginTop: 2 }}>Cliente</span>
              <div className="combo">
                <div className="combtn" onClick={() => patchSched({ cliOpen: !sched.cliOpen, calOpen: false, tecOpen: false })}>
                  <IcoUser />
                  <div className="f1" style={{ minWidth: 0 }}><div className="cbn">{sched.name}</div><div className="cbr">{sched.convoId ? `Conversación #${sched.convoId}` : 'Cliente nuevo'}</div></div>
                  <span className="chev">▾</span>
                </div>
                {sched.cliOpen && (() => {
                  const q = sched.cliQuery.toLowerCase();
                  const opts = allItems.filter((c) => !q || `${c.visitorName || ''} ${channelLabel(c.channel)}`.toLowerCase().includes(q));
                  return (
                    <>
                      <div className="popcatch" onClick={(e) => { e.stopPropagation(); patchSched({ cliOpen: false }); }}></div>
                      <div className="combox cbdown">
                        <div className="comsrch"><IcoSearch /><input placeholder="Buscar cliente…" value={sched.cliQuery} onChange={(e) => patchSched({ cliQuery: e.target.value })} /></div>
                        <div className="comlist">
                          {opts.map((c) => (
                            <div key={c.id} className={sched.convoId === c.id ? 'comitem comon' : 'comitem'} onClick={() => patchSched({ convoId: c.id, name: c.visitorName || `Conversación #${c.id}`, cliOpen: false, cliQuery: '' })}>
                              <span className="comchk">{sched.convoId === c.id ? '✓' : ''}</span>
                              <div className="f1" style={{ minWidth: 0 }}><div className="cbn">{c.visitorName || `Conversación #${c.id}`}</div><div className="cbr">{channelLabel(c.channel)} · {c.originPage || '—'}</div></div>
                            </div>
                          ))}
                          {opts.length === 0 && <div className="comempty">Sin clientes que coincidan</div>}
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

              <span className="fld">Día de la visita</span>
              <div className="combo">
                <div className="combtn" onClick={() => patchSched({ calOpen: !sched.calOpen, cliOpen: false, tecOpen: false })}>
                  <IcoCal />
                  <div className="cbn f1">{WD_LONG[sched.date.getDay()]} {sched.date.getDate()} de {MES[sched.date.getMonth()].toLowerCase()}, {sched.date.getFullYear()}</div>
                  <span className="chev">▾</span>
                </div>
                {sched.calOpen && (
                  <>
                    <div className="popcatch" onClick={(e) => { e.stopPropagation(); patchSched({ calOpen: false }); }}></div>
                    <div className="combox cbdown">
                      <div className="cal calbare">
                        <div className="calh">
                          <span className="calnav" onClick={() => patchSched({ calMonth: new Date(sched.calMonth.getFullYear(), sched.calMonth.getMonth() - 1, 1) })}>‹</span>
                          <span className="calm">{MES[sched.calMonth.getMonth()]} de {sched.calMonth.getFullYear()}</span>
                          <span className="calnav" onClick={() => patchSched({ calMonth: new Date(sched.calMonth.getFullYear(), sched.calMonth.getMonth() + 1, 1) })}>›</span>
                        </div>
                        <div className="calgrid">
                          {['D', 'L', 'M', 'M', 'J', 'V', 'S'].map((w, i) => <span key={i} className="calwd">{w}</span>)}
                          {monthGrid(sched.calMonth.getFullYear(), sched.calMonth.getMonth()).map((cell, i) => {
                            const inM = !cell.out;
                            const isToday = inM && sameDay(cell.date, today);
                            const isSel = inM && sameDay(cell.date, sched.date);
                            const has = inM && visits.some((v) => sameDay(v.date, cell.date));
                            let cls = 'cald';
                            if (!inM) cls += ' caldis';
                            else { cls += ' calpick'; if (isToday) cls += ' caltoday'; if (isSel) cls += ' calsel'; }
                            return (
                              <span key={i} className={cls} onClick={inM ? () => patchSched({ date: cell.date, calOpen: false }) : undefined}>
                                {cell.date.getDate()}
                                {has && <span className="caldot"></span>}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="fx gap12" style={{ marginTop: 2 }}>
                <div style={{ flex: 1 }}><span className="fld">Hora</span><input className="cin w100" value={sched.hora} onChange={(e) => patchSched({ hora: e.target.value })} /></div>
                <div style={{ flex: 2 }}><span className="fld">Zona</span><input className="cin w100" value={sched.zone} onChange={(e) => patchSched({ zone: e.target.value })} /></div>
              </div>
              <span className="fld">Servicio</span>
              <input className="cin w100" value={sched.what} onChange={(e) => patchSched({ what: e.target.value })} />

              <span className="fld">Técnico asignado</span>
              <div className="combo">
                {(() => { const t = TECS.find((x) => x.name === sched.tec) ?? TECS[0]; const i = TECS.indexOf(t); return (
                  <div className="combtn" onClick={() => patchSched({ tecOpen: !sched.tecOpen, cliOpen: false, calOpen: false })}>
                    <span className={`avph avph-sm avc${i}`}>{tecInitials(t.name)}<span className={`avst ${t.on ? 'avon' : 'avoff'}`}></span></span>
                    <div style={{ flex: 1, minWidth: 0 }}><div className="cbn">{t.name}</div><div className="cbr">{t.role} · {t.zone}</div></div>
                    <span className="chev">▾</span>
                  </div>
                ); })()}
                {sched.tecOpen && (() => {
                  const q = sched.tecQuery.toLowerCase();
                  const opts = TECS.map((t, i) => ({ t, i })).filter(({ t }) => !q || `${t.name} ${t.role} ${t.zone}`.toLowerCase().includes(q));
                  return (
                    <>
                      <div className="popcatch" onClick={(e) => { e.stopPropagation(); patchSched({ tecOpen: false }); }}></div>
                      <div className="combox">
                        <div className="comsrch"><IcoSearch /><input placeholder="Buscar por nombre, especialidad o zona…" value={sched.tecQuery} onChange={(e) => patchSched({ tecQuery: e.target.value })} /></div>
                        <div className="comlist">
                          {opts.map(({ t, i }) => (
                            <div key={t.name} className={sched.tec === t.name ? 'comitem comon' : 'comitem'} onClick={() => patchSched({ tec: t.name, tecOpen: false, tecQuery: '' })}>
                              <span className="comchk">{sched.tec === t.name ? '✓' : ''}</span>
                              <span className={`avph avc${i}`}>{tecInitials(t.name)}<span className={`avst ${t.on ? 'avon' : 'avoff'}`}></span></span>
                              <div style={{ flex: 1, minWidth: 0 }}><div className="cbn">{t.name}</div><div className="cbr">{t.role} · {t.zone}</div></div>
                              <span className={`bdg ${t.on ? 'okb' : 'warn'}`}>{t.on ? 'Disponible' : 'En ruta'}</span>
                            </div>
                          ))}
                          {opts.length === 0 && <div className="comempty">Sin técnicos que coincidan</div>}
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
            <div className="mf">
              <button className="bclose" onClick={() => setSched(null)}>Cancelar</button>
              <button className="btake" onClick={saveSched}>Agendar visita</button>
            </div>
          </div>
        </div>
      )}

      {quote && (
        <div className="ovl" onClick={() => setQuote(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="mh">
              <div><div className="mtl">Nueva cotización</div><div className="msubx">Para {quote.name} · sale del lead del bot</div></div>
              <button className="mx" onClick={() => setQuote(null)}>×</button>
            </div>
            <div className="mbd">
              <span className="fld" style={{ marginTop: 2 }}>Equipo / servicio</span>
              <input className="cin w100" value={quote.eq} onChange={(e) => setQuote({ ...quote, eq: e.target.value })} />
              <div className="fx gap12" style={{ marginTop: 2 }}>
                <div style={{ flex: 1 }}><span className="fld">Monto (MXN)</span><input className="cin w100" value={quote.monto} placeholder="$0,000" onChange={(e) => setQuote({ ...quote, monto: e.target.value })} /></div>
                <div style={{ flex: 1 }}>
                  <span className="fld">Estado</span>
                  <div className="seg">
                    {(['env', 'acc'] as QuoteSt[]).map((k) => <span key={k} className={quote.st === k ? 'sgb sgon' : 'sgb'} onClick={() => setQuote({ ...quote, st: k })}>{QST[k].lbl}</span>)}
                  </div>
                </div>
              </div>
            </div>
            <div className="mf">
              <button className="bclose" onClick={() => setQuote(null)}>Cancelar</button>
              <button className="btake" onClick={saveQuote}>Enviar cotización</button>
            </div>
          </div>
        </div>
      )}

      {equipo && (
        <div className="ovl" onClick={() => setEquipo(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="mh">
              <div><div className="mtl">Registrar equipo instalado</div><div className="msubx">Para {equipo.name} · activa el recordatorio automático</div></div>
              <button className="mx" onClick={() => setEquipo(null)}>×</button>
            </div>
            <div className="mbd">
              <span className="fld" style={{ marginTop: 2 }}>Equipo / modelo</span>
              <input className="cin w100" value={equipo.eq} onChange={(e) => setEquipo({ ...equipo, eq: e.target.value })} />
              <span className="fld">Instalado</span>
              <input className="cin w100" value={equipo.inst} onChange={(e) => setEquipo({ ...equipo, inst: e.target.value })} />
              <span className="fld">Próximo cambio de filtros</span>
              <div className="seg">
                {[6, 12, 24].map((n) => <span key={n} className={equipo.meses === n ? 'sgb sgon' : 'sgb'} onClick={() => setEquipo({ ...equipo, meses: n })}>{n} meses</span>)}
              </div>
            </div>
            <div className="mf">
              <button className="bclose" onClick={() => setEquipo(null)}>Cancelar</button>
              <button className="btake" onClick={saveEquipo}>Registrar equipo</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ChannelCard({ ic, name, desc, on, onLbl, fixed, toggle, snip }: { ic: string; name: string; desc: string; on?: boolean; onLbl?: string; fixed?: boolean; toggle?: () => void; snip?: string }) {
  const badgeCls = fixed ? 'mutb' : on ? 'okb' : 'mutb';
  const badgeLbl = fixed ? 'Próximamente' : on ? onLbl : 'Pausado';
  const swCls = fixed ? 'sw swoff' : on ? 'sw on' : 'sw';
  return (
    <div className="chcard">
      <div className="chtop">
        <span className="chic">{ic}</span>
        <div style={{ flex: 1, minWidth: 0 }}><div className="chname">{name}</div><div className="chdesc">{desc}</div></div>
        <span className={`bdg ${badgeCls}`}>{badgeLbl}</span>
        <span className={swCls} onClick={fixed ? undefined : toggle}><span className="swk"></span></span>
      </div>
      {snip && <div className="snip">{snip}</div>}
    </div>
  );
}

// Vista estática del widget (idéntica a Widget Bot) para el preview de Canales y Configuración.
function WidgetPreview({ name = 'AquaDemo', greet }: { name?: string; greet?: string }) {
  return (
    <div className="wbx">
      <div className="wbh">
        <div className="wbt">
          <span className="wlogo"><Drop size={20} fill="#fff" /></span>
          <div>
            <div className="wkick">Asistente de cotización</div>
            <div className="wname">{name}</div>
            <div className="wst"><span className="wdot"></span>Respuesta automática activa</div>
          </div>
        </div>
        <div className="wqi"><span className="wq">Precio</span><span className="wq">Zona</span><span className="wq">Agenda</span></div>
      </div>
      <div className="wbody">
        <div className="wrow"><span className="wav"><Drop size={14} fill="#fff" /></span><div className="wm wmb">{greet || 'Hola. Te ayudo a resolver dudas rápidas, entender qué necesitas y dejar tu solicitud lista para cotizar.'}</div></div>
        <div className="wrow wrv"><div className="wm wmv">Quiero dejar de comprar garrafones.</div></div>
        <div className="wrow"><span className="wav"><Drop size={14} fill="#fff" /></span><div className="wm wmb">Claro. ¿Es para casa, oficina o negocio y en qué zona estás?</div></div>
      </div>
      <div className="wfoot">
        <div className="wchips"><span className="wchip">Quiero cotizar para casa</span><span className="wchip">Tengo negocio u oficina</span></div>
        <div className="wcomp"><input className="wcin" placeholder="Escribe tu mensaje…" readOnly /><button className="wsend">→</button></div>
      </div>
    </div>
  );
}
