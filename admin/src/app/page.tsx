'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';

type InboxStatus = 'waiting' | 'bot' | 'active' | 'closed';
type InboxRole = 'visitor' | 'bot' | 'agent' | 'system';
type InboxTab = 'waiting' | 'active' | 'all' | 'closed';
type InboxChannel = 'web' | 'whatsapp' | 'facebook' | 'instagram';
type AdminPageKey = 'inbox' | 'leads' | 'kb' | 'channels';

type InboxItem = { id: number; publicId: string; status: InboxStatus; channel: InboxChannel; visitorName: string | null; originPage: string | null; unreadForAgent: number; lastMessage: string | null; lastVisitorAt: string | null; creadoEn: string; hasLead: boolean; };
type InboxListResponse = { items: InboxItem[]; counts: Record<InboxTab, number>; kpis: { hoy: number; esperan: number; activas: number; resueltasBotPct: number }; };
type ThreadMessage = { id: number; role: InboxRole; content: string; creadoEn: string; confidence: number | null; agentId: string | null };
type ThreadResponse = { id: number; publicId: string; status: InboxStatus; channel: InboxChannel; taken: boolean; assignedAgentId: string | null; visitorName: string | null; visitorEmail: string | null; originPage: string | null; messages: ThreadMessage[]; lead: { name: string | null; email: string | null; phone: string | null; reason: string | null; consent: boolean } | null; };

const CHATBOT_URL = (process.env.NEXT_PUBLIC_CHATBOT_URL || 'http://localhost:1054').replace(/\/+$/, '');
const LANDING_URL = (process.env.NEXT_PUBLIC_LANDING_URL || 'http://localhost:1084').replace(/\/+$/, '');

const TABS: { key: InboxTab; label: string }[] = [{ key: 'waiting', label: 'Esperan agente' }, { key: 'active', label: 'Activas' }, { key: 'all', label: 'Todas' }, { key: 'closed', label: 'Cerradas' }];
const NAV: { key: AdminPageKey; label: string }[] = [{ key: 'inbox', label: 'Bandeja' }, { key: 'leads', label: 'Leads' }, { key: 'kb', label: 'Base de conocimiento' }, { key: 'channels', label: 'Canales' }];

const LEADS = [
  { name: 'María G.', tel: '667 512 4821', tipo: 'Casa', interes: 'Dejar garrafones', sug: 'Bajo tarja / ósmosis', ch: 'Web', bcls: 'warn', blbl: 'Caliente', time: 'hace 2 min' },
  { name: 'Daniel R.', tel: '667 208 1177', tipo: 'Negocio', interes: 'Plan oficina', sug: 'Plan por consumo', ch: 'Facebook', bcls: 'infb', blbl: 'En seguimiento', time: 'hace 18 min' },
  { name: 'Laura M.', tel: 'sin teléfono aún', tipo: 'Consultorio', interes: 'Mantenimiento', sug: 'Servicio $850–$1,800', ch: 'Instagram', bcls: 'infb', blbl: 'Calificando', time: 'hace 31 min' },
  { name: 'Roberto S.', tel: '667 981 2044', tipo: 'Casa', interes: 'Ósmosis inversa', sug: 'Ósmosis $9,400', ch: 'Web', bcls: 'okb', blbl: 'Cotizado', time: 'ayer' },
  { name: 'Carmen V.', tel: '667 445 8810', tipo: 'Oficina', interes: 'Dejar garrafones', sug: '5 etapas + plan', ch: 'Web', bcls: 'warn', blbl: 'Caliente', time: 'ayer' },
  { name: 'Visitante #148', tel: 'sin contacto', tipo: '—', interes: 'Precio ósmosis', sug: '—', ch: 'Web', bcls: 'mutb', blbl: 'Frío', time: 'ayer' },
];

