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
const TABS: { key: InboxTab; label: string }[] = [{ key: 'waiting', label: 'Esperan agente' }, { key: 'active', label: 'Activas' }, { key: 'all', label: 'Todas' }, { key: 'closed', label: 'Cerradas' }];
const NAV: { key: AdminPageKey; label: string }[] = [{ key: 'inbox', label: 'Bandeja' }, { key: 'leads', label: 'Leads' }, { key: 'kb', label: 'Base de conocimiento' }, { key: 'channels', label: 'Canales' }];
const DEMO_LEADS = [
  { name: 'María G.', tel: '667 512 4821', tipo: 'Casa', interes: 'Dejar garrafones', sug: 'Bajo tarja / ósmosis', ch: 'Web', status: 'Caliente', cls: 'warn', time: 'hace 2 min' },
  { name: 'Daniel R.', tel: '667 208 1177', tipo: 'Negocio', interes: 'Plan oficina', sug: 'Plan por consumo', ch: 'Facebook', status: 'En seguimiento', cls: 'bot', time: 'hace 18 min' },
  { name: 'Laura M.', tel: 'sin teléfono aún', tipo: 'Consultorio', interes: 'Mantenimiento', sug: 'Servicio $850–$1,800', ch: 'Instagram', status: 'Calificando', cls: 'bot', time: 'hace 31 min' },
  { name: 'Roberto S.', tel: '667 981 2044', tipo: 'Casa', interes: 'Ósmosis inversa', sug: 'Ósmosis $9,400', ch: 'Web', status: 'Cotizado', cls: 'active', time: 'ayer' },
  { name: 'Carmen V.', tel: '667 445 8810', tipo: 'Oficina', interes: 'Dejar garrafones', sug: '5 etapas + plan', ch: 'Web', status: 'Caliente', cls: 'warn', time: 'ayer' },
  { name: 'Visitante #148', tel: 'sin contacto', tipo: '—', interes: 'Precio ósmosis', sug: '—', ch: 'Web', status: 'Frío', cls: 'closed', time: 'ayer' },
];
const KB = [
  { title: 'Identidad y alcance del asistente', cat: 'system', upd: 'hace 2 h', meta: '2 fragmentos · actualizado hace 2 h', body: 'AquaDemo es una demo white-label para negocios de venta, instalación y mantenimiento de purificadores de agua. El asistente atiende prospectos de casa, oficina o negocio; explica opciones, califica la necesidad, captura datos para cotización y ofrece pasar con un asesor humano.\n\nNo debe mencionar marcas o temas ajenos al negocio. Si el usuario se sale del tema, redirige con amabilidad a cotización, instalación, mantenimiento o asesor.' },
  { title: 'Equipos y productos principales', cat: 'product', upd: 'hace 2 h', meta: '5 fragmentos · actualizado hace 2 h', body: '1. Purificador 5 etapas: recomendado para casa u oficina pequeña.\n2. Ósmosis inversa: mayor filtración; lo común para dejar de comprar garrafones.\n3. Agua alcalina: opción adicional con perfil alcalino.\n4. Luz ultravioleta UV: capa extra de seguridad microbiológica.\n5. Mantenimiento y cambio de filtros: servicio recurrente.' },
  { title: 'Rangos de precio y cotización', cat: 'pricing', upd: 'hace 5 h', meta: '6 fragmentos · actualizado hace 5 h', body: 'Rangos demo en MXN:\n· 5 etapas casa/oficina: $4,900–$7,900 instalado\n· Ósmosis inversa residencial: $7,900–$12,900 instalado\n· Complemento alcalino o UV: +$2,500–$5,500\n· Mantenimiento / cambio de filtros: $900–$1,800 por servicio\n\nRespuesta recomendada: dar rango, aclarar que el asesor confirma, y pedir tipo de lugar, zona, consumo y teléfono.' },
  { title: 'Instalación y agenda', cat: 'service', upd: 'ayer', meta: '3 fragmentos · actualizado ayer', body: 'La instalación la realiza un técnico capacitado. Para agendar: nombre, teléfono, zona, tipo de lugar, equipo de interés y horario preferido. La visita incluye revisión del punto de instalación, espacio, toma de agua y presión.' },
  { title: 'Pagos, garantía y confianza', cat: 'faq', upd: 'ayer', meta: '3 fragmentos · actualizado ayer', body: 'Pago demo: tarjeta, transferencia y efectivo contra confirmación del asesor. Garantía demo contra defectos de fabricación; instalación con garantía limitada de mano de obra. Periodo y condiciones se confirman en cotización.' },
  { title: 'Mantenimiento y cambio de filtros', cat: 'service', upd: 'hace 3 días', meta: '4 fragmentos · actualizado hace 3 días', body: 'Prefiltros / sedimentos / carbón: cada 6–12 meses. Membrana de ósmosis inversa: 18–36 meses. Lámpara UV: alrededor de 12 meses. Recomendar revisión si hay bajo flujo, mal sabor, olor o fuga.' },
  { title: 'Flujo de conversación y captura de lead', cat: 'sales', upd: 'hace 3 días', meta: '4 fragmentos · actualizado hace 3 días', body: 'Objetivo: convertir la conversación en una solicitud lista para cotizar. Datos a capturar: tipo de lugar, necesidad, zona, personas/consumo, nombre, teléfono y horario preferido.' },
  { title: 'Reglas, límites y handoff', cat: 'policy', upd: 'hace 1 sem', meta: '3 fragmentos · actualizado hace 1 semana', body: 'No prometer diagnósticos de salud ni potabilidad absoluta sin análisis. No inventar disponibilidad, stock, promociones ni precios finales. Pasar a asesor cuando pida precio final, quiera comprar/agendar, deje teléfono o requiera análisis técnico.' },
];

