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

const INK = '#111111';
const BLUE = '#0755B8';
const AQUA = '#12BFD1';
const CREAM = '#FAF9F6';
const OAT = '#DED8CF';
const LOGO_SRC = '/demo-assets/chat-logo-nano.png';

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
  if (role === 'agent') {
    return <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#0755B8] text-[10px] font-black text-white">A</div>;
  }
  return <img src={LOGO_SRC} alt="Asistente" className="mt-1 h-8 w-8 shrink-0 rounded-md border border-[#DED8CF] bg-white object-cover" />;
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
            text: 'Hola. Te ayudo a resolver dudas rápidas, entender qué necesitas y dejar tu solicitud lista para cotizar.',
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
      }, 360);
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
        className="fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-md border border-[#111111] bg-[#111111] px-3 py-3 text-white shadow-[0_18px_44px_rgba(17,17,17,.22)] transition duration-200 hover:-translate-y-0.5 hover:bg-white hover:text-[#111111]"
        aria-label={open ? 'Cerrar chat' : 'Abrir chat'}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded bg-white">
          {open ? <span className="text-2xl font-light text-[#111111]">×</span> : <img src={LOGO_SRC} alt="" className="h-9 w-9 object-cover" />}
        </span>
        <span className="hidden pr-1 text-left leading-tight sm:block">
          <span className="block text-[10px] font-bold uppercase tracking-[0.18em] opacity-70">Asistente</span>
          <span className="block text-sm font-semibold">Cotizar ahora</span>
        </span>
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex h-[610px] w-[404px] max-w-[calc(100vw-2rem)] animate-[fadeUp_.22s_ease-out_both] flex-col overflow-hidden rounded-lg border border-[#DED8CF] bg-[#FAF9F6] shadow-[0_24px_70px_rgba(17,17,17,.20)]">
          <div className="border-b border-[#DED8CF] bg-white px-4 py-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img src={LOGO_SRC} alt="AquaDemo" className="h-11 w-11 rounded-md border border-[#DED8CF] bg-white object-cover" />
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7B7B78]">Asistente de cotización</div>
                  <div className="mt-0.5 text-xl font-semibold tracking-[-0.04em] text-[#111111]">AquaDemo</div>
                  <div className="mt-1 flex items-center gap-2 text-xs font-medium text-[#626260]">
                    <span className="h-2 w-2 rounded-full bg-[#12BFD1]" />
                    {agentJoined ? 'Asesor conectado' : 'Respuesta automática activa'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded border border-[#DED8CF] bg-[#FAF9F6] text-xl font-light text-[#111111] hover:bg-white"
                aria-label="Cerrar chat"
              >
                ×
              </button>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-[#111111]">
              <div className="rounded border border-[#DED8CF] bg-[#FAF9F6] p-2">Precio</div>
              <div className="rounded border border-[#DED8CF] bg-[#FAF9F6] p-2">Zona</div>
              <div className="rounded border border-[#DED8CF] bg-[#FAF9F6] p-2">Agenda</div>
            </div>
          </div>

          <div ref={bodyRef} className="flex-1 space-y-4 overflow-y-auto bg-[#FAF9F6] p-4">
            {msgs.map((m) =>
              m.role === 'system' ? (
                <div key={m.id} className="mx-auto w-fit max-w-[88%] rounded border border-[#DED8CF] bg-white px-3 py-1.5 text-center text-[11px] font-medium text-[#7B7B78]">
                  {m.text}
                </div>
              ) : (
                <div key={m.id} className={m.role === 'visitor' ? 'flex justify-end' : 'flex justify-start gap-2'}>
                  <RoleAvatar role={m.role} />
                  <div
                    className={[
                      'max-w-[82%] whitespace-pre-wrap rounded-lg border px-4 py-3 text-sm leading-6',
                      m.role === 'visitor'
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : m.role === 'agent'
                          ? 'border-[#0755B8] bg-[#0755B8] text-white'
                          : 'border-[#DED8CF] bg-white text-[#111111]',
                    ].join(' ')}
                  >
                    {m.role === 'agent' && <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] opacity-80">Asesor</div>}
                    {m.text || (m.role === 'bot' && sending ? (
                      <span className="inline-flex items-center gap-1">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7B7B78]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7B7B78] [animation-delay:.12s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7B7B78] [animation-delay:.24s]" />
                      </span>
                    ) : '')}
                  </div>
                </div>
              )
            )}
          </div>

          <div className="border-t border-[#DED8CF] bg-white p-3">
            {!agentJoined && msgs.length <= 1 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {suggestedPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendText(prompt)}
                    disabled={!publicId || sending}
                    className="rounded border border-[#DED8CF] bg-[#FAF9F6] px-3 py-2 text-[11px] font-semibold text-[#111111] transition hover:border-[#111111] hover:bg-white disabled:opacity-50"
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
                className="mb-3 w-full rounded border border-[#111111] bg-white py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[#111111] transition hover:bg-[#111111] hover:text-white"
              >
                Hablar con una persona
              </button>
            )}
            <div className="flex items-end gap-2 rounded border border-[#DED8CF] bg-[#FAF9F6] p-2 focus-within:border-[#111111]">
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
                className="max-h-24 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-[#111111] outline-none placeholder:text-[#7B7B78]"
              />
              <button
                type="button"
                onClick={() => void send()}
                disabled={!draft.trim() || sending}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-[#111111] text-lg font-semibold text-white transition hover:bg-[#0755B8] disabled:opacity-40"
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
