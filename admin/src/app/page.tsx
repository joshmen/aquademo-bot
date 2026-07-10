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

// Cotizaciones, agenda, mantenimiento, reportes y configuración no tienen endpoint en la API.
// Se muestran como módulos vacíos (ver EmptyModule): sin registros ni KPIs inventados.
const PENDING: Record<'cot' | 'ag' | 'rec' | 'rep' | 'cfg', { kick: string; title: string; sub: string; needs: string }> = {
  cot: { kick: 'Plataforma · Cotizaciones', title: 'Cotizaciones enviadas', sub: 'Aquí vivirán las cotizaciones que el asesor envía a los leads del bot.', needs: 'GET /agent/quotes' },
  ag: { kick: 'Plataforma · Agenda', title: 'Calendario de visitas', sub: 'Aquí vivirán las visitas de instalación y servicio programadas desde los leads.', needs: 'GET /agent/visits' },
  rec: { kick: 'Plataforma · Mantenimiento', title: 'Recordatorios de mantenimiento', sub: 'Aquí vivirán los equipos instalados y su próximo cambio de filtros.', needs: 'GET /agent/equipment' },
  rep: { kick: 'Plataforma · Reportes', title: 'Métricas del bot', sub: 'Aquí vivirán las métricas agregadas de conversaciones, leads y conversión.', needs: 'GET /agent/reports' },
  cfg: { kick: 'Plataforma · Configuración', title: 'Configuración del bot', sub: 'Nombre, tono y reglas del asistente. Hoy se definen en la API, no desde este panel.', needs: 'GET/PUT /agent/settings' },
};