function relative(value: string | null) { if (!value) return ''; const d = new Date(value); const min = Math.floor((Date.now() - d.getTime()) / 60000); if (!Number.isFinite(min) || min < 0) return ''; if (min < 1) return 'ahora'; if (min < 60) return `hace ${min} min`; const hours = Math.floor(min / 60); return hours < 24 ? `hace ${hours} h` : d.toLocaleDateString('es-MX'); }
function channelLabel(channel?: InboxChannel | string | null) { return channel === 'instagram' ? 'Instagram' : channel === 'facebook' ? 'Facebook' : channel === 'whatsapp' ? 'WhatsApp' : 'Web'; }
function statusLabel(s?: InboxStatus) { return s === 'waiting' ? 'Espera asesor' : s === 'active' ? 'En vivo' : s === 'closed' ? 'Cerrada' : 'Con el bot'; }
async function api<T>(path: string, token: string, init: RequestInit = {}): Promise<T> { const res = await fetch(`${CHATBOT_URL}${path}`, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init.headers || {}) } }); if (!res.ok) throw new Error(`${res.status} ${await res.text()}`); if (res.status === 204) return undefined as T; return res.json() as Promise<T>; }

function Kpis({ list }: { list: InboxListResponse | null }) { return <div className="kpis"><div className="kpi"><strong>{list?.kpis?.hoy ?? '—'}</strong><span>Conversaciones hoy</span></div><div className="kpi"><strong>{list?.kpis?.esperan ?? '—'}</strong><span>Esperan agente</span></div><div className="kpi"><strong>{list?.kpis?.activas ?? '—'}</strong><span>Activas</span></div><div className="kpi"><strong>{list?.kpis?.resueltasBotPct ?? '—'}%</strong><span>Resueltas bot</span></div></div>; }

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null); const [email, setEmail] = useState('admin@example.com'); const [password, setPassword] = useState(''); const [loginError, setLoginError] = useState<string | null>(null);
  const [page, setPage] = useState<AdminPageKey>('inbox'); const [tab, setTab] = useState<InboxTab>('waiting'); const [list, setList] = useState<InboxListResponse | null>(null); const [selectedId, setSelectedId] = useState<number | null>(null); const [thread, setThread] = useState<ThreadResponse | null>(null); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false); const [status, setStatus] = useState('Desconectado'); const [kbSel, setKbSel] = useState(0); const [channels, setChannels] = useState({ web: true, facebook: true, instagram: true });
  const tokenRef = useRef<string | null>(null); tokenRef.current = token; const selectedRef = useRef<number | null>(null); selectedRef.current = selectedId;
  useEffect(() => { const saved = window.localStorage.getItem('chatbot-admin-token'); if (saved) setToken(saved); }, []);
  const loadList = useCallback(async () => { if (!tokenRef.current) return; setList(await api<InboxListResponse>(`/agent/conversations?tab=${tab}`, tokenRef.current)); }, [tab]);
  const loadThread = useCallback(async (id: number) => { if (!tokenRef.current) return; setThread(await api<ThreadResponse>(`/agent/conversations/${id}`, tokenRef.current)); }, []);
  useEffect(() => { void loadList(); }, [loadList, token]); useEffect(() => { if (selectedId) void loadThread(selectedId); else setThread(null); }, [selectedId, loadThread]);
  useEffect(() => { if (!token) return; const conn = new signalR.HubConnectionBuilder().withUrl(`${CHATBOT_URL}/hubs/inbox`, { accessTokenFactory: () => tokenRef.current || '' }).withAutomaticReconnect().build(); const refresh = (payload?: { conversationId?: number }) => { void loadList(); const openId = selectedRef.current; if (openId && (!payload?.conversationId || payload.conversationId === openId)) void loadThread(openId); }; conn.on('InboxWaiting', refresh); conn.on('InboxActivity', refresh); conn.on('VisitorMessage', refresh); conn.on('InboxTaken', refresh); conn.on('InboxClosed', refresh); conn.onreconnecting(() => setStatus('Reconectando')); conn.onreconnected(() => setStatus('Conectado')); conn.start().then(() => setStatus('Conectado')).catch(() => setStatus('Polling')); const poll = window.setInterval(refresh, 15000); return () => { window.clearInterval(poll); conn.stop().catch(() => {}); }; }, [token, loadList, loadThread]);
  const selectedItem = useMemo(() => list?.items.find((x) => x.id === selectedId) || null, [list, selectedId]);
  async function login(e: React.FormEvent) { e.preventDefault(); setLoginError(null); const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) }); if (!res.ok) { setLoginError('Credenciales inválidas'); return; } const data = await res.json(); window.localStorage.setItem('chatbot-admin-token', data.token); setToken(data.token); }
  async function take() { if (!token || !selectedId) return; setBusy(true); try { setThread(await api<ThreadResponse>(`/agent/conversations/${selectedId}/take`, token, { method: 'POST' })); await loadList(); } finally { setBusy(false); } }
  async function send() { if (!token || !selectedId || !message.trim()) return; setBusy(true); try { await api<void>(`/agent/conversations/${selectedId}/messages`, token, { method: 'POST', body: JSON.stringify({ message }) }); setMessage(''); await loadThread(selectedId); await loadList(); } finally { setBusy(false); } }
  async function close() { if (!token || !selectedId) return; setBusy(true); try { await api<void>(`/agent/conversations/${selectedId}/close`, token, { method: 'POST' }); await loadThread(selectedId); await loadList(); } finally { setBusy(false); } }
  if (!token) return <main className="login"><form className="card" onSubmit={login}><div className="brand"><div className="logo">AQ</div><div className="brandText"><strong>AquaDemo</strong><span>Backoffice</span></div></div><h1>Inicia sesión</h1><p className="muted">Acceso temporal para revisar leads, conversaciones, conocimiento y canales.</p>{loginError && <p className="error">{loginError}</p>}<label className="field">Email<input value={email} onChange={(e) => setEmail(e.target.value)} /></label><label className="field">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label><button className="btn primary" type="submit">Entrar</button><p className="loginHint">Demo operativa: conversa desde el panel y verifica el mensaje en el widget del visitante.</p></form></main>;
  const title = page === 'inbox' ? 'Conversaciones' : page === 'leads' ? 'Leads' : page === 'kb' ? 'Base de conocimiento' : 'Canales';
  const subtitle = page === 'inbox' ? 'Todo lo que entra por la landing, Facebook e Instagram, calificado por el bot.' : page === 'leads' ? 'Prospectos calificados por el bot, listos para cotizar.' : page === 'kb' ? 'Lo que el bot sabe responder. Documentos indexados sin tocar código.' : 'Un mismo bot y una sola bandeja para todos los canales donde preguntan.';
  return (
    <div className="app">
        <div className="top">
          <div className="tin">
            <span className="logo">
              <svg width="20" height="20" viewBox="0 0 24 24"><path d="M12 2C12 2 5 10.2 5 15a7 7 0 0 0 14 0C19 10.2 12 2 12 2Z" style={{ fill: 'var(--accent)' }}></path></svg>
              <span>AquaDemo</span>
              <span className="bo">Backoffice</span>
            </span>
            <nav className="tnav">
              {NAV.map((n) => (
                <button key={n.key} className={`tlink ${page === n.key ? 'tact' : ''}`} onClick={() => setPage(n.key)}>
                  {n.label}
                </button>
              ))}
            </nav>
            <a className="uchip" href="/" style={{ color: 'rgba(255,255,255,.7)' }}>← Landing</a>
            <span className="uchip"><span className="gdot"></span>Bot activo</span>
            <span className="uav">CA</span>
          </div>
        </div>
        <div className="hdr">
          <div>
            <div className="kick">Plataforma · {title}</div>
            <h1 className="ttl">{title}</h1>
            <p className="sub">{subtitle}</p>
          </div>
          <button className="ghost" onClick={() => void loadList()}>↻ Actualizar</button>
        </div>
      <section className="main">
        <section className="content">
          {page === 'inbox' && ( 
            <>
              <Kpis list={list} />
              <section className="workspace">
                <aside className="panel">
                  <div className="panelHeader">
                    <h2>Conversaciones</h2>
                    <span className="muted">{list?.items.length ?? 0} visibles</span>
                  </div>
                  <nav className="tabs">
                    {TABS.map((t) => (
                      <button key={t.key} className={`tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
                        {t.label}
                        <span className="count">{list?.counts?.[t.key] ?? 0}</span>
                      </button>
                    ))}
                  </nav>
                </aside>
                <section className="panel thread">
                  {selectedId ? (
                    <>
                      <div className="threadHead">
                        <div>
                          <h2>{selectedItem?.visitorName || `Conversación #${selectedId}`}</h2>
                          <p className="muted">
                            <span className="channelBadge">{channelLabel(thread?.channel || selectedItem?.channel)}</span> {thread?.visitorEmail || selectedItem?.originPage || thread?.publicId}
                          </p>
                        </div>
                        <div className="threadActions">
                          <button className="btn" disabled={busy || thread?.taken} onClick={take}>✋ Tomar</button>
                          <button className="btn danger" disabled={busy || thread?.status === 'closed'} onClick={close}>Cerrar</button>
                        </div>
                      </div>
                      <div className="messages">
                        {thread?.lead && (
                          <div className="msg system">
                            <strong>Lead capturado</strong>
                            <br />
                            {thread.lead.name || 'Sin nombre'} · {thread.lead.email || 'sin email'} · {thread.lead.phone || 'sin teléfono'}
                            <br />
                            {thread.lead.reason}
                          </div>
                        )}
                        {thread?.messages.map((m) => (
                          <div key={m.id} className={`msg ${m.role}`}>
                            <div className="muted">{m.role} · {relative(m.creadoEn)}</div>
                            {m.content}
                          </div>
                        ))}
                        {!thread && <div className="empty">Cargando hilo…</div>}
                      </div>
                      <div className="composer">
                        <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Responder como agente…" onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void send(); }} />
                        <button className="btn primary" disabled={busy || !message.trim()} onClick={send}>Enviar</button>
                      </div>
                    </>
                  ) : (
                    <div className="empty">Selecciona una conversación para ver el hilo.</div>
                  )}
                </section>
              </section>
            </>
          )}
          {page === 'leads' && ( 
            <>
              <div className="kpis">
                <div className="kpi"><strong>6</strong><span>Esta semana</span></div>
                <div className="kpi"><strong>2</strong><span>Calientes</span></div>
                <div className="kpi"><strong>2</strong><span>En seguimiento</span></div>
                <div className="kpi"><strong>1</strong><span>Cotizado</span></div>
              </div>
              <section className="panel full">
                <div className="leadGrid leadHead">
                  <span>Lead</span>
                  <span>Tipo</span>
                  <span>Interés</span>
                  <span>Sugerido</span>
                  <span>Canal</span>
                  <span>Estado</span>
                  <span>Recibido</span>
                </div>
                <div className="list">
                  {DEMO_LEADS.map((l) => (
                    <div key={`${l.name}-${l.tel}`} className="leadGrid leadRow">
                      <div><strong>{l.name}</strong><div className="meta">{l.tel}</div></div>
                      <span>{l.tipo}</span>
                      <span>{l.interes}</span>
                      <span>{l.sug}</span>
                      <span className="channelBadge">{l.ch}</span>
                      <span className={`pill ${l.cls}`}>{l.status}</span>
                      <span className="meta">{l.time}</span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
          {page === 'kb' && ( 
            <section className="kbLayout">
              <aside className="panel">
                <div className="panelHeader">
                  <h2>Documentos</h2>
                  <button className="btn">+ Agregar</button>
                </div>
                <div className="list">
                  {KB.map((d, i) => (
                    <button key={d.title} className={`kbrow ${kbSel === i ? 'active' : ''}`} onClick={() => setKbSel(i)}>
                      <strong>{d.title}</strong>
                      <div className="kbMeta">
                        <span className="channelBadge">{d.cat}</span>
                        <span className="leadBadge">Indexado</span>
                        <span className="meta">{d.upd}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </aside>
              <article className="panel kdoc">
                <div className="panelHeader">
                  <h2>Contenido</h2>
                  <span className="channelBadge">{KB[kbSel].cat}</span>
                </div>
                <div className="docBody">
                  <h2>{KB[kbSel].title}</h2>
                  <p>{KB[kbSel].body}</p>
                  <div className="docMeta">
                    <span className="leadBadge">Indexado</span>
                    <span className="meta">{KB[kbSel].meta}</span>
                  </div>
                </div>
              </article>
            </section>
          )}
          {page === 'channels' && ( 
            <section className="channelsLayout">
              <div className="channelCards">
                <ChannelCard ic="‹/›" name="Widget web" desc="Instalado en la landing demo" active={channels.web} toggle={() => setChannels((s) => ({ ...s, web: !s.web }))} snip={'<script src="https://aquademo.mx/embed.js" async></script>'} />
                <ChannelCard ic="FB" name="Facebook Messenger" desc="Página conectada: AquaDemo MX" active={channels.facebook} toggle={() => setChannels((s) => ({ ...s, facebook: !s.facebook }))} />
                <ChannelCard ic="IG" name="Instagram DM" desc="@aquademo.mx" active={channels.instagram} toggle={() => setChannels((s) => ({ ...s, instagram: !s.instagram }))} />
                <ChannelCard ic="WA" name="WhatsApp Business" desc="Se habilita con número verificado" active={false} disabled />
              </div>
              <div className="panel preview">
                <div className="panelHeader">
                  <h2>Así se ve la cajita en tu página</h2>
                </div>
                <div className="previewBody">
                  <img src="/demo-assets/renovacion/extra/backoffice-live.png" alt="Preview del widget y backoffice" />
                </div>
              </div>
            </section>
          )}
        </section>
      </section>
    </div>
  );

}

function ChannelCard({ ic, name, desc, active, disabled, toggle, snip }: { ic: string; name: string; desc: string; active: boolean; disabled?: boolean; toggle?: () => void; snip?: string }) { return <div className="channelCard"><div className="chTop"><span className="chIcon">{ic}</span><div><strong>{name}</strong><p>{desc}</p></div><span className={`pill ${disabled ? 'closed' : active ? 'active' : 'closed'}`}>{disabled ? 'Próximamente' : active ? 'Conectado' : 'Pausado'}</span><button disabled={disabled} className={`switch ${active ? 'on' : ''}`} onClick={toggle} aria-label={`Toggle ${name}`}><span /></button></div>{snip && <pre>{snip}</pre>}</div>; }