const KB = [
  { title: 'Identidad y alcance del asistente', cat: 'system', upd: 'hace 2 h', meta: '2 fragmentos · actualizado hace 2 h', body: 'AquaDemo es una demo white-label para negocios de venta, instalación y mantenimiento de purificadores de agua. El asistente atiende prospectos de casa, oficina o negocio; explica opciones, califica la necesidad, captura datos para cotización y ofrece pasar con un asesor humano.\n\nNo debe mencionar marcas o temas ajenos al negocio. Si el usuario se sale del tema, redirige con amabilidad a cotización, instalación, mantenimiento o asesor.' },
  { title: 'Equipos y productos principales', cat: 'product', upd: 'hace 2 h', meta: '5 fragmentos · actualizado hace 2 h', body: '1. Purificador 5 etapas: recomendado para casa u oficina pequeña. Filtra sedimentos, olores y sabores.\n2. Ósmosis inversa: mayor filtración; lo común para dejar de comprar garrafones.\n3. Agua alcalina: opción adicional con perfil alcalino.\n4. Luz ultravioleta UV: capa extra de seguridad microbiológica.\n5. Mantenimiento y cambio de filtros: servicio recurrente.\n\nRecomendar según uso (casa/oficina/negocio), personas, consumo, zona y si busca compra, instalación, mantenimiento o reemplazo.' },
  { title: 'Rangos de precio y cotización', cat: 'pricing', upd: 'hace 5 h', meta: '6 fragmentos · actualizado hace 5 h', body: 'Rangos demo en MXN (el asesor confirma el precio final):\n\n· 5 etapas casa/oficina: $4,900–$7,900 instalado\n· Ósmosis inversa residencial: $7,900–$12,900 instalado\n· Complemento alcalino o UV: +$2,500–$5,500\n· Mantenimiento / cambio de filtros: $900–$1,800 por servicio\n· Negocio u oficina: se cotiza por personas y consumo\n\nRespuesta recomendada: dar rango, aclarar que el asesor confirma, y pedir tipo de lugar, zona, consumo y teléfono.' },
  { title: 'Instalación y agenda', cat: 'service', upd: 'ayer', meta: '3 fragmentos · actualizado ayer', body: 'La instalación la realiza un técnico capacitado. Para agendar: nombre, teléfono, zona, tipo de lugar, equipo de interés y horario preferido.\n\nLa visita incluye revisión del punto de instalación, espacio, toma de agua y presión. Si el prospecto dice "quiero agendar", "me interesa" o comparte teléfono, confirmar interés y pasar la solicitud a un asesor.' },
  { title: 'Pagos, garantía y confianza', cat: 'faq', upd: 'ayer', meta: '3 fragmentos · actualizado ayer', body: 'Pago demo: tarjeta, transferencia y efectivo contra confirmación del asesor.\n\nGarantía demo: contra defectos de fabricación; la instalación puede tener garantía limitada de mano de obra. Periodo y condiciones se confirman en la cotización.\n\nTransmitir confianza sin inventar certificados: técnicos capacitados, equipos con estándares de calidad y respaldo por garantía.' },
  { title: 'Mantenimiento y cambio de filtros', cat: 'service', upd: 'hace 3 días', meta: '4 fragmentos · actualizado hace 3 días', body: 'Regla general demo:\n\n· Prefiltros / sedimentos / carbón: cada 6–12 meses\n· Membrana de ósmosis inversa: 18–36 meses\n· Lámpara UV: alrededor de 12 meses\n\nRecomendar revisión con técnico si hay bajo flujo, mal sabor, olor o fuga. Para cotizar mantenimiento: tipo de equipo, última fecha de servicio, zona y teléfono.' },
  { title: 'Flujo de conversación y captura de lead', cat: 'sales', upd: 'hace 3 días', meta: '4 fragmentos · actualizado hace 3 días', body: 'Objetivo: convertir la conversación en una solicitud lista para cotizar, con preguntas cortas, una a la vez.\n\nDatos a capturar:\n1. Tipo de lugar (casa, oficina o negocio)\n2. Necesidad (compra, instalación, mantenimiento)\n3. Zona o ciudad\n4. Personas o consumo aproximado\n5. Nombre y teléfono\n6. Horario preferido\n\nCon información suficiente: resumir el lead y ofrecer asesor.' },
  { title: 'Reglas, límites y handoff', cat: 'policy', upd: 'hace 1 sem', meta: '3 fragmentos · actualizado hace 1 semana', body: 'No prometer diagnósticos de salud ni potabilidad absoluta sin análisis. No inventar disponibilidad, stock, promociones ni precios finales.\n\nPasar a asesor cuando: el usuario pide precio final, quiere comprar o agendar, deja teléfono, pregunta por garantía exacta, requiere análisis técnico o muestra molestia.' },
];

