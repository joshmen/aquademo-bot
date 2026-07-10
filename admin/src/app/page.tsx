'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';

import {
  api, ApiError, CHATBOT_URL, LANDING_URL,
  type BotSettingsDto, type ChannelLabel, type EquipmentListResponse, type InboxListResponse,
  type InboxTab, type KbListResponse, type LeadListResponse, type QuoteListResponse,
  type ReportsResponse, type TechnicianDto, type ThreadResponse, type VisitDto, type VisitListResponse,
} from '@/lib/api';
import {
  CHANNEL_FILTERS, LEAD_STATUS, QUOTE_STATUS, STATUS,
  capitalize, channelLabel, chx, displayName, dueLabel, initials, isoToShort, isWebChannel, placeLabel, relative,
} from '@/lib/format';
import { addMonths, MONTHS, todayIso } from '@/lib/calendar';

import { AgendaCalendar } from '@/components/AgendaCalendar';
import { Drop, IconCalendar, IconHeadset, IconQuote } from '@/components/Icons';
import { EquipmentModal, type EquipmentDraft } from '@/components/EquipmentModal';
import { KbDocModal, type KbDocDraft } from '@/components/KbDocModal';
import { QuoteModal, type QuoteDraftLine } from '@/components/QuoteModal';
import { ScheduleModal, type VisitDraft } from '@/components/ScheduleModal';
import { WidgetPreview } from '@/components/WidgetPreview';

type AdminPageKey = 'inbox' | 'leads' | 'ag' | 'cot' | 'rec' | 'rep' | 'kb' | 'ch' | 'cfg';

const TABS: { key: InboxTab; label: string }[] = [
  { key: 'waiting', label: 'Esperan agente' },
  { key: 'active', label: 'Activas' },
  { key: 'all', label: 'Todas' },
  { key: 'closed', label: 'Cerradas' },
];

// La barra superior agrupa páginas; el grupo activo despliega su subnavegación.
// El recorrido completo es: Bandeja · Leads · Agenda · Cotizaciones · Mantenimiento ·
// Reportes · Base de conocimiento · Canales · Configuración.
const NAV: { key: string; label: string; pages: AdminPageKey[] }[] = [
  { key: 'inbox', label: 'Bandeja', pages: ['inbox'] },
  { key: 'ventas', label: 'Ventas', pages: ['leads', 'ag', 'cot', 'rec'] },
  { key: 'rep', label: 'Reportes', pages: ['rep'] },
  { key: 'bot', label: 'Bot', pages: ['kb', 'ch', 'cfg'] },
];
const SUBLBL: Record<AdminPageKey, string> = {
  inbox: 'Bandeja', leads: 'Leads', ag: 'Agenda', cot: 'Cotizaciones', rec: 'Mantenimiento',
  rep: 'Reportes', kb: 'Base de conocimiento', ch: 'Canales', cfg: 'Configuración',
};

const TONES = [
  { k: 'cercano', lbl: 'Cercano' },
  { k: 'neutral', lbl: 'Neutral' },
  { k: 'formal', lbl: 'Formal' },
];

/** Solo los interruptores booleanos de la configuración. */
type BoolSetting = 'afterHours' | 'askPhone' | 'handoff' | 'calc';

const CFG_SWITCHES: { k: BoolSetting; n: string; d: string }[] = [
  { k: 'afterHours', n: 'Responder fuera de horario', d: 'El bot atiende de noche y fines de semana; el asesor retoma al día siguiente.' },
  { k: 'askPhone', n: 'Pedir teléfono antes de cotizar', d: 'No se genera cotización sin un número de contacto.' },
  { k: 'handoff', n: 'Ofrecer pasar con una persona', d: 'Muestra el botón de asesor humano en todo momento.' },
  { k: 'calc', n: 'Calculadora de garrafones', d: 'Convierte el consumo semanal en gasto mensual durante el chat.' },
];

/**
 * `{ ...s, [k]: v }` con `k` de tipo unión no conserva el tipo del objeto en TS.
 * Copiar y luego asignar por índice sí, porque todas las claves de `BoolSetting`
 * son `boolean`.
 */
function toggleBool(s: BotSettingsDto, k: BoolSetting): BotSettingsDto {
  const next: BotSettingsDto = { ...s };
  next[k] = !s[k];
  return next;
}

const PRICE_RULES = [
  { k: 'never', n: 'Nunca dar cifras', d: 'El bot explica que el técnico confirma el precio instalado y captura los datos.' },
  { k: 'ranges', n: 'Dar rangos orientativos', d: 'El bot comparte rangos del catálogo y aclara que el precio final lo confirma el asesor.' },
];

type Scope = 'list' | 'thread' | 'leads' | 'kb' | 'crm' | 'action';
type AppError = { scope: Scope; status: number | null; message: string };

const SESSION_EXPIRED = 'Tu sesión expiró, vuelve a iniciar sesión';
const SCOPE_LABEL: Record<Scope, string> = {
  list: 'No se pudieron cargar las conversaciones',
  thread: 'No se pudo cargar el hilo',
  leads: 'No se pudieron cargar los leads',
  kb: 'No se pudo cargar la base de conocimiento',
  crm: 'No se pudieron cargar los datos del CRM',
  action: 'No se pudo completar la acción',
};

function ErrorBanner({ error, onRetry, onDismiss }: { error: AppError; onRetry: () => void; onDismiss: () => void }) {
  return (
    <div className="abnr" role="alert">
      <div className="abnrt">
        <strong>{SCOPE_LABEL[error.scope]}</strong>
        <span className="abnrm">{error.status ? `HTTP ${error.status} · ` : ''}{error.message}</span>
      </div>
      <button className="ghost" onClick={onRetry}>↻ Reintentar</button>
      <button className="ghost" onClick={onDismiss} aria-label="Descartar">✕</button>
    </div>
  );
}

