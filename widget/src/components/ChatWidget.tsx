'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  startConversation,
  sendMessage,
  subscribeReceive,
  fetchIncomingMessages,
  requestHandoff,
  ChatHttpError,
  type ReceiveEvent,
  type ReceiveSubscription,
} from '@/lib/chatClient';

const BRAND = 'AquaDemo';

// Cierre por inactividad: si no hay mensajes nuevos en este tiempo, se cierra el panel
// y se reinicia la sesion. Cambia solo este numero para ajustar el tiempo.
const INACTIVITY_MS = 2 * 60 * 1000; // 2 minutos

type Role = 'visitor' | 'bot' | 'agent' | 'system';
interface Msg { id: string; role: Role; text: string; }

// Fase del handoff. 'waiting' = la conversacion ya esta en la bandeja del asesor pero
// nadie la ha tomado; 'joined' = un asesor ya escribio. Nunca retrocede.
type Handoff = 'none' | 'waiting' | 'joined';
const HANDOFF_RANK: Record<Handoff, number> = { none: 0, waiting: 1, joined: 2 };

let _seq = 0;
const nextId = () => `m${++_seq}`;

// Chips iniciales (paso "tipo" del prototipo widget-bot).
const SUGGESTED = [
  'Quiero cotizar para casa',
  'Tengo negocio u oficina',
  '¿Cómo agendan la instalación?',
];