function Drop({ size = 20, fill = 'var(--acc)' }: { size?: number; fill?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24"><path d="M12 2C12 2 5 10.2 5 15a7 7 0 0 0 14 0C19 10.2 12 2 12 2Z" style={{ fill }}></path></svg>;
}
function relative(value: string | null) { if (!value) return ''; const d = new Date(value); const min = Math.floor((Date.now() - d.getTime()) / 60000); if (!Number.isFinite(min) || min < 0) return 'ahora'; if (min < 1) return 'ahora'; if (min < 60) return `hace ${min} min`; const hours = Math.floor(min / 60); return hours < 24 ? `hace ${hours} h` : d.toLocaleDateString('es-MX'); }
function channelLabel(channel?: InboxChannel | string | null): ChannelLabel { return channel === 'instagram' ? 'Instagram' : channel === 'facebook' ? 'Facebook' : channel === 'whatsapp' ? 'WhatsApp' : 'Web'; }
function chx(channel?: InboxChannel | string | null) { return CHX[channelLabel(channel)]; }
function initials(name?: string | null, id?: number) { if (name && name.trim()) { const p = name.trim().split(/\s+/); const s = ((p[0]?.[0] ?? '') + (p[1]?.[0] ?? '')).toUpperCase(); if (s) return s; } return `#${String(id ?? '').slice(-1) || '?'}`; }

// status es null cuando la petición nunca llegó a la API (red caída, CORS, túnel abajo).
class ApiError extends Error {
  status: number | null;
  constructor(status: number | null, message: string) { super(message); this.name = 'ApiError'; this.status = status; }
}

async function api<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${CHATBOT_URL}${path}`, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init.headers || {}) } })
    .catch((e) => { throw new ApiError(null, `No se pudo conectar con la API (${CHATBOT_URL}): ${e instanceof Error ? e.message : String(e)}`); });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new ApiError(res.status, (body.trim() || res.statusText || 'Error de la API').slice(0, 240));
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

type Scope = 'list' | 'thread' | 'leads' | 'kb' | 'action';
type AppError = { scope: Scope; status: number | null; message: string };

const SESSION_EXPIRED = 'Tu sesión expiró, vuelve a iniciar sesión';
const SCOPE_LABEL: Record<Scope, string> = {
  list: 'No se pudieron cargar las conversaciones',
  thread: 'No se pudo cargar el hilo',
  leads: 'No se pudieron cargar los leads',
  kb: 'No se pudo cargar la base de conocimiento',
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
  const [error, setError] = useState<AppError | null>(null);
  const [loading, setLoading] = useState({ list: false, thread: false, leads: false, kb: false });

  const tokenRef = useRef<string | null>(null); tokenRef.current = token;
  const selectedRef = useRef<number | null>(null); selectedRef.current = selectedId;
  const tbodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { const saved = window.localStorage.getItem('chatbot-admin-token'); if (saved) setToken(saved); }, []);

  // Un token vencido en localStorage deja de ser una lista vacía silenciosa: se limpia y se pide login.
  const logout = useCallback((reason: string) => {
    window.localStorage.removeItem('chatbot-admin-token');
    tokenRef.current = null;
    setToken(null); setList(null); setThread(null); setLeads(null); setKb(null);
    setSelectedId(null); setError(null); setBusy(false); setLoginError(reason);
  }, []);

  const fail = useCallback((scope: Scope, e: unknown) => {
    const status = e instanceof ApiError ? e.status : null;
    if (status === 401 || status === 403) { logout(SESSION_EXPIRED); return; }
    setError({ scope, status, message: e instanceof Error ? e.message : String(e) });
  }, [logout]);

  const clearScope = useCallback((scope: Scope) => setError((e) => (e && e.scope === scope ? null : e)), []);

  // `tokenRef.current !== t` = la sesión cambió mientras la petición estaba en vuelo:
  // ni se pinta la respuesta del token viejo ni se reporta su error.
  const loadList = useCallback(async () => {
    const t = tokenRef.current; if (!t) return;
    setLoading((s) => ({ ...s, list: true }));
    try { const data = await api<InboxListResponse>(`/agent/conversations?tab=${tab}`, t); if (tokenRef.current !== t) return; setList(data); clearScope('list'); }
    catch (e) { if (tokenRef.current === t) fail('list', e); }
    finally { setLoading((s) => ({ ...s, list: false })); }
  }, [tab, fail, clearScope]);
  const loadThread = useCallback(async (id: number) => {
    const t = tokenRef.current; if (!t) return;
    setLoading((s) => ({ ...s, thread: true }));
    try { const data = await api<ThreadResponse>(`/agent/conversations/${id}`, t); if (tokenRef.current !== t) return; setThread(data); clearScope('thread'); }
    catch (e) { if (tokenRef.current === t) fail('thread', e); }
    finally { setLoading((s) => ({ ...s, thread: false })); }
  }, [fail, clearScope]);
  const loadLeads = useCallback(async () => {
    const t = tokenRef.current; if (!t) return;
    setLoading((s) => ({ ...s, leads: true }));
    try { const data = await api<LeadListResponse>('/agent/leads', t); if (tokenRef.current !== t) return; setLeads(data); clearScope('leads'); }
    catch (e) { if (tokenRef.current === t) fail('leads', e); }
    finally { setLoading((s) => ({ ...s, leads: false })); }
  }, [fail, clearScope]);
  const loadKb = useCallback(async () => {
    const t = tokenRef.current; if (!t) return;
    setLoading((s) => ({ ...s, kb: true }));
    try { const data = await api<KbListResponse>('/agent/kb-documents', t); if (tokenRef.current !== t) return; setKb(data); clearScope('kb'); }
    catch (e) { if (tokenRef.current === t) fail('kb', e); }
    finally { setLoading((s) => ({ ...s, kb: false })); }
  }, [fail, clearScope]);

  const retry = useCallback(() => {
    const scope = error?.scope;
    if (scope === 'list') void loadList();
    else if (scope === 'thread') { const id = selectedRef.current; if (id) void loadThread(id); else setError(null); }
    else if (scope === 'leads') void loadLeads();
    else if (scope === 'kb') void loadKb();
    else setError(null);
  }, [error, loadList, loadThread, loadLeads, loadKb]);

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
  async function take() { if (!token || !selectedId) return; setBusy(true); try { setThread(await api<ThreadResponse>(`/agent/conversations/${selectedId}/take`, token, { method: 'POST' })); clearScope('action'); await loadList(); } catch (e) { fail('action', e); } finally { setBusy(false); } }
  async function send() { if (!token || !selectedId || !message.trim()) return; setBusy(true); try { await api<void>(`/agent/conversations/${selectedId}/messages`, token, { method: 'POST', body: JSON.stringify({ message }) }); setMessage(''); clearScope('action'); await loadThread(selectedId); await loadList(); } catch (e) { fail('action', e); } finally { setBusy(false); } }
  async function close() { if (!token || !selectedId) return; setBusy(true); try { await api<void>(`/agent/conversations/${selectedId}/close`, token, { method: 'POST' }); clearScope('action'); await loadThread(selectedId); await loadList(); } catch (e) { fail('action', e); } finally { setBusy(false); } }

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

      {error && <ErrorBanner error={error} onRetry={retry} onDismiss={() => setError(null)} />}

      {page === 'inbox' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">Plataforma · Bandeja del bot</div>
              <h1 className="ttl">Conversaciones</h1>
              <p className="sub">Todo lo que entra por la landing, Facebook e Instagram, calificado por el bot.</p>
            </div>
            <button className="ghost" disabled={loading.list} onClick={() => void loadList()}>{loading.list ? '↻ Actualizando…' : '↻ Actualizar'}</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">{counts?.waiting ?? list?.kpis?.esperan ?? '—'}</div><div className="kl">Esperan agente</div></div>
            <div className="kpi"><div className="kv">{counts?.active ?? list?.kpis?.activas ?? '—'}</div><div className="kl">Activas</div></div>
            <div className="kpi"><div className="kv">{list?.kpis?.resueltasBotPct ?? '—'}%</div><div className="kl">Resueltas por el bot</div></div>
            <div className="kpi"><div className="kv">{list?.kpis?.hoy ?? '—'}</div><div className="kl">Conversaciones hoy</div></div>
          </div>
          <div className="tabs">
            {TABS.map((t) => (
              <button key={t.key} className={t.key === tab ? 'tab ton' : 'tab'} onClick={() => setTab(t.key)}>{t.label}<span className="tct">{counts ? counts[t.key] : '—'}</span></button>
            ))}
            <span className="tsep"></span>
            <button className={chf === 'all' ? 'tab ton' : 'tab'} onClick={() => setChf('all')}>Todos<span className="tct">{list ? allItems.length : '—'}</span></button>
            {CHFS.map((f) => (
              <button key={f} className={chf === f ? 'tab ton' : 'tab'} onClick={() => setChf(f)}>{f}<span className="tct">{list ? allItems.filter((c) => channelLabel(c.channel) === f).length : '—'}</span></button>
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
                {/* list === null significa "no cargó", no "no hay": nunca se anuncia vacío sin respuesta. */}
                {!list
                  ? <div className="cnote" style={{ borderTop: 0 }}>{loading.list ? 'Cargando conversaciones…' : 'No se pudieron cargar las conversaciones. Usa ↻ Actualizar para reintentar.'}</div>
                  : items.length === 0 && <div className="cnote" style={{ borderTop: 0 }}>Sin conversaciones en esta vista.</div>}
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
                <div className="cnote" style={{ margin: 'auto', border: 0 }}>
                  {!selectedId ? 'Selecciona una conversación para ver el hilo.' : loading.thread ? 'Cargando el hilo…' : 'No se pudo cargar el hilo. Usa ↻ Reintentar.'}
                </div>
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
            <button className="ghost" disabled={loading.leads} onClick={() => void loadLeads()}>{loading.leads ? '↻ Actualizando…' : '↻ Actualizar'}</button>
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
                {!leads
                  ? <div className="cnote" style={{ borderTop: 0 }}>{loading.leads ? 'Cargando leads…' : 'No se pudieron cargar los leads. Usa ↻ Actualizar para reintentar.'}</div>
                  : leads.items.length === 0 && <div className="cnote" style={{ borderTop: 0 }}>Aún no hay leads capturados.</div>}
              </div>
            </div>
          </div>
        </>
      )}

      {page === 'cot' && <EmptyModule {...PENDING.cot} />}

      {page === 'ag' && <EmptyModule {...PENDING.ag} />}

      {page === 'rec' && <EmptyModule {...PENDING.rec} />}

      {page === 'rep' && <EmptyModule {...PENDING.rep} />}

      {page === 'kb' && (
        <>
          <div className="hdr">
            <div>
              <div className="kick">Plataforma · Conocimiento</div>
              <h1 className="ttl">Base de conocimiento</h1>
              <p className="sub">Lo que el bot sabe responder. {kb?.total ?? '—'} documentos · {kb?.chunks ?? '—'} fragmentos indexados · se actualiza sin tocar código.</p>
            </div>
            <button className="ghost" disabled={loading.kb} onClick={() => void loadKb()}>{loading.kb ? '↻ Actualizando…' : '↻ Actualizar'}</button>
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
                {!kb
                  ? <div className="cnote" style={{ borderTop: 0 }}>{loading.kb ? 'Cargando documentos…' : 'No se pudo cargar la base de conocimiento. Usa ↻ Actualizar para reintentar.'}</div>
                  : kbDocs.length === 0 && <div className="cnote" style={{ borderTop: 0 }}>Aún no hay documentos en la base de conocimiento.</div>}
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
                <div className="cnote" style={{ margin: 'auto', border: 0 }}>
                  {!kb ? (loading.kb ? 'Cargando documentos…' : 'No se pudo cargar la base de conocimiento.') : 'Selecciona un documento para ver su contenido.'}
                </div>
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
              <div className="prevb"><div style={{ width: 'min(340px, 100%)', height: 480, maxWidth: '100%' }}><WidgetPreview /></div></div>
            </div>
          </div>
        </>
      )}

      {page === 'cfg' && <EmptyModule {...PENDING.cfg} />}

    </div>
  );
}

// Módulo sin endpoint en la API: estado vacío honesto, sin registros ni KPIs inventados.
function EmptyModule({ kick, title, sub, needs }: { kick: string; title: string; sub: string; needs: string }) {
  return (
    <>
      <div className="hdr">
        <div>
          <div className="kick">{kick}</div>
          <h1 className="ttl">{title}</h1>
          <p className="sub">{sub}</p>
        </div>
      </div>
      <div style={{ flex: 1, display: 'flex', padding: '14px 22px 18px', minHeight: 0 }}>
        <div className="pane" style={{ flex: 1 }}>
          <div className="phead">Sin datos todavía</div>
          <div className="cnote" style={{ margin: 'auto', border: 0, display: 'grid', gap: 8 }}>
            <span>Sin datos todavía</span>
            <span>Este módulo requiere endpoint: <span className="qmono">{needs}</span></span>
          </div>
        </div>
      </div>
    </>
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
