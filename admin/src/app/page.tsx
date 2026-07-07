'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';

type InboxStatus = 'waiting' | 'bot' | 'active' | 'closed';
type InboxRole = 'visitor' | 'bot' | 'agent' | 'system';
type InboxTab = 'waiting' | 'active' | 'all' | 'closed';
type InboxChannel = 'web' | 'whatsapp' | 'facebook' | 'instagram';

type InboxItem = {
  id: number;
  publicId: string;
  status: InboxStatus;
  channel: InboxChannel;
  visitorName: string | null;
  originPage: string | null;
  unreadForAgent: number;
  lastMessage: string | null;
  lastVisitorAt: string | null;
  creadoEn: string;
  hasLead: boolean;
};

type InboxListResponse = {
  items: InboxItem[];
  counts: Record<InboxTab, number>;
  kpis: { hoy: number; esperan: number; activas: number; resueltasBotPct: number };
};

type ThreadMessage = { id: number; role: InboxRole; content: string; creadoEn: string; confidence: number | null; agentId: string | null };
type ThreadResponse = {
  id: number;
  publicId: string;
  status: InboxStatus;
  channel: InboxChannel;
  taken: boolean;
  assignedAgentId: string | null;
  visitorName: string | null;
  visitorEmail: string | null;
  originPage: string | null;
  messages: ThreadMessage[];
  lead: { name: string | null; email: string | null; phone: string | null; reason: string | null; consent: boolean } | null;
};

const CHATBOT_URL = (process.env.NEXT_PUBLIC_CHATBOT_URL || 'http://localhost:1054').replace(/\/+$/, '');
const TABS: { key: InboxTab; label: string }[] = [
  { key: 'waiting', label: 'Esperan' },
  { key: 'active', label: 'Activas' },
  { key: 'all', label: 'Todas' },
  { key: 'closed', label: 'Cerradas' },
];

function relative(value: string | null) {
  if (!value) return '';
  const d = new Date(value);
  const min = Math.floor((Date.now() - d.getTime()) / 60000);
  if (!Number.isFinite(min) || min < 0) return '';
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  const hours = Math.floor(min / 60);
  return hours < 24 ? `hace ${hours} h` : d.toLocaleDateString('es-MX');
}

function channelLabel(channel?: InboxChannel | null) {
  return channel === 'instagram' ? 'Instagram'
    : channel === 'facebook' ? 'Facebook'
    : channel === 'whatsapp' ? 'WhatsApp'
    : 'Web';
}

