'use client';

import { useMemo, useState } from 'react';
import { CATALOG, detectProducts, money } from '@/lib/catalog';
import { channelLabel } from '@/lib/format';
import { IconCheck } from './Icons';
import { Modal } from './Modal';

export type QuoteDraftLine = { id: string; qty: number; detected: boolean };

type Props = {
  clientName: string;
  channel: string;
  /** Texto de la conversación: de aquí sale la detección de productos. */
  contextText: string;
  busy: boolean;
  onClose: () => void;
  onSubmit: (lines: QuoteDraftLine[], status: 'enviada' | 'aceptada') => void;
};

/**
 * Cotizar desde el chat. Precarga las líneas que el bot detectó en la conversación
 * (marcadas `detectado`), permite añadir del catálogo completo, ajustar cantidades y
 * ver el total en vivo. El total mostrado es informativo: el servidor lo recalcula.
 */
export function QuoteModal({ clientName, channel, contextText, busy, onClose, onSubmit }: Props) {
  const detectedIds = useMemo(() => detectProducts(contextText).map((p) => p.id), [contextText]);

  const [lines, setLines] = useState<QuoteDraftLine[]>(
    () => detectedIds.map((id) => ({ id, qty: 1, detected: true })),
  );
  const [status, setStatus] = useState<'enviada' | 'aceptada'>('enviada');

  const addable = CATALOG.filter((p) => !lines.some((l) => l.id === p.id));
  const total = lines.reduce((sum, l) => {
    const item = CATALOG.find((p) => p.id === l.id);
    return sum + (item ? item.price * l.qty : 0);
  }, 0);

  const add = (id: string) => setLines((ls) => (ls.some((l) => l.id === id) ? ls : [...ls, { id, qty: 1, detected: false }]));
  const remove = (id: string) => setLines((ls) => ls.filter((l) => l.id !== id));
  const bump = (id: string, delta: number) =>
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, qty: Math.max(1, Math.min(99, l.qty + delta)) } : l)));

  return (
    <Modal
      title="Cotizar"
      subtitle={`Para ${clientName} · ${channelLabel(channel)} · armado desde la conversación`}
      wide
      onClose={onClose}
      footer={
        <>
          <button className="bclose" onClick={onClose} disabled={busy}>Cancelar</button>
          <button className="btake" onClick={() => onSubmit(lines, status)} disabled={busy || lines.length === 0}>
            {busy ? 'Enviando…' : 'Enviar cotización'}
          </button>
        </>
      }
    >
      <div className="qbody">
        {detectedIds.length > 0 && (
          <div className="qdet">
            <IconCheck size={15} />
            El bot detectó estos productos en lo que se habló
          </div>
        )}

        {lines.map((line) => {
          const item = CATALOG.find((p) => p.id === line.id);
          if (!item) return null;
          return (
            <div key={line.id} className="qline">
              <div className="f1" style={{ minWidth: 0 }}>
                <div className="qname">
                  {item.name}
                  {line.detected && <span className="qtag">detectado</span>}
                </div>
                <div className="qdesc">{item.desc}</div>
              </div>
              <div className="qstep">
                <span className="qsb" onClick={() => bump(line.id, -1)}>−</span>
                <span className="qsn">{line.qty}</span>
                <span className="qsb" onClick={() => bump(line.id, 1)}>+</span>
              </div>
              <span className="qlt">{money(item.price * line.qty)}</span>
              <button className="qrm" onClick={() => remove(line.id)} aria-label={`Quitar ${item.name}`}>×</button>
            </div>
          );
        })}

        {lines.length === 0 && (
          <div className="qempty">Sin productos aún. Agrega del catálogo abajo.</div>
        )}

        <span className="fld">Agregar del catálogo</span>
        <div className="qadd">
          {addable.map((p) => (
            <span key={p.id} className="qchip" onClick={() => add(p.id)}>
              ＋ {p.name} <span className="qcp">{money(p.price)}</span>
            </span>
          ))}
          {addable.length === 0 && <span className="qcp">Todo el catálogo ya está en la cotización.</span>}
        </div>

        <div className="qtot">
          <span className="qtotl">Total estimado</span>
          <span className="qtotv">{money(total)}</span>
        </div>

        <span className="fld">Estado</span>
        <div className="seg" style={{ maxWidth: 220 }}>
          {(['enviada', 'aceptada'] as const).map((s) => (
            <span key={s} className={status === s ? 'sgb sgon' : 'sgb'} onClick={() => setStatus(s)}>
              {s === 'enviada' ? 'Enviada' : 'Aceptada'}
            </span>
          ))}
        </div>
      </div>
    </Modal>
  );
}
