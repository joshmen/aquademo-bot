'use client';

import { useState } from 'react';
import { todayIso } from '@/lib/calendar';
import { Modal } from './Modal';

export type EquipmentDraft = {
  conversationId: number | null;
  clientName: string;
  name: string;
  installedOn: string;
  intervalMonths: number;
};

const INTERVALS = [6, 12, 24];

type Props = {
  conversationId: number | null;
  clientName: string;
  /** Interés detectado del lead, si lo hay. Prefill honesto, editable. */
  defaultName?: string;
  busy: boolean;
  onClose: () => void;
  onSubmit: (draft: EquipmentDraft) => void;
};

/** Registrar equipo instalado: activa el recordatorio de cambio de filtros. */
export function EquipmentModal({ conversationId, clientName, defaultName, busy, onClose, onSubmit }: Props) {
  const [name, setName] = useState(defaultName ?? '');
  const [installedOn, setInstalledOn] = useState(todayIso());
  const [intervalMonths, setIntervalMonths] = useState(12);

  return (
    <Modal
      title="Registrar equipo instalado"
      subtitle={`Para ${clientName} · activa el recordatorio automático`}
      onClose={onClose}
      footer={
        <>
          <button className="bclose" onClick={onClose} disabled={busy}>Cancelar</button>
          <button
            className="btake"
            disabled={busy || !name.trim()}
            onClick={() => onSubmit({ conversationId, clientName, name: name.trim(), installedOn, intervalMonths })}
          >
            {busy ? 'Registrando…' : 'Registrar equipo'}
          </button>
        </>
      }
    >
      <span className="fld" style={{ marginTop: 2 }}>Equipo / modelo</span>
      <input
        className="cin w100 bbox"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Ej. Purificador 5 etapas"
      />

      <span className="fld">Instalado</span>
      <input
        className="cin w100 bbox"
        type="date"
        value={installedOn}
        onChange={(e) => setInstalledOn(e.target.value)}
      />

      <span className="fld">Próximo cambio de filtros</span>
      <div className="seg">
        {INTERVALS.map((n) => (
          <span
            key={n}
            className={intervalMonths === n ? 'sgb sgon' : 'sgb'}
            onClick={() => setIntervalMonths(n)}
          >
            {n} meses
          </span>
        ))}
      </div>
    </Modal>
  );
}