const STATUS: Record<InboxStatus, { lbl: string; c: string }> = {
  waiting: { lbl: 'Espera asesor', c: 'warn' },
  bot: { lbl: 'Con el bot', c: 'infb' },
  active: { lbl: 'En vivo', c: 'okb' },
  closed: { lbl: 'Cerrada', c: 'mutb' },
};

function Drop({ size = 20, fill = 'var(--acc)' }: { size?: number; fill?: string }) {
  return <svg width={size} height={size} viewBox="0 0 24 24"><path d="M12 2C12 2 5 10.2 5 15a7 7 0 0 0 14 0C19 10.2 12 2 12 2Z" style={{ fill }}></path></svg>;
}

function relative(value: string | null) { if (!value) return ''; const d = new Date(value); const min = Math.floor((Date.now() - d.getTime()) / 60000); if (!Number.isFinite(min) || min < 0) return 'ahora'; if (min < 1) return 'ahora'; if (min < 60) return `hace ${min} min`; const hours = Math.floor(min / 60); return hours < 24 ? `hace ${hours} h` : d.toLocaleDateString('es-MX'); }
function channelLabel(channel?: InboxChannel | string | null) { return channel === 'instagram' ? 'Instagram' : channel === 'facebook' ? 'Facebook' : channel === 'whatsapp' ? 'WhatsApp' : 'Web'; }
function initials(name?: string | null, id?: number) { if (name && name.trim()) { const p = name.trim().split(/\s+/); const s = ((p[0]?.[0] ?? '') + (p[1]?.[0] ?? '')).toUpperCase(); if (s) return s; } return `#${String(id ?? '').slice(-1) || '?'}`; }
async function api<T>(path: string, token: string, init: RequestInit = {}): Promise<T> { const res = await fetch(`${CHATBOT_URL}${path}`, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init.headers || {}) } }); if (!res.ok) throw new Error(`${res.status} ${await res.text()}`); if (res.status === 204) return undefined as T; return res.json() as Promise<T>; }

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [page, setPage] = useState<AdminPageKey>('inbox');
  const [tab, setTab] = useState<InboxTab>('all');
  const [list, setList] = useState<InboxListResponse | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [thread, setThread] = useState<ThreadResponse | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [kbSel, setKbSel] = useState(0);
  const [chOn, setChOn] = useState({ web: true, facebook: true, instagram: true });

  const tokenRef = useRef<string | null>(null); tokenRef.current = token;
  const selectedRef = useRef<number | null>(null); selectedRef.current = selectedId;
  const tbodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { const saved = window.localStorage.getItem('chatbot-admin-token'); if (saved) setToken(saved); }, []);
  const loadList = useCallback(async () => { if (!tokenRef.current) return; setList(await api<InboxListResponse>(`/agent/conversations?tab=${tab}`, tokenRef.current)); }, [tab]);
  const loadThread = useCallback(async (id: number) => { if (!tokenRef.current) return; setThread(await api<ThreadResponse>(`/agent/conversations/${id}`, tokenRef.current)); }, []);
  useEffect(() => { void loadList(); }, [loadList, token]);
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
  const items = list?.items ?? [];

  // Estado del hilo seleccionado.
  const closed = thread?.status === 'closed';
  const isHuman = !!thread?.taken && !closed;
  const canTake = !!thread && !closed && !thread.taken;
  const canClose = !!thread && !closed;

  return (
    <div className="app">
      <div className="top">
        <div className="tin">
          <span className="logo"><Drop size={20} /><span>AquaDemo</span><span className="bo">Backoffice</span></span>
          <div className="tnav">
            {NAV.map((n) => (
              <span key={n.key} className={page === n.key ? 'tlink tact' : 'tlink'} onClick={() => setPage(n.key)}>{n.label}</span>
            ))}
          </div>
          <a className="uchip" href={LANDING_URL} style={{ color: 'rgba(255,255,255,.7)' }}>← Landing</a>
          <span className="uchip"><span className="gdot"></span>Bot activo</span>
          <span className="uav">CA</span>
        </div>
      </div>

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
          </div>
          <div className="main">
            <div className="pane">
              <div className="phead">Conversaciones</div>
              <div className="list">
                {items.map((c) => {
                  const st = STATUS[c.status]; const human = c.status === 'active';
                  return (
                    <div key={c.id} className={c.id === selectedId ? 'crow sel' : 'crow'} onClick={() => setSelectedId(c.id)}>
                      <span className={human ? 'av hum' : 'av'}>{initials(c.visitorName, c.id)}</span>
                      <div className="cbody">
                        <div className="cname"><span>{c.visitorName || `Conversación #${c.id}`}</span>{c.unreadForAgent > 0 && <span className="unrd">{c.unreadForAgent}</span>}</div>
                        <div className="clast">{c.lastMessage || 'Sin mensajes'}</div>
                        <div className="cmeta"><span className={`bdg ${st.c}`}>{st.lbl}</span><span className="chn">{channelLabel(c.channel)}</span><span className="ctime">{relative(c.lastVisitorAt || c.creadoEn)}</span></div>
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
                    <span className={isHuman ? 'av hum' : 'av'}>{initials(thread.visitorName, thread.id)}</span>
                    <div style={{ minWidth: 0 }}>
                      <div className="cname">{thread.visitorName || `Conversación #${thread.id}`}</div>
                      <div className="fx ac gap6" style={{ marginTop: 4 }}>
                        <span className={`bdg ${STATUS[thread.status].c}`}>{STATUS[thread.status].lbl}</span>
                        <span className="chn">{channelLabel(thread.channel)}</span>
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
                          {showLabel && <span className="mlabel">{m.role === 'bot' ? 'Bot' : 'Asesor · Carlos'}</span>}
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
              <p className="sub">Prospectos calificados por el bot, listos para cotizar. Clic en un lead abre su conversación.</p>
            </div>
            <button className="ghost">Exportar CSV</button>
          </div>
          <div className="kpis">
            <div className="kpi"><div className="kv">6</div><div className="kl">Esta semana</div></div>
            <div className="kpi"><div className="kv">2</div><div className="kl">Calientes</div></div>
            <div className="kpi"><div className="kv">2</div><div className="kl">En seguimiento</div></div>
            <div className="kpi"><div className="kv">1</div><div className="kl">Cotizado</div></div>
          </div>
          <div style={{ flex: 1, display: 'flex', padding: '14px 22px 18px', minHeight: 0 }}>
            <div className="pane" style={{ flex: 1 }}>
              <div className="lgrid lhd2"><span>Lead</span><span>Tipo</span><span>Interés</span><span>Sugerido</span><span>Canal</span><span>Estado</span><span>Recibido</span></div>
              <div className="list">
                {LEADS.map((l) => (
                  <div key={`${l.name}-${l.tel}`} className="lgrid">
                    <div><div className="lname">{l.name}</div><div className="ltel">{l.tel}</div></div>
                    <span className="lcell">{l.tipo}</span>
                    <span className="lcell">{l.interes}</span>
                    <span className="lcell">{l.sug}</span>
                    <span className="chn" style={{ justifySelf: 'start' }}>{l.ch}</span>
                    <span className={`bdg ${l.bcls}`} style={{ justifySelf: 'start' }}>{l.blbl}</span>
                    <span className="ltel">{l.time}</span>
                  </div>
                ))}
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
              <p className="sub">Lo que el bot sabe responder. 8 documentos · 42 fragmentos indexados · se actualiza sin tocar código.</p>
            </div>
            <button className="ghost">+ Agregar documento</button>
          </div>
          <div className="main" style={{ gridTemplateColumns: '340px 1fr' }}>
            <div className="pane">
              <div className="phead">Documentos</div>
              <div className="list">
                {KB.map((d, i) => (
                  <div key={d.title} className={i === kbSel ? 'kbrow sel' : 'kbrow'} onClick={() => setKbSel(i)}>
                    <div className="kbt">{d.title}</div>
                    <div className="kbm"><span className="chn">{d.cat}</span><span className="bdg okb">Indexado</span><span className="ctime">{d.upd}</span></div>
                  </div>
                ))}
              </div>
            </div>
            <div className="pane">
              <div className="phead">Contenido</div>
              <div className="kdoc">
                <span className="chn">{KB[kbSel].cat}</span>
                <h2 className="kttl">{KB[kbSel].title}</h2>
                <div className="kbody">{KB[kbSel].body}</div>
                <div className="kmeta"><span className="bdg okb">Indexado</span><span className="ltel">{KB[kbSel].meta}</span></div>
              </div>
            </div>
          </div>
        </>
      )}

      {page === 'channels' && (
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
              <ChannelCard ic="‹/›" name="Widget web" desc="Instalado en la landing demo" on={chOn.web} onLbl="Activo" toggle={() => setChOn((s) => ({ ...s, web: !s.web }))} snip={'<scr' + 'ipt src="https://aquademo.mx/embed.js" async></scr' + 'ipt>'} />
              <ChannelCard ic="FB" name="Facebook Messenger" desc="Página conectada: AquaDemo MX" on={chOn.facebook} onLbl="Conectado" toggle={() => setChOn((s) => ({ ...s, facebook: !s.facebook }))} />
              <ChannelCard ic="IG" name="Instagram DM" desc="@aquademo.mx" on={chOn.instagram} onLbl="Conectado" toggle={() => setChOn((s) => ({ ...s, instagram: !s.instagram }))} />
              <ChannelCard ic="WA" name="WhatsApp Business" desc="Se habilita con número verificado" fixed />
            </div>
            <div className="pane">
              <div className="phead">Así se ve la cajita en tu página</div>
              <div className="prevb"><div style={{ width: 340, height: 480 }}><WidgetPreview /></div></div>
            </div>
          </div>
        </>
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

// Vista estática del widget (idéntica a Widget Bot) para el preview de Canales.
function WidgetPreview() {
  return (
    <div className="wbx">
      <div className="wbh">
        <div className="wbt">
          <span className="wlogo"><Drop size={20} fill="#fff" /></span>
          <div>
            <div className="wkick">Asistente de cotización</div>
            <div className="wname">AquaDemo</div>
            <div className="wst"><span className="wdot"></span>Respuesta automática activa</div>
          </div>
        </div>
        <div className="wqi"><span className="wq">Precio</span><span className="wq">Zona</span><span className="wq">Agenda</span></div>
      </div>
      <div className="wbody">
        <div className="wrow"><span className="wav"><Drop size={14} fill="#fff" /></span><div className="wm wmb">Hola. Te ayudo a resolver dudas rápidas, entender qué necesitas y dejar tu solicitud lista para cotizar.</div></div>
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