async function api<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${CHATBOT_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init.headers || {}) },
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [tab, setTab] = useState<InboxTab>('waiting');
  const [list, setList] = useState<InboxListResponse | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [thread, setThread] = useState<ThreadResponse | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('Desconectado');

  const tokenRef = useRef<string | null>(null);
  tokenRef.current = token;
  const selectedRef = useRef<number | null>(null);
  selectedRef.current = selectedId;

  useEffect(() => {
    const saved = window.localStorage.getItem('chatbot-admin-token');
    if (saved) setToken(saved);
  }, []);

  const loadList = useCallback(async () => {
    if (!tokenRef.current) return;
    setList(await api<InboxListResponse>(`/agent/conversations?tab=${tab}`, tokenRef.current));
  }, [tab]);

  const loadThread = useCallback(async (id: number) => {
    if (!tokenRef.current) return;
    setThread(await api<ThreadResponse>(`/agent/conversations/${id}`, tokenRef.current));
  }, []);

  useEffect(() => { void loadList(); }, [loadList, token]);
  useEffect(() => { if (selectedId) void loadThread(selectedId); else setThread(null); }, [selectedId, loadThread]);

  useEffect(() => {
    if (!token) return;
    const conn = new signalR.HubConnectionBuilder()
      .withUrl(`${CHATBOT_URL}/hubs/inbox`, { accessTokenFactory: () => tokenRef.current || '' })
      .withAutomaticReconnect()
      .build();
    const refresh = (payload?: { conversationId?: number }) => {
      void loadList();
      const openId = selectedRef.current;
      if (openId && (!payload?.conversationId || payload.conversationId === openId)) void loadThread(openId);
    };
    conn.on('InboxWaiting', refresh);
    conn.on('InboxActivity', refresh);
    conn.on('VisitorMessage', refresh);
    conn.on('InboxTaken', refresh);
    conn.on('InboxClosed', refresh);
    conn.onreconnecting(() => setStatus('Reconectando'));
    conn.onreconnected(() => setStatus('Conectado'));
    conn.start().then(() => setStatus('Conectado')).catch(() => setStatus('Polling'));
    const poll = window.setInterval(refresh, 15000);
    return () => { window.clearInterval(poll); conn.stop().catch(() => {}); };
  }, [token, loadList, loadThread]);

  const selectedItem = useMemo(() => list?.items.find((x) => x.id === selectedId) || null, [list, selectedId]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    if (!res.ok) { setLoginError('Credenciales inválidas'); return; }
    const data = await res.json();
    window.localStorage.setItem('chatbot-admin-token', data.token);
    setToken(data.token);
  }

  async function take() {
    if (!token || !selectedId) return;
    setBusy(true);
    try { setThread(await api<ThreadResponse>(`/agent/conversations/${selectedId}/take`, token, { method: 'POST' })); await loadList(); }
    finally { setBusy(false); }
  }

  async function send() {
    if (!token || !selectedId || !message.trim()) return;
    setBusy(true);
    try {
      await api<void>(`/agent/conversations/${selectedId}/messages`, token, { method: 'POST', body: JSON.stringify({ message }) });
      setMessage('');
      await loadThread(selectedId);
      await loadList();
    } finally { setBusy(false); }
  }

  async function close() {
    if (!token || !selectedId) return;
    setBusy(true);
    try { await api<void>(`/agent/conversations/${selectedId}/close`, token, { method: 'POST' }); await loadThread(selectedId); await loadList(); }
    finally { setBusy(false); }
  }

  if (!token) {
    return <main className="login"><form className="card" onSubmit={login}>
      <div className="brand"><div className="logo">CS</div><div className="brandText"><strong>Chatbot Suite</strong><span>Admin standalone</span></div></div>
      <h1>Inicia sesión</h1>
      <p className="muted">Acceso temporal para revisar conversaciones y handoffs.</p>
      {loginError && <p className="error">{loginError}</p>}
      <label className="field">Email<input value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="field">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
      <button className="btn primary" type="submit">Entrar</button>
      <p className="loginHint">Usa las credenciales temporales del túnel. La UI visual está alineada a la referencia fintech tipo Quicken.</p>
    </form></main>;
  }

  return <main className="app">
    <aside className="side">
      <div className="brand"><div className="logo">CS</div><div className="brandText"><strong>Chatbot Suite</strong><span>Operations</span></div></div>
      <nav className="sideNav">
        <button className="sideLink active"><span className="sideDot" />Inbox</button>
        <button className="sideLink"><span className="sideDot" />Leads</button>
        <button className="sideLink"><span className="sideDot" />Knowledge base</button>
        <button className="sideLink"><span className="sideDot" />Settings</button>
      </nav>
      <div className="sideFooter">Túnel temporal activo. Mantén credenciales privadas y apágalo cuando termines de revisar.</div>
    </aside>

    <section className="main">
      <header className="topbar">
        <div><div className="crumb">Admin / Inbox</div><h1>Bandeja de agente</h1></div>
        <div className="topActions"><span className="status">{status}</span><button className="btn" onClick={() => { localStorage.removeItem('chatbot-admin-token'); setToken(null); }}>Salir</button></div>
      </header>

      <section className="content">
        <div className="kpis">
          <div className="kpi"><span>Conversaciones hoy</span><strong>{list?.kpis?.hoy ?? '—'}</strong></div>
          <div className="kpi"><span>Esperan agente</span><strong>{list?.kpis?.esperan ?? '—'}</strong></div>
          <div className="kpi"><span>Activas</span><strong>{list?.kpis?.activas ?? '—'}</strong></div>
          <div className="kpi"><span>Resueltas por bot</span><strong>{list?.kpis?.resueltasBotPct ?? '—'}%</strong></div>
        </div>

        <section className="workspace">
          <aside className="panel">
            <div className="panelHeader"><h2>Conversaciones</h2><span className="muted">{list?.items.length ?? 0} visibles</span></div>
            <nav className="tabs">{TABS.map((t) => <button key={t.key} className={`tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>{t.label}<span className="count">{list?.counts?.[t.key] ?? 0}</span></button>)}</nav>
            <div className="list">{list?.items.map((item) => <button key={item.id} className={`item ${item.id === selectedId ? 'active' : ''}`} onClick={() => setSelectedId(item.id)}>
              <div className="itemTitle"><strong>{item.visitorName || `Conversación #${item.id}`}</strong><span className={`pill ${item.status}`}>{item.status}</span></div>
              <div className="channelRow"><span className={`channelBadge ${item.channel}`}>{channelLabel(item.channel)}</span>{item.hasLead && <span className="leadBadge">Lead</span>}</div>
              <p className="lastMessage">{item.lastMessage || 'Sin mensajes todavía'}</p>
              <div className="row meta"><span className="truncate">{item.originPage || item.publicId}</span><span>{relative(item.lastVisitorAt || item.creadoEn)}</span></div>
            </button>)}{list && list.items.length === 0 && <div className="empty">Sin conversaciones en esta pestaña.</div>}</div>
          </aside>

          <section className="panel thread">{selectedId ? <>
            <div className="threadHead"><div><h2>{selectedItem?.visitorName || `Conversación #${selectedId}`}</h2><p className="muted"><span className={`channelBadge ${thread?.channel || selectedItem?.channel || 'web'}`}>{channelLabel(thread?.channel || selectedItem?.channel)}</span> {thread?.visitorEmail || selectedItem?.originPage || thread?.publicId}</p></div><div className="threadActions"><button className="btn" disabled={busy || thread?.taken} onClick={take}>Tomar</button><button className="btn danger" disabled={busy || thread?.status === 'closed'} onClick={close}>Cerrar</button></div></div>
            <div className="messages">{thread?.lead && <div className="msg system"><strong>Lead</strong><br />{thread.lead.name || 'Sin nombre'} · {thread.lead.email || 'sin email'} · {thread.lead.phone || 'sin teléfono'}<br />{thread.lead.reason}</div>}{thread?.messages.map((m) => <div key={m.id} className={`msg ${m.role}`}><div className="muted">{m.role} · {relative(m.creadoEn)}</div>{m.content}</div>)}{!thread && <div className="empty">Cargando hilo…</div>}</div>
            <div className="composer"><textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Responder como agente…" onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void send(); }} /><button className="btn primary" disabled={busy || !message.trim()} onClick={send}>Enviar</button></div>
          </> : <div className="empty">Selecciona una conversación para ver el hilo.</div>}</section>
        </section>
      </section>
    </section>
  </main>;
}
