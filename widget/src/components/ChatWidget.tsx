'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  startConversation,
  sendMessage,
  subscribeReceive,
  requestHandoff,
  type ReceiveEvent,
  type ReceiveSubscription,
} from '@/lib/chatClient';

const AQUA_BLUE = '#0755B8';
const AQUA_CYAN = '#12BFD1';
const DEEP_BLUE = '#061F45';

type Role = 'visitor' | 'bot' | 'agent' | 'system';
interface Msg {
  id: string;
  role: Role;
  text: string;
}

let _seq = 0;
const nextId = () => `m${++_seq}`;

const suggestedPrompts = [
  'Quiero cotizar para casa',
  '¿Cómo agenda una instalación?',
  'Tengo negocio/oficina',
];

function makeLocalDemoReply(text: string): string | null {
  const t = text.toLowerCase();
  if (t.includes('cotiz') || t.includes('precio') || t.includes('casa')) {
    return 'Perfecto. Para cotizar rápido necesito 3 datos: si es para casa, oficina o negocio; tu zona; y si buscas dejar de comprar garrafones o mejorar la calidad del agua. Con eso el asesor recibe el lead listo para cerrar.';
  }
  if (t.includes('instal')) {
    return 'La instalación se agenda con técnico. El agente confirma zona, tipo de equipo y horario tentativo; después el asesor lo ve en el backoffice y confirma la visita.';
  }
  if (t.includes('negocio') || t.includes('oficina')) {
    return 'Para negocio u oficina conviene preguntar consumo aproximado, número de personas y si requieren mantenimiento recurrente. El sistema guarda esas respuestas para que el equipo cotice sin volver a preguntar todo.';
  }
  return null;
}

function RoleAvatar({ role }: { role: Role }) {
  if (role === 'visitor') return null;
  const label = role === 'agent' ? 'A' : 'AI';
  return (
    <div
      className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white shadow-md"
      style={{ background: role === 'agent' ? AQUA_BLUE : `linear-gradient(135deg, ${AQUA_BLUE}, ${AQUA_CYAN})` }}
    >
      {label}
    </div>
  );
}