/** Estado vacío honesto: distingue "no cargó" de "no hay". */
function ListState({ loaded, loading, empty, retryHint }: { loaded: boolean; loading: boolean; empty: string; retryHint: string }) {
  if (loaded) return <div className="cnote" style={{ borderTop: 0 }}>{empty}</div>;
  return <div className="cnote" style={{ borderTop: 0 }}>{loading ? 'Cargando…' : retryHint}</div>;
}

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
  const [quotes, setQuotes] = useState<QuoteListResponse | null>(null);
  const [visits, setVisits] = useState<VisitListResponse | null>(null);
  const [equipment, setEquipment] = useState<EquipmentListResponse | null>(null);
  const [reports, setReports] = useState<ReportsResponse | null>(null);
  const [settings, setSettings] = useState<BotSettingsDto | null>(null);
  const [technicians, setTechnicians] = useState<TechnicianDto[]>([]);

  const [error, setError] = useState<AppError | null>(null);
  const [loading, setLoading] = useState({ list: false, thread: false, leads: false, kb: false, crm: false });

  // Modales. `schedDay` viene del clic en una celda del calendario.
  const [modal, setModal] = useState<'quote' | 'sched' | 'equipment' | 'doc' | null>(null);
  const [schedDay, setSchedDay] = useState<string | undefined>(undefined);

  const [cal, setCal] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [calView, setCalView] = useState<'month' | 'week'>('month');

  const tokenRef = useRef<string | null>(null); tokenRef.current = token;
  const selectedRef = useRef<number | null>(null); selectedRef.current = selectedId;
  const tbodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { const saved = window.localStorage.getItem('chatbot-admin-token'); if (saved) setToken(saved); }, []);

  // Un token vencido en localStorage deja de ser una lista vacía silenciosa: se limpia y se pide login.
  const logout = useCallback((reason: string) => {
    window.localStorage.removeItem('chatbot-admin-token');
    tokenRef.current = null;
    setToken(null);
    setList(null); setThread(null); setLeads(null); setKb(null);
    setQuotes(null); setVisits(null); setEquipment(null); setReports(null); setSettings(null);
    setSelectedId(null); setError(null); setBusy(false); setModal(null);
    setLoginError(reason);
  }, []);

  const fail = useCallback((scope: Scope, e: unknown) => {
    const status = e instanceof ApiError ? e.status : null;
    if (status === 401 || status === 403) { logout(SESSION_EXPIRED); return; }
    setError({ scope, status, message: e instanceof Error ? e.message : String(e) });
  }, [logout]);

  const clearScope = useCallback((scope: Scope) => setError((e) => (e && e.scope === scope ? null : e)), []);

  /**
   * `tokenRef.current !== t` = la sesión cambió mientras la petición estaba en vuelo:
   * ni se pinta la respuesta del token viejo ni se reporta su error.
   */
  const fetchInto = useCallback(async <T,>(
    scope: Scope,
    path: string,
    apply: (data: T) => void,
    setFlag?: (on: boolean) => void,
  ) => {
    const t = tokenRef.current; if (!t) return;
    setFlag?.(true);
    try {
      const data = await api<T>(path, t);
      if (tokenRef.current !== t) return;
      apply(data);
      clearScope(scope);
    } catch (e) {
      if (tokenRef.current === t) fail(scope, e);
    } finally {
      setFlag?.(false);
    }
  }, [fail, clearScope]);

  const flagList = useCallback((on: boolean) => setLoading((s) => ({ ...s, list: on })), []);
  const flagThread = useCallback((on: boolean) => setLoading((s) => ({ ...s, thread: on })), []);
  const flagLeads = useCallback((on: boolean) => setLoading((s) => ({ ...s, leads: on })), []);
  const flagKb = useCallback((on: boolean) => setLoading((s) => ({ ...s, kb: on })), []);
  const flagCrm = useCallback((on: boolean) => setLoading((s) => ({ ...s, crm: on })), []);

  const loadList = useCallback(
    () => fetchInto<InboxListResponse>('list', `/agent/conversations?tab=${tab}`, setList, flagList),
    [tab, fetchInto, flagList],
  );
  const loadThread = useCallback(
    (id: number) => fetchInto<ThreadResponse>('thread', `/agent/conversations/${id}`, setThread, flagThread),
    [fetchInto, flagThread],
  );

  // Refrescos de fondo (SignalR + poll de 15 s): sin bandera de carga, para no hacer
  // parpadear "Actualizando…" en el botón cada vez que llega un evento.
  const loadListQuiet = useCallback(
    () => fetchInto<InboxListResponse>('list', `/agent/conversations?tab=${tab}`, setList),
    [tab, fetchInto],
  );
  const loadThreadQuiet = useCallback(
    (id: number) => fetchInto<ThreadResponse>('thread', `/agent/conversations/${id}`, setThread),
    [fetchInto],
  );
  const loadLeads = useCallback(
    () => fetchInto<LeadListResponse>('leads', '/agent/leads', setLeads, flagLeads),
    [fetchInto, flagLeads],
  );
  const loadKb = useCallback(
    () => fetchInto<KbListResponse>('kb', '/agent/kb-documents', setKb, flagKb),
    [fetchInto, flagKb],
  );
  const loadQuotes = useCallback(
    () => fetchInto<QuoteListResponse>('crm', '/agent/quotes', setQuotes, flagCrm),
    [fetchInto, flagCrm],
  );
  const loadVisits = useCallback(
    () => fetchInto<VisitListResponse>('crm', '/agent/visits', setVisits, flagCrm),
    [fetchInto, flagCrm],
  );
  const loadEquipment = useCallback(
    () => fetchInto<EquipmentListResponse>('crm', '/agent/equipment', setEquipment, flagCrm),
    [fetchInto, flagCrm],
  );
  const loadReports = useCallback(
    () => fetchInto<ReportsResponse>('crm', '/agent/reports', setReports, flagCrm),
    [fetchInto, flagCrm],
  );
  const loadSettings = useCallback(
    () => fetchInto<BotSettingsDto>('crm', '/agent/settings', setSettings),
    [fetchInto],
  );
  const loadTechnicians = useCallback(
    () => fetchInto<TechnicianDto[]>('crm', '/agent/technicians', setTechnicians),
    [fetchInto],
  );

  const retry = useCallback(() => {
    switch (error?.scope) {
      case 'list': void loadList(); break;
      case 'thread': { const id = selectedRef.current; if (id) void loadThread(id); else setError(null); break; }
      case 'leads': void loadLeads(); break;
      case 'kb': void loadKb(); break;
      case 'crm': void loadQuotes(); void loadVisits(); void loadEquipment(); void loadReports(); break;
      default: setError(null);
    }
  }, [error, loadList, loadThread, loadLeads, loadKb, loadQuotes, loadVisits, loadEquipment, loadReports]);

  useEffect(() => { void loadList(); }, [loadList, token]);
  useEffect(() => { if (!token) return; void loadTechnicians(); void loadSettings(); }, [token, loadTechnicians, loadSettings]);

  useEffect(() => {
    if (!token) return;
    if (page === 'leads') void loadLeads();
    if (page === 'kb') void loadKb();
    if (page === 'cot') void loadQuotes();
    if (page === 'ag') void loadVisits();
    if (page === 'rec') void loadEquipment();
    if (page === 'rep') void loadReports();
  }, [page, token, loadLeads, loadKb, loadQuotes, loadVisits, loadEquipment, loadReports]);

  // La agenda alimenta los puntos del datepicker y el modal de agendar desde cualquier página.
  useEffect(() => { if (token && !visits) void loadVisits(); }, [token, visits, loadVisits]);

  useEffect(() => { setKbSel(0); }, [kb]);
  useEffect(() => { if (selectedId) void loadThread(selectedId); else setThread(null); }, [selectedId, loadThread]);
  useEffect(() => { if (!selectedId && list && list.items.length > 0) setSelectedId(list.items[0].id); }, [list, selectedId]);
  useEffect(() => { const el = tbodyRef.current; if (el) el.scrollTop = el.scrollHeight; }, [thread]);

  // `loadListQuiet` cambia de identidad al cambiar de pestaña (depende de `tab`). Si el
  // efecto del hub dependiera de él, cada cambio de pestaña tiraría el websocket y el poll.
  // Se leen por ref para que el efecto dependa solo del token.
  const loadListRef = useRef(loadListQuiet); loadListRef.current = loadListQuiet;
  const loadThreadRef = useRef(loadThreadQuiet); loadThreadRef.current = loadThreadQuiet;

  useEffect(() => {
    if (!token) return;
    const conn = new signalR.HubConnectionBuilder()
      .withUrl(`${CHATBOT_URL}/hubs/inbox`, { accessTokenFactory: () => tokenRef.current || '' })
      .withAutomaticReconnect().build();
    const refresh = (payload?: { conversationId?: number }) => {
      void loadListRef.current();
      const openId = selectedRef.current;
      if (openId && (!payload?.conversationId || payload.conversationId === openId)) void loadThreadRef.current(openId);
    };
    conn.on('InboxWaiting', refresh); conn.on('InboxActivity', refresh); conn.on('VisitorMessage', refresh);
    conn.on('InboxTaken', refresh); conn.on('InboxClosed', refresh);
    conn.start().catch(() => {});
    const poll = window.setInterval(refresh, 15000);
    return () => { window.clearInterval(poll); conn.stop().catch(() => {}); };
  }, [token]);

  async function login(e: React.FormEvent) {
    e.preventDefault(); setLoginError(null);
    let res: Response;
    try { res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }); }
    catch { setLoginError('No se pudo conectar con el servidor. Intenta de nuevo.'); return; }
    if (!res.ok) { setLoginError(res.status === 401 ? 'Credenciales inválidas' : `No se pudo iniciar sesión (HTTP ${res.status})`); return; }
    const data = await res.json().catch(() => null) as { token?: string } | null;
    if (!data?.token) { setLoginError('El servidor no devolvió un token válido.'); return; }
    window.localStorage.setItem('chatbot-admin-token', data.token);
    setError(null);
    setToken(data.token);
  }

  /** Ejecuta una acción y refresca lo que toque. Todo pasa por la API: sobrevive al reload. */
  async function act(run: (t: string) => Promise<void>, after: () => Promise<void> | void) {
    const t = tokenRef.current; if (!t) return;
    setBusy(true);
    try { await run(t); clearScope('action'); await after(); }
    catch (e) { fail('action', e); }
    finally { setBusy(false); }
  }

  function take() {
    const id = selectedId; if (!id) return;
    void act(
      (t) => api<ThreadResponse>(`/agent/conversations/${id}/take`, t, { method: 'POST' }).then(setThread),
      () => loadList(),
    );
  }

  function closeConversation() {
    const id = selectedId; if (!id) return;
    void act(
      (t) => api<void>(`/agent/conversations/${id}/close`, t, { method: 'POST' }),
      async () => { await loadThread(id); await loadList(); },
    );
  }

  function send() {
    const id = selectedId; const text = message.trim();
    if (!id || !text) return;
    void act(
      (t) => api<void>(`/agent/conversations/${id}/messages`, t, { method: 'POST', body: JSON.stringify({ message: text }) }),
      async () => { setMessage(''); await loadThread(id); await loadList(); },
    );
  }

  const saveQuote = (lines: QuoteDraftLine[], status: 'enviada' | 'aceptada') => act(
    (t) => api<unknown>('/agent/quotes', t, {
      method: 'POST',
      body: JSON.stringify({ conversationId: selectedId, items: lines, status }),
    }).then(() => undefined),
    async () => {
      setModal(null);
      await loadQuotes();
      if (selectedId) { await loadThread(selectedId); await loadList(); }
    },
  );

  const saveVisit = (draft: VisitDraft) => act(
    (t) => api<unknown>('/agent/visits', t, {
      method: 'POST',
      body: JSON.stringify({
        conversationId: draft.conversationId,
        clientName: draft.clientName,
        day: draft.day,
        hour: draft.hour,
        zone: draft.zone || null,
        serviceId: draft.serviceId,
        technicianId: draft.technicianId,
        status: 'pend',
      }),
    }).then(() => undefined),
    async () => {
      setModal(null); setSchedDay(undefined);
      await loadVisits();
      if (draft.conversationId) { await loadThread(draft.conversationId); await loadList(); }
    },
  );

  const saveEquipment = (draft: EquipmentDraft) => act(
    (t) => api<unknown>('/agent/equipment', t, {
      method: 'POST',
      body: JSON.stringify({
        conversationId: draft.conversationId,
        clientName: draft.clientName,
        name: draft.name,
        installedOn: draft.installedOn,
        intervalMonths: draft.intervalMonths,
      }),
    }).then(() => undefined),
    async () => {
      setModal(null);
      await loadEquipment();
      if (draft.conversationId) { await loadThread(draft.conversationId); }
    },
  );

  const saveDoc = (draft: KbDocDraft) => act(
    (t) => api<unknown>('/agent/kb-documents', t, { method: 'POST', body: JSON.stringify(draft) }).then(() => undefined),
    async () => { setModal(null); await loadKb(); },
  );

  const saveSettings = (next: BotSettingsDto) => act(
    (t) => api<BotSettingsDto>('/agent/settings', t, { method: 'PUT', body: JSON.stringify(next) }).then(setSettings),
    () => { if (page === 'rec') return loadEquipment(); },
  );

  const openConversation = useCallback((id: number | null) => {
    if (!id) return;
    setSelectedId(id);
    setTab('all');
    setPage('inbox');
  }, []);

  // ── datos derivados ──
  const counts = list?.counts;
  const allItems = useMemo(() => list?.items ?? [], [list]);
  const items = chf === 'all' ? allItems : allItems.filter((c) => channelLabel(c.channel) === chf);

  const closed = thread?.status === 'closed';
  const isHuman = !!thread?.taken && !closed;
  const canTake = !!thread && !closed && !thread.taken;
  const canAct = !!thread && !closed;

  const group = NAV.find((g) => g.pages.includes(page)) ?? NAV[0];
  const kbDocs = kb?.items ?? [];
  const doc = kbDocs[kbSel] ?? kbDocs[0] ?? null;

  /** Todo el texto del hilo: es la entrada de `detectProducts` / `detectProduct`. */
  const contextText = useMemo(
    () => (thread?.messages ?? []).filter((m) => m.role !== 'system').map((m) => m.content).join(' '),
    [thread],
  );

  const markedDays = useMemo(() => new Set((visits?.items ?? []).map((v) => v.day)), [visits]);
  const threadName = thread ? displayName(thread.visitorName, thread.id) : 'Nuevo lead';
  const lead = thread?.lead ?? null;

  if (!token) return (
    <main className="login">
      <form className="card" onSubmit={login}>
        <div className="brand"><div className="logo">AQ</div><div className="brandText"><strong>AquaDemo</strong><span>Backoffice</span></div></div>
        <h1>Inicia sesión</h1>
        <p className="loginHint">Acceso para revisar conversaciones, leads, cotizaciones, agenda y conocimiento.</p>
        {loginError && <p className="error">{loginError}</p>}
        <label className="field">Email<input value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="field">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
        <button className="btn" type="submit">Entrar</button>
        <p className="loginHint">Demo operativa: conversa desde el panel y verifica el mensaje en el widget del visitante.</p>
      </form>
    </main>
  );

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
          <span className="uchip"><span className="gdot" />Bot activo</span>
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

      {error && <ErrorBanner error={error} onRetry={retry} onDismiss={() => setError(null)} />}

      {/* ─────────────── Bandeja ─────────────── */}
      {page === 'inbox' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">AquaDemo · Bandeja del bot</div>
              <h1 className="ttl">Conversaciones</h1>
              <p className="sub">Todo lo que entra por la landing, WhatsApp, Facebook e Instagram, calificado por el bot.</p>
            </div>
            <button className="ghost" disabled={loading.list} onClick={() => void loadList()}>{loading.list ? '↻ Actualizando…' : '↻ Actualizar'}</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">{counts?.waiting ?? '—'}</div><div className="kl">Esperan agente</div></div>
            <div className="kpi"><div className="kv">{counts?.active ?? '—'}</div><div className="kl">Activas</div></div>
            <div className="kpi"><div className="kv">{list ? `${list.kpis.resueltasBotPct}%` : '—'}</div><div className="kl">Resueltas por el bot</div></div>
            <div className="kpi"><div className="kv">{list?.kpis.hoy ?? '—'}</div><div className="kl">Conversaciones hoy</div></div>
          </div>
          <div className="tabs">
            {TABS.map((t) => (
              <button key={t.key} className={t.key === tab ? 'tab ton' : 'tab'} onClick={() => setTab(t.key)}>
                {t.label}<span className="tct">{counts ? counts[t.key] : '—'}</span>
              </button>
            ))}
            <span className="tsep" />
            <button className={chf === 'all' ? 'tab ton' : 'tab'} onClick={() => setChf('all')}>Todos<span className="tct">{list ? allItems.length : '—'}</span></button>
            {CHANNEL_FILTERS.map((f) => (
              <button key={f} className={chf === f ? 'tab ton' : 'tab'} onClick={() => setChf(f)}>
                {f}<span className="tct">{list ? allItems.filter((c) => channelLabel(c.channel) === f).length : '—'}</span>
              </button>
            ))}
          </div>

          <div className="main">
            <div className="pane">
              <div className="phead">Conversaciones</div>
              <div className="list">
                {items.map((c) => {
                  const st = STATUS[c.status]; const cx = chx(c.channel);
                  return (
                    <div key={c.id} className={c.id === selectedId ? 'crow sel' : 'crow'} onClick={() => setSelectedId(c.id)}>
                      <span className="avr">
                        <span className={c.status === 'active' ? 'av hum' : 'av'}>{initials(c.visitorName, c.id)}</span>
                        <span className={`avb ${cx.b}`}>{cx.t}</span>
                      </span>
                      <div className="cbody">
                        <div className="cname">
                          <span>{displayName(c.visitorName, c.id)}</span>
                          {c.unreadForAgent > 0 && <span className="unrd">{c.unreadForAgent}</span>}
                        </div>
                        <div className="clast">{c.lastMessage || 'Sin mensajes'}</div>
                        <div className="cmeta">
                          <span className={`bdg ${st.c}`}>{st.lbl}</span>
                          <span className={`chn ${cx.chip}`}>{channelLabel(c.channel)}</span>
                          <span className="ctime">{relative(c.lastVisitorAt || c.creadoEn)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {(!list || items.length === 0) && (
                  <ListState loaded={!!list} loading={loading.list} empty="Sin conversaciones en esta vista." retryHint="No se pudieron cargar las conversaciones. Usa ↻ Actualizar." />
                )}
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
                      <div className="cname">{threadName}</div>
                      <div className="fx ac gap6" style={{ marginTop: 4 }}>
                        <span className={`bdg ${STATUS[thread.status].c}`}>{STATUS[thread.status].lbl}</span>
                        <span className={`chn ${chx(thread.channel).chip}`}>{channelLabel(thread.channel)}</span>
                        {isHuman && <span className="chn" style={{ borderStyle: 'dashed' }}>bot en silencio</span>}
                      </div>
                    </div>
                    <div className="fx ac gap8" style={{ marginLeft: 'auto' }}>
                      {canAct && (
                        <>
                          <button className="hbtn hprim" disabled={busy} onClick={() => setModal('quote')}><IconQuote size={15} />Cotizar</button>
                          <button className="hbtn hsec" disabled={busy} onClick={() => { setSchedDay(undefined); setModal('sched'); }}><IconCalendar size={15} />Agendar visita</button>
                        </>
                      )}
                      {canTake && <button className="hbtn hsec" disabled={busy} onClick={take}><IconHeadset size={15} />Tomar</button>}
                      {canAct && <button className="hbtn hgho" disabled={busy} onClick={closeConversation}>Cerrar</button>}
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
                      <input
                        className="cin"
                        value={message}
                        disabled={!isHuman}
                        placeholder={isHuman ? 'Escribe tu respuesta…' : 'Toma la conversación para responder en vivo…'}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void send(); } }}
                      />
                      <button className="csend" disabled={!isHuman || busy || !message.trim()} onClick={send}>Enviar</button>
                    </div>
                  )}
                </>
              ) : (
                <div className="cnote" style={{ margin: 'auto', border: 0 }}>
                  {!selectedId ? 'Selecciona una conversación para ver el hilo.' : loading.thread ? 'Cargando el hilo…' : 'No se pudo cargar el hilo. Usa ↻ Reintentar.'}
                </div>
              )}
            </div>

            {/* Ficha del lead: solo campos realmente capturados. */}
            <div className="pane">
              <div className="phead">Contexto del lead</div>
              <div className="ctx">
                {thread ? (
                  <>
                    {(lead?.source || thread.originPage) && (
                      <div className="xrow"><span className="xl">Origen</span><span className="xv">{lead?.source ?? thread.originPage}</span></div>
                    )}
                    <div className="xrow"><span className="xl">Canal</span><span className="xv">{channelLabel(thread.channel)}</span></div>
                    {/* Los canales sociales no exponen dispositivo: se muestra "—", no un valor inventado. */}
                    {isWebChannel(thread.channel)
                      ? (lead?.device || thread.device) && <div className="xrow"><span className="xl">Dispositivo</span><span className="xv">{lead?.device ?? thread.device}</span></div>
                      : <div className="xrow"><span className="xl">Dispositivo</span><span className="xv">—</span></div>}
                    {(lead?.location || thread.location) && (
                      <div className="xrow"><span className="xl">Ubicación</span><span className="xv">{lead?.location ?? thread.location}</span></div>
                    )}

                    <div className="lhd">
                      <span className="ldot" />Lead
                      {lead && <span className={`bdg ${lead.consent ? 'okb' : 'mutb'}`} style={{ marginLeft: 'auto' }}>{lead.consent ? 'Con consentimiento' : 'Sin consentimiento'}</span>}
                    </div>

                    {lead ? (
                      <>
                        {lead.name && <div className="xrow"><span className="xl">Nombre</span><span className="xv">{lead.name}</span></div>}
                        {lead.phone && <div className="xrow"><span className="xl">Teléfono</span><span className="xv">{lead.phone}</span></div>}
                        {lead.email && <div className="xrow"><span className="xl">Correo</span><span className="xv">{lead.email}</span></div>}
                        {placeLabel(lead.placeType, lead.colony) && (
                          <div className="xrow"><span className="xl">Tipo</span><span className="xv">{placeLabel(lead.placeType, lead.colony)}</span></div>
                        )}
                        {lead.interestName && <div className="xrow"><span className="xl">Interés</span><span className="xv">{lead.interestName}</span></div>}
                        {lead.suggestion && <div className="xrow"><span className="xl">Sugerido</span><span className="xv">{lead.suggestion}</span></div>}
                        {lead.leadStatus && (
                          <div className="xrow">
                            <span className="xl">Estado</span>
                            <span className="xv"><span className={`bdg ${LEAD_STATUS[lead.leadStatus]?.c ?? 'mutb'}`}>{LEAD_STATUS[lead.leadStatus]?.lbl ?? lead.leadStatus}</span></span>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="note">El bot sigue calificando. Aún no captura datos de contacto.</p>
                    )}
                  </>
                ) : (
                  <p className="note">Selecciona una conversación para ver su ficha.</p>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ─────────────── Leads ─────────────── */}
      {page === 'leads' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">AquaDemo · Leads</div>
              <h1 className="ttl">Leads</h1>
              <p className="sub">Prospectos calificados por el bot. Clic en un lead abre su conversación.</p>
            </div>
            <button className="ghost" disabled={loading.leads} onClick={() => void loadLeads()}>{loading.leads ? '↻ Actualizando…' : '↻ Actualizar'}</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">{leads?.kpis.total ?? '—'}</div><div className="kl">Total</div></div>
            <div className="kpi"><div className="kv">{leads?.kpis.semana ?? '—'}</div><div className="kl">Esta semana</div></div>
            <div className="kpi"><div className="kv">{leads?.kpis.calientes ?? '—'}</div><div className="kl">Calientes</div></div>
            <div className="kpi"><div className="kv">{leads?.kpis.conContacto ?? '—'}</div><div className="kl">Con contacto</div></div>
          </div>
          <div style={{ flex: 1, display: 'flex', padding: '14px 22px 18px', minHeight: 0 }}>
            <div className="pane" style={{ flex: 1 }}>
              <div className="lgrid lhd2"><span>Lead</span><span>Tipo</span><span>Interés</span><span>Sugerido</span><span>Canal</span><span>Estado</span><span>Recibido</span></div>
              <div className="list">
                {(leads?.items ?? []).map((l) => {
                  const st = LEAD_STATUS[l.leadStatus ?? ''] ?? { lbl: '—', c: 'mutb' };
                  const cx = chx(l.channel);
                  return (
                    <div
                      key={l.id}
                      className={l.conversationId ? 'lgrid lrowc' : 'lgrid'}
                      onClick={() => openConversation(l.conversationId)}
                    >
                      <div>
                        <div className="lname">{l.name || (l.conversationId ? `Conversación #${l.conversationId}` : `Lead #${l.id}`)}</div>
                        <div className="ltel">{l.phone || l.email || 'sin contacto aún'}</div>
                      </div>
                      <span className="lcell">{placeLabel(l.placeType, l.colony) ?? '—'}</span>
                      <span className="lcell">{l.interestName ?? '—'}</span>
                      <span className="lcell">{l.suggestion ?? '—'}</span>
                      <span className={`chn ${cx.chip}`} style={{ justifySelf: 'start' }}>{channelLabel(l.channel)}</span>
                      <span className={`bdg ${st.c}`} style={{ justifySelf: 'start' }}>{st.lbl}</span>
                      <span className="ltel">{relative(l.creadoEn)}</span>
                    </div>
                  );
                })}
                {(!leads || leads.items.length === 0) && (
                  <ListState loaded={!!leads} loading={loading.leads} empty="Aún no hay leads capturados." retryHint="No se pudieron cargar los leads. Usa ↻ Actualizar." />
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ─────────────── Agenda ─────────────── */}
      {page === 'ag' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">AquaDemo · Agenda</div>
              <h1 className="ttl">Calendario de visitas</h1>
              <p className="sub">Clic en un día para agendar; en una visita, para abrir su conversación.</p>
            </div>
            <button className="primb" onClick={() => { setSchedDay(todayIso()); setModal('sched'); }}>＋ Programar visita</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">{visits?.kpis.semana ?? '—'}</div><div className="kl">Visitas esta semana</div></div>
            <div className="kpi"><div className="kv">{visits?.kpis.hoy ?? '—'}</div><div className="kl">Hoy</div></div>
            <div className="kpi"><div className="kv">{visits?.kpis.porConfirmar ?? '—'}</div><div className="kl">Por confirmar</div></div>
            <div className="kpi"><div className="kv">{visits?.kpis.tecnicosActivos ?? '—'}</div><div className="kl">Técnicos disponibles</div></div>
          </div>
          <div className="calbar">
            <span className="navb" onClick={() => setCal((c) => addMonths(c.year, c.month, -1))}>‹</span>
            <span className="calmo">{MONTHS[cal.month]} {cal.year}</span>
            <span className="navb" onClick={() => setCal((c) => addMonths(c.year, c.month, 1))}>›</span>
            <span className="today-b" onClick={() => setCal({ year: new Date().getFullYear(), month: new Date().getMonth() })}>Hoy</span>
            <span className="f1" />
            <div className="vtoggle">
              {(['month', 'week'] as const).map((v) => (
                <span key={v} className={calView === v ? 'vtb on' : 'vtb'} onClick={() => setCalView(v)}>{v === 'month' ? 'Mes' : 'Semana'}</span>
              ))}
            </div>
          </div>
          <div style={{ flex: 1, display: 'flex', padding: '0 22px 18px', minHeight: 0 }}>
            {visits ? (
              <AgendaCalendar
                year={cal.year}
                month={cal.month}
                view={calView}
                visits={visits.items}
                onPickDay={(iso) => { setSchedDay(iso); setModal('sched'); }}
                onPickVisit={(v: VisitDto) => openConversation(v.conversationId)}
              />
            ) : (
              <div className="pane" style={{ flex: 1 }}>
                <div className="cnote" style={{ margin: 'auto', border: 0 }}>{loading.crm ? 'Cargando la agenda…' : 'No se pudo cargar la agenda.'}</div>
              </div>
            )}
          </div>
        </>
      )}

      {/* ─────────────── Cotizaciones ─────────────── */}
      {page === 'cot' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">AquaDemo · Cotizaciones</div>
              <h1 className="ttl">Cotizaciones enviadas</h1>
              <p className="sub">Lo que el asesor cotizó a leads del bot. Clic en una cotización abre la conversación.</p>
            </div>
            <button className="primb" onClick={() => setModal('quote')}>＋ Nueva cotización</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">{quotes?.kpis.mes ?? '—'}</div><div className="kl">Enviadas este mes</div></div>
            <div className="kpi"><div className="kv">{quotes?.kpis.aceptadas ?? '—'}</div><div className="kl">Aceptadas</div></div>
            <div className="kpi"><div className="kv">{quotes?.kpis.seguimiento ?? '—'}</div><div className="kl">Por dar seguimiento</div></div>
            <div className="kpi"><div className="kv">{quotes?.kpis.montoAceptadoLabel ?? '—'}</div><div className="kl">Monto aceptado</div></div>
          </div>
          <div style={{ flex: 1, display: 'flex', padding: '14px 22px 18px', minHeight: 0 }}>
            <div className="pane" style={{ flex: 1 }}>
              <div className="qgrid lhd2"><span>Cotización</span><span>Equipo / servicio</span><span>Monto</span><span>Canal</span><span>Estado</span><span>Enviada</span></div>
              <div className="list">
                {(quotes?.items ?? []).map((q) => {
                  const st = QUOTE_STATUS[q.status] ?? { lbl: q.status, c: 'mutb' };
                  const cx = chx(q.channel);
                  return (
                    <div key={q.id} className={q.conversationId ? 'qgrid lrowc' : 'qgrid'} onClick={() => openConversation(q.conversationId)}>
                      <div>
                        <div className="lname">{q.clientName ?? (q.conversationId ? `Conversación #${q.conversationId}` : 'Sin conversación')}</div>
                        <div className="qmono">{q.folio}</div>
                      </div>
                      <span className="lcell">{q.summary}</span>
                      <span className="qmt">{q.montoLabel}</span>
                      <span className={`chn ${cx.chip}`} style={{ justifySelf: 'start' }}>{channelLabel(q.channel)}</span>
                      <span className={`bdg ${st.c}`} style={{ justifySelf: 'start' }}>{st.lbl}</span>
                      <span className="ltel">{relative(q.creadoEn)}</span>
                    </div>
                  );
                })}
                {(!quotes || quotes.items.length === 0) && (
                  <ListState loaded={!!quotes} loading={loading.crm} empty="Aún no hay cotizaciones. Cotiza desde una conversación." retryHint="No se pudieron cargar las cotizaciones." />
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ─────────────── Mantenimiento ─────────────── */}
      {page === 'rec' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">AquaDemo · Mantenimiento</div>
              <h1 className="ttl">Recordatorios de mantenimiento</h1>
              <p className="sub">Equipos instalados con su próximo cambio de filtros.</p>
            </div>
            <button className="primb" onClick={() => setModal('equipment')}>＋ Registrar equipo</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">{equipment?.kpis.total ?? '—'}</div><div className="kl">Equipos con seguimiento</div></div>
            <div className="kpi"><div className="kv">{equipment?.kpis.vencenEsteMes ?? '—'}</div><div className="kl">Vencen este mes</div></div>
            <div className="kpi"><div className="kv">{equipment?.kpis.vencidos ?? '—'}</div><div className="kl">Vencidos</div></div>
            <div className="kpi"><div className="kv">{equipment?.kpis.recordatoriosActivos ?? '—'}</div><div className="kl">Recordatorios activos</div></div>
          </div>
          <div style={{ padding: '14px 22px 0' }}>
            <div className="chcard">
              <div className="chtop">
                <span className="chic">↻</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="chname">Recordatorio automático</div>
                  <div className="chdesc">El bot escribe al cliente antes del cambio, por su mismo canal, y ofrece agendar el servicio.</div>
                </div>
                <span className={`bdg ${settings?.remindersOn ? 'okb' : 'mutb'}`}>{settings?.remindersOn ? 'Activo' : 'Pausado'}</span>
                <span
                  className={settings?.remindersOn ? 'sw on' : 'sw'}
                  onClick={() => settings && saveSettings({ ...settings, remindersOn: !settings.remindersOn })}
                ><span className="swk" /></span>
              </div>
            </div>
          </div>
          <div style={{ flex: 1, display: 'flex', padding: '14px 22px 18px', minHeight: 0 }}>
            <div className="pane" style={{ flex: 1 }}>
              <div className="rgrid2 lhd2"><span>Cliente / equipo</span><span>Instalado</span><span>Último servicio</span><span>Próximo cambio</span><span>Canal</span><span>Recordatorio</span></div>
              <div className="list">
                {(equipment?.items ?? []).map((e) => {
                  const due = dueLabel(e.dueInDays);
                  const cx = chx(e.channel);
                  return (
                    <div key={e.id} className={e.conversationId ? 'rgrid2 lrowc' : 'rgrid2'} onClick={() => openConversation(e.conversationId)}>
                      <div>
                        <div className="lname">{e.clientName ?? (e.conversationId ? `Conversación #${e.conversationId}` : 'Cliente sin nombre')}</div>
                        <div className="ltel">{e.name}</div>
                      </div>
                      <span className="ltel">{isoToShort(e.installedOn)}</span>
                      <span className="ltel">{e.lastServiceOn ? isoToShort(e.lastServiceOn) : 'nuevo'}</span>
                      <span className={`bdg ${due.c}`} style={{ justifySelf: 'start' }}>{due.lbl}</span>
                      <span className={`chn ${cx.chip}`} style={{ justifySelf: 'start' }}>{channelLabel(e.channel)}</span>
                      <span className="bdg mutb" style={{ justifySelf: 'start' }}>{capitalize(e.reminderStatus)}</span>
                    </div>
                  );
                })}
                {(!equipment || equipment.items.length === 0) && (
                  <ListState loaded={!!equipment} loading={loading.crm} empty="Aún no hay equipos registrados." retryHint="No se pudo cargar el mantenimiento." />
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ─────────────── Reportes ─────────────── */}
      {page === 'rep' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">AquaDemo · Reportes</div>
              <h1 className="ttl">Métricas del bot</h1>
              <p className="sub">Últimos 30 días, calculados sobre las conversaciones reales de esta demo.</p>
            </div>
            <button className="ghost" disabled={loading.crm} onClick={() => void loadReports()}>{loading.crm ? '↻ Actualizando…' : '↻ Actualizar'}</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">{reports?.conversaciones ?? '—'}</div><div className="kl">Conversaciones</div></div>
            <div className="kpi"><div className="kv">{reports?.leadsConTelefono ?? '—'}</div><div className="kl">Leads con contacto</div></div>
            <div className="kpi"><div className="kv">{reports?.cotizaciones ?? '—'}</div><div className="kl">Cotizaciones</div></div>
            <div className="kpi"><div className="kv">{reports?.ventasAtribuidasLabel ?? '—'}</div><div className="kl">Ventas atribuidas</div></div>
          </div>
          {reports ? (
            <div className="repmain">
              <div className="chcard">
                <div className="rept">Conversaciones por día</div>
                <div className="repd">Últimas 2 semanas · todos los canales</div>
                <Bars data={reports.conversacionesPorDia} />
                <div className="bxl">
                  <span>{reports.conversacionesPorDia[0]?.label}</span>
                  <span>{reports.conversacionesPorDia[reports.conversacionesPorDia.length - 1]?.label}</span>
                </div>
              </div>

              <ChannelBreakdown data={reports.leadsPorCanal} />

              <div className="chcard">
                <div className="rept">Del mensaje a la venta</div>
                <div className="repd">Embudo del periodo</div>
                {reports.embudo.map((f, i) => (
                  <div key={f.name} className="frow">
                    <div className="ftop"><span>{f.name}</span><span className="fpct">{f.value} · {f.pct}%</span></div>
                    <div className="ftrack">
                      <div className="ffill" style={{ width: `${f.pct}%`, background: `color-mix(in oklab, var(--acc) ${100 - i * 16}%, #07222E)` }} />
                    </div>
                  </div>
                ))}
              </div>

              <div className="chcard">
                <div className="rept">Hallazgos del periodo</div>
                <div className="repd">Los números que justifican el bot</div>
                <div style={{ marginTop: 4 }}>
                  {reports.hallazgos.map((h, i) => (
                    <div key={h.text} className="insrow" style={i === reports.hallazgos.length - 1 ? { borderBottom: 0 } : undefined}>
                      <span className="insn">{h.value}</span>
                      <span className="insd">{h.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', padding: '14px 22px 18px' }}>
              <div className="pane" style={{ flex: 1 }}>
                <div className="cnote" style={{ margin: 'auto', border: 0 }}>{loading.crm ? 'Calculando métricas…' : 'No se pudieron cargar los reportes.'}</div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ─────────────── Base de conocimiento ─────────────── */}
      {page === 'kb' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">AquaDemo · Conocimiento</div>
              <h1 className="ttl">Base de conocimiento</h1>
              <p className="sub">Lo que el bot sabe responder. {kb?.total ?? '—'} documentos · {kb?.chunks ?? '—'} fragmentos indexados · se actualiza sin tocar código.</p>
            </div>
            <button className="primb" onClick={() => setModal('doc')}>＋ Agregar documento</button>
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
                      <span className={`bdg ${d.chunkCount > 0 ? 'okb' : 'warn'}`}>{d.chunkCount > 0 ? 'Indexado' : 'Sin indexar'}</span>
                      <span className="ctime">{relative(d.actualizadoEn || d.creadoEn)}</span>
                    </div>
                  </div>
                ))}
                {(!kb || kbDocs.length === 0) && (
                  <ListState loaded={!!kb} loading={loading.kb} empty="Aún no hay documentos." retryHint="No se pudo cargar la base de conocimiento." />
                )}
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
                    <span className="ltel">{doc.chunkCount} fragmentos · actualizado {relative(doc.actualizadoEn || doc.creadoEn)}</span>
                  </div>
                </div>
              ) : (
                <div className="cnote" style={{ margin: 'auto', border: 0 }}>
                  {!kb ? (loading.kb ? 'Cargando documentos…' : 'No se pudo cargar la base de conocimiento.') : 'Selecciona un documento para ver su contenido.'}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ─────────────── Canales ─────────────── */}
      {page === 'ch' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">AquaDemo · Canales</div>
              <h1 className="ttl">Canales</h1>
              <p className="sub">Un mismo bot y una sola bandeja para todos los lugares donde ya te escriben.</p>
            </div>
          </div>
          <div className="chmain">
            <div className="chcol">
              <ChannelCard ic="WA" name="WhatsApp Business" desc="Se habilita con número verificado" on={chOn.whatsapp} toggle={() => setChOn((s) => ({ ...s, whatsapp: !s.whatsapp }))} />
              <ChannelCard ic="FB" name="Facebook Messenger" desc="Conecta tu página cuando esté listo" on={chOn.facebook} toggle={() => setChOn((s) => ({ ...s, facebook: !s.facebook }))} />
              <ChannelCard ic="IG" name="Instagram DM" desc="Conecta tu cuenta cuando esté listo" on={chOn.instagram} toggle={() => setChOn((s) => ({ ...s, instagram: !s.instagram }))} />
              <ChannelCard ic="‹/›" name="Widget web" desc="La cajita instalada en la landing" on={chOn.web} toggle={() => setChOn((s) => ({ ...s, web: !s.web }))} snip={'<scr' + 'ipt src="https://aquademo.mx/embed.js" async></scr' + 'ipt>'} />
              <p className="cnote" style={{ borderTop: 0, textAlign: 'left' }}>
                Los interruptores de esta página son de demostración: no se guardan en el servidor.
              </p>
            </div>
            <div className="pane">
              <div className="phead">Así se ve la cajita en tu página</div>
              <div className="prevb">
                <div style={{ width: 'min(340px, 100%)', height: 480, maxWidth: '100%' }}>
                  <WidgetPreview name={settings?.botName ?? 'AquaDemo'} greeting={settings?.greeting ?? ''} />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ─────────────── Configuración del bot ─────────────── */}
      {page === 'cfg' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">AquaDemo · Configuración</div>
              <h1 className="ttl">Configuración del bot</h1>
              <p className="sub">Nombre, tono y reglas del asistente. Los cambios se ven al instante en la vista previa.</p>
            </div>
            <button className="ghost" disabled={busy || !settings} onClick={() => settings && saveSettings(settings)}>
              {busy ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </div>
          {settings ? (
            <div className="chmain">
              <div className="chcol">
                <div className="chcard">
                  <div className="chname">Identidad</div>
                  <span className="fld">Nombre del asistente</span>
                  <input className="cin w100 bbox" value={settings.botName} onChange={(e) => setSettings({ ...settings, botName: e.target.value })} />
                  <span className="fld">Saludo inicial</span>
                  <input className="cin w100 bbox" value={settings.greeting} onChange={(e) => setSettings({ ...settings, greeting: e.target.value })} />
                  <span className="fld">Tono de conversación</span>
                  <div className="seg">
                    {TONES.map((t) => (
                      <span key={t.k} className={settings.tone === t.k ? 'sgb sgon' : 'sgb'} onClick={() => setSettings({ ...settings, tone: t.k })}>{t.lbl}</span>
                    ))}
                  </div>
                </div>

                <div className="chcard">
                  <div className="chname">Comportamiento</div>
                  <div style={{ marginTop: 6 }}>
                    {CFG_SWITCHES.map((s) => (
                      <div key={s.k} className="swrow">
                        <div className="swt"><div className="swn">{s.n}</div><div className="swd">{s.d}</div></div>
                        <span
                          className={settings[s.k] ? 'sw on' : 'sw'}
                          onClick={() => setSettings(toggleBool(settings, s.k))}
                        ><span className="swk" /></span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="chcard">
                  <div className="chname">Precios en el chat</div>
                  {PRICE_RULES.map((p) => (
                    <div key={p.k} className={settings.priceRule === p.k ? 'rrow ron' : 'rrow'} onClick={() => setSettings({ ...settings, priceRule: p.k })}>
                      <span className="rdot2" />
                      <div><div className="swn">{p.n}</div><div className="swd">{p.d}</div></div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pane">
                <div className="phead">Vista previa en vivo</div>
                <div className="prevb">
                  <div style={{ width: 'min(340px, 100%)', height: 480, maxWidth: '100%' }}>
                    <WidgetPreview name={settings.botName} greeting={settings.greeting} />
                  </div>
                </div>
                <div className="cnote">Los cambios se guardan con “Guardar cambios” y sobreviven al recargar.</div>
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, display: 'flex', padding: '14px 22px 18px' }}>
              <div className="pane" style={{ flex: 1 }}>
                <div className="cnote" style={{ margin: 'auto', border: 0 }}>Cargando la configuración…</div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ─────────────── Modales ─────────────── */}
      {modal === 'quote' && (
        <QuoteModal
          clientName={threadName}
          channel={thread?.channel ?? 'web'}
          contextText={contextText}
          busy={busy}
          onClose={() => setModal(null)}
          onSubmit={saveQuote}
        />
      )}

      {modal === 'sched' && (
        <ScheduleModal
          conversations={allItems}
          technicians={technicians}
          initialConversationId={selectedId}
          initialDay={schedDay}
          contextText={contextText}
          markedDays={markedDays}
          busy={busy}
          onClose={() => { setModal(null); setSchedDay(undefined); }}
          onSubmit={saveVisit}
        />
      )}

      {modal === 'equipment' && (
        <EquipmentModal
          conversationId={selectedId}
          clientName={selectedId ? threadName : 'Cliente nuevo'}
          defaultName={lead?.interestName ?? undefined}
          busy={busy}
          onClose={() => setModal(null)}
          onSubmit={saveEquipment}
        />
      )}

      {modal === 'doc' && (
        <KbDocModal busy={busy} onClose={() => setModal(null)} onSubmit={saveDoc} />
      )}
    </div>
  );
}

/** Barras de conversaciones por día. La altura es relativa al día más alto del periodo. */
function Bars({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="bars">
      {data.map((d) => (
        <div key={d.label} className="bar" style={{ height: `${(d.value / max) * 100}%` }} title={`${d.label} · ${d.value} conversaciones`} />
      ))}
    </div>
  );
}

/** Leads por canal. Las barras se normalizan contra el canal más alto, no contra el total. */
function ChannelBreakdown({ data }: { data: { name: string; value: number; color: string }[] }) {
  const max = Math.max(1, ...data.map((c) => c.value));
  const total = data.reduce((sum, c) => sum + c.value, 0);
  return (
    <div className="chcard">
      <div className="rept">Leads por canal</div>
      <div className="repd">{total} leads en el periodo</div>
      <div style={{ marginTop: 8 }}>
        {data.map((c) => (
          <div key={c.name} className="hrow">
            <span className="hl">{c.name}</span>
            <div className="htrack"><div className="hfill" style={{ width: `${(c.value / max) * 100}%`, background: c.color }} /></div>
            <span className="hv">{c.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChannelCard({ ic, name, desc, on, toggle, snip }: { ic: string; name: string; desc: string; on: boolean; toggle: () => void; snip?: string }) {
  return (
    <div className="chcard">
      <div className="chtop">
        <span className="chic">{ic}</span>
        <div style={{ flex: 1, minWidth: 0 }}><div className="chname">{name}</div><div className="chdesc">{desc}</div></div>
        <span className={`bdg ${on ? 'okb' : 'mutb'}`}>{on ? 'Activo' : 'Pausado'}</span>
        <span className={on ? 'sw on' : 'sw'} onClick={toggle}><span className="swk" /></span>
      </div>
      {snip && <div className="snip">{snip}</div>}
    </div>
  );
}