function Drop({ size }: { size: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24"><path d="M12 2C12 2 5 10.2 5 15a7 7 0 0 0 14 0C19 10.2 12 2 12 2Z" style={{ fill: '#fff' }} /></svg>;
}

/**
 * Caja del bot (idéntica a prototypes/widget-bot.dc.html) conectada al backend real.
 * `open` la controla el contenedor (landing o /embed). No renderiza burbuja propia.
 */
export function ChatWidget({ open = true, embed = false, onClose }: { open?: boolean; embed?: boolean; onClose?: () => void } = {}) {
  const [publicId, setPublicId] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [handoff, setHandoff] = useState<Handoff>('none');
  const subRef = useRef<ReceiveSubscription | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const seenIncomingRef = useRef<Set<number>>(new Set());
  const lastIncomingIdRef = useRef<number | undefined>(undefined);

  // Solo avanza la fase: un mensaje de sistema tardío no debe degradar 'joined' a 'waiting'.
  const advanceHandoff = useCallback((next: Handoff) => {
    setHandoff((cur) => (HANDOFF_RANK[next] > HANDOFF_RANK[cur] ? next : cur));
  }, []);

  const handleIncoming = useCallback((ev: ReceiveEvent) => {
    if (typeof ev.messageId === 'number') {
      lastIncomingIdRef.current = Math.max(lastIncomingIdRef.current ?? 0, ev.messageId);
      if (seenIncomingRef.current.has(ev.messageId)) return;
      seenIncomingRef.current.add(ev.messageId);
    }
    if (ev.type === 'agent_message') {
      advanceHandoff('joined');
      setMsgs((m) => [...m, { id: nextId(), role: 'agent', text: ev.text ?? '' }]);
    } else if (ev.type === 'bot_message') {
      setMsgs((m) => [...m, { id: nextId(), role: 'bot', text: ev.text ?? '' }]);
    } else if (ev.type === 'system') {
      if (ev.text?.toLowerCase().includes('asesor')) advanceHandoff('waiting');
      setMsgs((m) => [...m, { id: nextId(), role: 'system', text: ev.text ?? '' }]);
    } else if (ev.type === 'closed') {
      setMsgs((m) => [...m, { id: nextId(), role: 'system', text: 'La conversación se cerró.' }]);
    }
  }, [advanceHandoff]);

  // Avisa al loader del iframe (embed.js) para redimensionar según abierto/cerrado.
  useEffect(() => {
    if (!embed || typeof window === 'undefined' || !window.parent) return;
    window.parent.postMessage({ source: 'chatbot-suite-widget', open }, '*');
  }, [open, embed]);

  // Inicia la conversación real al abrir.
  useEffect(() => {
    if (!open || publicId) return;
    let alive = true;
    startConversation()
      .then(({ publicId }) => {
        if (!alive) return;
        setPublicId(publicId);
        setMsgs([{ id: nextId(), role: 'bot', text: 'Hola. Te ayudo a resolver dudas rápidas, entender qué necesitas y dejar tu solicitud lista para cotizar.' }]);
      })
      .catch(() => { if (alive) setMsgs([{ id: nextId(), role: 'system', text: 'No se pudo conectar con el chat. Intenta de nuevo.' }]); });
    return () => { alive = false; };
  }, [open, publicId]);

  // Suscripción a mensajes entrantes (SSE) + polling de respaldo.
  // El polling es poco agresivo (12s) y aplica backoff exponencial ante 429 para no
  // disparar el rate limit del backend. Los errores de polling nunca se muestran como fallo del bot.
  useEffect(() => {
    if (!publicId) return;
    const sub = subscribeReceive(publicId, handleIncoming);
    subRef.current = sub;

    const BASE_DELAY = 12000;
    const MAX_DELAY = 60000;
    let delay = BASE_DELAY;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const tick = async () => {
      try {
        const events = await fetchIncomingMessages(publicId, lastIncomingIdRef.current);
        events.forEach(handleIncoming);
        delay = BASE_DELAY; // éxito: vuelve al ritmo normal
      } catch (err) {
        // Rate limit: espacia el polling (backoff). Otros errores: se ignoran en silencio.
        if (err instanceof ChatHttpError && err.status === 429) {
          delay = Math.min(delay * 2, MAX_DELAY);
        }
      } finally {
        if (!stopped) timer = setTimeout(tick, delay);
      }
    };
    timer = setTimeout(tick, delay);

    return () => { stopped = true; if (timer) clearTimeout(timer); sub.close(); subRef.current = null; };
  }, [publicId, handleIncoming]);

  // Cierre por inactividad: el timer se reinicia con cada mensaje nuevo (actividad). Si pasa
  // INACTIVITY_MS sin mensajes, cierra el panel y reinicia la sesion (nueva conversacion al reabrir).
  useEffect(() => {
    if (!open || !publicId) return;
    const timer = setTimeout(() => {
      subRef.current?.close();
      subRef.current = null;
      seenIncomingRef.current = new Set();
      lastIncomingIdRef.current = undefined;
      setHandoff('none');
      setMsgs([]);
      setPublicId(null);
      onClose?.();
    }, INACTIVITY_MS);
    return () => clearTimeout(timer);
  }, [open, publicId, msgs.length, onClose]);

  useEffect(() => { if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight; }, [msgs, sending]);

  const sendText = useCallback(async (value: string) => {
    const text = value.trim();
    if (!text || !publicId || sending) return;
    setDraft('');
    setMsgs((m) => [...m, { id: nextId(), role: 'visitor', text }]);
    setSending(true);
    const botId = nextId();
    setMsgs((m) => [...m, { id: botId, role: 'bot', text: '' }]);
    await sendMessage(publicId, text, {
      onToken: (delta) => setMsgs((m) => m.map((x) => (x.id === botId ? { ...x, text: x.text + delta } : x))),
      onDone: (info) => {
        setSending(false);
        // El backend detectó una petición explícita de asesor y ya movió la conversación a la bandeja.
        if (info.handoffStatus === 'waiting') advanceHandoff('waiting');
      },
      onError: (err) => {
        const rateLimited = err instanceof ChatHttpError && err.status === 429;
        const text = rateLimited
          ? 'Estoy recibiendo muchos mensajes seguidos. Espera unos segundos e intenta otra vez.'
          : 'Tuve un problema temporal. Puedo pasarte con un asesor o intenta de nuevo en unos segundos.';
        setMsgs((m) => m.map((x) => (x.id === botId ? { ...x, text } : x)));
        setSending(false);
      },
    });
  }, [publicId, sending, advanceHandoff]);

  const send = useCallback(() => { const el = inputRef.current; const v = el ? el.value : draft; void sendText(v); }, [draft, sendText]);
  const onKey = (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
  const askHuman = useCallback(async () => {
    if (!publicId) return;
    try {
      await requestHandoff(publicId);
      advanceHandoff('waiting');
      setMsgs((m) => [...m, { id: nextId(), role: 'system', text: 'Te estamos pasando con un asesor…' }]);
    } catch {
      setMsgs((m) => [...m, { id: nextId(), role: 'system', text: 'No se pudo solicitar un asesor.' }]);
    }
  }, [publicId, advanceHandoff]);

  const showChips = handoff === 'none' && msgs.length <= 1 && !sending && !!publicId;
  const status = handoff === 'joined' ? 'Asesor conectado'
    : handoff === 'waiting' ? 'Esperando a un asesor…'
    : 'Respuesta automática activa';

  return (
    <div className="wbx" data-screen-label="Cajita del bot">
      <div className="wbh">
        {onClose && <button className="wclose" onClick={onClose} aria-label="Cerrar chat" type="button">✕</button>}
        <div className="wbt">
          <span className="wlogo"><Drop size={20} /></span>
          <div>
            <div className="wkick">Asistente de cotización</div>
            <div className="wname">{BRAND}</div>
            <div className="wst"><span className="wdot"></span>{status}</div>
          </div>
        </div>
        <div className="wqi"><span className="wq">Precio</span><span className="wq">Zona</span><span className="wq">Agenda</span></div>
      </div>

      <div className="wbody" ref={bodyRef}>
        {msgs.map((m) => {
          if (m.role === 'system') return <div key={m.id} className="wrow wrs"><span className="wms">{m.text}</span></div>;
          const typing = m.role === 'bot' && m.text === '' && sending;
          const rowCls = m.role === 'visitor' ? 'wrow wrv' : 'wrow';
          const bubbleCls = m.role === 'visitor' ? 'wm wmv' : m.role === 'agent' ? 'wm wma' : typing ? 'wm wmb wtyp' : 'wm wmb';
          return (
            <div key={m.id} className={rowCls}>
              {m.role === 'bot' && <span className="wav"><Drop size={14} /></span>}
              {m.role === 'agent' && <span className="wav wava">CA</span>}
              <div className={bubbleCls}>
                {m.role === 'agent' && <span className="wlab">Asesor · Carlos</span>}
                {typing ? (<><span className="wtd"></span><span className="wtd wtd2"></span><span className="wtd wtd3"></span></>) : m.text}
              </div>
            </div>
          );
        })}
      </div>

      <div className="wfoot">
        {showChips && (
          <div className="wchips">
            {SUGGESTED.map((c) => (
              <button key={c} className="wchip" onClick={() => void sendText(c)} disabled={!publicId || sending}>{c}</button>
            ))}
          </div>
        )}
        {handoff === 'none' && (
          <button className="whum" onClick={askHuman}>Hablar con una persona</button>
        )}
        <div className="wcomp">
          <input className="wcin" ref={inputRef} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Escribe tu mensaje…" onKeyDown={onKey} />
          <button className="wsend" onClick={send} disabled={!publicId || sending || !draft.trim()}>→</button>
        </div>
      </div>
    </div>
  );
}