export function ChatWidget({ embed = false }: { embed?: boolean } = {}) {
  const [open, setOpen] = useState(false);
  const [publicId, setPublicId] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [agentJoined, setAgentJoined] = useState(false);
  const subRef = useRef<ReceiveSubscription | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!embed || typeof window === 'undefined' || !window.parent) return;
    window.parent.postMessage({ source: 'chatbot-suite-widget', open }, '*');
  }, [open, embed]);

  useEffect(() => {
    if (!open || publicId) return;
    let alive = true;
    startConversation()
      .then(({ publicId }) => {
        if (!alive) return;
        setPublicId(publicId);
        setMsgs([
          {
            id: nextId(),
            role: 'bot',
            text: 'Hola, soy el asistente de esta demo. Te puedo orientar, hacer preguntas rápidas y dejar tu solicitud lista para cotizar.',
          },
        ]);
      })
      .catch(() => {
        if (alive) setMsgs([{ id: nextId(), role: 'system', text: 'No se pudo conectar con el chat. Intenta de nuevo.' }]);
      });
    return () => {
      alive = false;
    };
  }, [open, publicId]);

  useEffect(() => {
    if (!publicId) return;
    const sub = subscribeReceive(publicId, (ev: ReceiveEvent) => {
      if (ev.type === 'agent_message') {
        setAgentJoined(true);
        setMsgs((m) => [...m, { id: nextId(), role: 'agent', text: ev.text ?? '' }]);
      } else if (ev.type === 'bot_message') {
        setMsgs((m) => [...m, { id: nextId(), role: 'bot', text: ev.text ?? '' }]);
      } else if (ev.type === 'system') {
        if (ev.text?.toLowerCase().includes('asesor')) setAgentJoined(true);
        setMsgs((m) => [...m, { id: nextId(), role: 'system', text: ev.text ?? '' }]);
      } else if (ev.type === 'closed') {
        setMsgs((m) => [...m, { id: nextId(), role: 'system', text: 'La conversacion se cerro.' }]);
      }
    });
    subRef.current = sub;
    return () => {
      sub.close();
      subRef.current = null;
    };
  }, [publicId]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [msgs]);

  const sendText = useCallback(async (value: string) => {
    const text = value.trim();
    if (!text || !publicId || sending) return;
    setDraft('');
    setMsgs((m) => [...m, { id: nextId(), role: 'visitor', text }]);

    const localReply = makeLocalDemoReply(text);
    if (localReply) {
      setSending(true);
      const botId = nextId();
      setMsgs((m) => [...m, { id: botId, role: 'bot', text: '' }]);
      window.setTimeout(() => {
        setMsgs((m) => m.map((x) => (x.id === botId ? { ...x, text: localReply } : x)));
        setSending(false);
      }, 420);
      return;
    }

    setSending(true);
    const botId = nextId();
    setMsgs((m) => [...m, { id: botId, role: 'bot', text: '' }]);
    await sendMessage(publicId, text, {
      onToken: (delta) => setMsgs((m) => m.map((x) => (x.id === botId ? { ...x, text: x.text + delta } : x))),
      onDone: () => setSending(false),
      onError: () => {
        setMsgs((m) => m.map((x) => (x.id === botId ? { ...x, text: 'No se pudo responder. Intenta de nuevo.' } : x)));
        setSending(false);
      },
    });
  }, [publicId, sending]);

  const send = useCallback(async () => sendText(draft), [draft, sendText]);

  const askHuman = useCallback(async () => {
    if (!publicId) return;
    try {
      await requestHandoff(publicId);
      setMsgs((m) => [...m, { id: nextId(), role: 'system', text: 'Listo. Te estamos pasando con un asesor.' }]);
    } catch {
      setMsgs((m) => [...m, { id: nextId(), role: 'system', text: 'No se pudo solicitar un asesor.' }]);
    }
  }, [publicId]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="group fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-full bg-[#0755b8] px-4 py-3 text-white shadow-2xl shadow-blue-900/30 transition duration-300 hover:-translate-y-1 hover:bg-[#12bfd1]"
        aria-label={open ? 'Cerrar chat' : 'Abrir chat'}
      >
        <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#0755b8] shadow-inner">
          <span className="text-xl font-black">{open ? '×' : '💧'}</span>
          {!open && <span className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full border-2 border-[#0755b8] bg-[#12bfd1]" />}
        </span>
        <span className="hidden pr-2 text-left leading-tight sm:block">
          <span className="block text-[11px] font-black uppercase tracking-[0.18em] text-blue-100">Demo chat</span>
          <span className="block text-sm font-black">Cotiza aquí</span>
        </span>
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex h-[620px] w-[410px] max-w-[calc(100vw-2rem)] animate-[fadeUp_.28s_ease-out_both] flex-col overflow-hidden rounded-[2rem] border border-white/70 bg-white shadow-2xl shadow-blue-950/25 ring-1 ring-blue-100">
          <div className="relative overflow-hidden bg-[#061f45] px-5 pb-5 pt-4 text-white">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(18,191,209,.55),transparent_28%),linear-gradient(135deg,rgba(7,85,184,.9),rgba(6,31,69,1))]" />
            <div className="relative flex items-start justify-between gap-4">
              <div>
                <div className="text-[10px] font-black uppercase tracking-[0.22em] text-cyan-100">Asistente de cotización</div>
                <div className="mt-1 text-xl font-black tracking-tight">AquaDemo</div>
                <div className="mt-2 flex items-center gap-2 text-xs font-bold text-blue-100">
                  <span className="h-2 w-2 rounded-full bg-[#12bfd1] shadow-[0_0_14px_rgba(18,191,209,.9)]" />
                  {agentJoined ? 'Asesor conectado' : 'Atención automática activa'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/12 text-xl font-light text-white hover:bg-white/20"
                aria-label="Cerrar chat"
              >
                ×
              </button>
            </div>
            <div className="relative mt-4 grid grid-cols-3 gap-2 text-center text-[11px] font-black text-white/90">
              <div className="rounded-2xl bg-white/12 p-2 backdrop-blur">Precio</div>
              <div className="rounded-2xl bg-white/12 p-2 backdrop-blur">Zona</div>
              <div className="rounded-2xl bg-white/12 p-2 backdrop-blur">Agenda</div>
            </div>
          </div>

          <div ref={bodyRef} className="flex-1 space-y-4 overflow-y-auto bg-[#f3f8fc] p-4">
            {msgs.map((m) =>
              m.role === 'system' ? (
                <div key={m.id} className="mx-auto w-fit max-w-[88%] rounded-full bg-white px-3 py-1.5 text-center text-[11px] font-bold text-slate-400 shadow-sm">
                  {m.text}
                </div>
              ) : (
                <div key={m.id} className={m.role === 'visitor' ? 'flex justify-end' : 'flex justify-start gap-2'}>
                  <RoleAvatar role={m.role} />
                  <div
                    className={[
                      'max-w-[82%] whitespace-pre-wrap px-4 py-3 text-sm leading-6 shadow-sm',
                      m.role === 'visitor'
                        ? 'rounded-[1.35rem] rounded-br-md bg-[#0755b8] text-white shadow-blue-200'
                        : m.role === 'agent'
                          ? 'rounded-[1.35rem] rounded-bl-md bg-[#0176D3] text-white'
                          : 'rounded-[1.35rem] rounded-bl-md border border-blue-100 bg-white text-[#0B1430]',
                    ].join(' ')}
                  >
                    {m.role === 'agent' && <div className="mb-1 text-[10px] font-black uppercase tracking-[0.14em] opacity-80">Asesor</div>}
                    {m.text || (m.role === 'bot' && sending ? (
                      <span className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:.12s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:.24s]" />
                      </span>
                    ) : '')}
                  </div>
                </div>
              )
            )}
          </div>

          <div className="border-t border-blue-100 bg-white p-3">
            {!agentJoined && msgs.length <= 1 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendText(prompt)}
                    disabled={!publicId || sending}
                    className="rounded-full border border-blue-100 bg-[#f7fbff] px-3 py-1.5 text-[11px] font-bold text-[#0755b8] hover:border-[#12bfd1] hover:bg-cyan-50 disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
            {!agentJoined && (
              <button
                type="button"
                onClick={askHuman}
                className="mb-3 w-full rounded-xl border border-[#0755b8]/15 bg-[#0755b8]/5 py-2 text-xs font-black uppercase tracking-[0.14em] text-[#0755b8] hover:bg-[#0755b8]/10"
              >
                Hablar con una persona
              </button>
            )}
            <div className="flex items-end gap-2 rounded-2xl border border-blue-100 bg-[#f7fbff] p-2 focus-within:border-[#12bfd1]">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
                rows={1}
                placeholder="Escribe tu mensaje..."
                className="max-h-24 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => void send()}
                disabled={!draft.trim() || sending}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0755b8] text-lg font-black text-white shadow-md transition hover:bg-[#12bfd1] disabled:opacity-40"
                aria-label="Enviar mensaje"
              >
                →
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
