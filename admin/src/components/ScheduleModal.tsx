'use client';

import { useMemo, useState } from 'react';
import type { InboxItem, TechnicianDto } from '@/lib/api';
import { CATALOG, detectProduct, money, productImageUrl } from '@/lib/catalog';
import { channelLabel, displayName } from '@/lib/format';
import { todayIso } from '@/lib/calendar';
import { Combobox, type ComboOption } from './Combobox';
import { DatePicker } from './DatePicker';
import { IconUser } from './Icons';
import { Modal } from './Modal';

export type VisitDraft = {
  conversationId: number | null;
  clientName: string;
  day: string;
  hour: string;
  zone: string;
  serviceId: string | null;
  technicianId: string | null;
};

type Props = {
  conversations: InboxItem[];
  technicians: TechnicianDto[];
  /** Conversación de partida (desde la bandeja) o null (desde Agenda). */
  initialConversationId: number | null;
  /** Día preseleccionado al abrir desde una celda del calendario. */
  initialDay?: string;
  /** Texto de la conversación seleccionada: preselecciona el servicio. */
  contextText: string;
  /** Días que ya tienen visita: el datepicker los marca con un punto. */
  markedDays: Set<string>;
  busy: boolean;
  onClose: () => void;
  onSubmit: (draft: VisitDraft) => void;
};

/** Agendar visita: cliente, día, hora, zona, servicio y técnico. */
export function ScheduleModal({
  conversations, technicians, initialConversationId, initialDay, contextText,
  markedDays, busy, onClose, onSubmit,
}: Props) {
  const detected = useMemo(() => detectProduct(contextText), [contextText]);

  const [conversationId, setConversationId] = useState<number | null>(initialConversationId);
  const [day, setDay] = useState(initialDay ?? todayIso());
  const [hour, setHour] = useState('10:00');
  const [zone, setZone] = useState('');
  const [serviceId, setServiceId] = useState<string | null>(detected?.id ?? 'inst');
  const [technicianId, setTechnicianId] = useState<string | null>(
    technicians.find((t) => t.available)?.id ?? technicians[0]?.id ?? null,
  );

  const clientOptions: ComboOption[] = conversations.map((c) => ({
    id: String(c.id),
    name: displayName(c.visitorName, c.id),
    sub: `${channelLabel(c.channel)}${c.location ? ` · ${c.location}` : ''}`,
    search: c.channel,
  }));

  const serviceOptions: ComboOption[] = CATALOG.map((p) => ({
    id: p.id,
    name: p.name,
    sub: p.desc,
    photo: productImageUrl(p.id),
    right: <span className="qcp">{money(p.price)}</span>,
  }));

  const techOptions: ComboOption[] = technicians.map((t) => ({
    id: t.id,
    name: t.name,
    sub: `${t.role} · ${t.zone}`,
    photo: t.photo,
    right: <span className={t.available ? 'bdg okb' : 'bdg warn'}>{t.available ? 'Disponible' : 'En ruta'}</span>,
    search: `${t.role} ${t.zone}`,
  }));

  const selectedConv = conversations.find((c) => c.id === conversationId) ?? null;
  const clientName = selectedConv ? displayName(selectedConv.visitorName, selectedConv.id) : 'Cliente nuevo';

  function submit() {
    onSubmit({
      conversationId,
      clientName,
      day,
      hour: hour.trim(),
      zone: zone.trim(),
      serviceId,
      technicianId,
    });
  }

  return (
    <Modal
      title="Agendar visita"
      subtitle={`Para ${clientName} · sale del lead del bot`}
      onClose={onClose}
      footer={
        <>
          <button className="bclose" onClick={onClose} disabled={busy}>Cancelar</button>
          <button className="btake" onClick={submit} disabled={busy || !hour.trim()}>
            {busy ? 'Agendando…' : 'Agendar visita'}
          </button>
        </>
      }
    >
      <span className="fld" style={{ marginTop: 2 }}>Cliente</span>
      <Combobox
        options={clientOptions}
        value={conversationId === null ? null : String(conversationId)}
        onChange={(id) => setConversationId(Number(id))}
        placeholder="Buscar cliente…"
        icon={<IconUser size={17} />}
        unselectedLabel="Cliente nuevo"
        emptyLabel="Sin clientes que coincidan"
        down
      />

      <span className="fld">Día de la visita</span>
      <DatePicker value={day} onChange={setDay} markedDays={markedDays} />

      <div className="fx gap12" style={{ marginTop: 2 }}>
        <div style={{ flex: 1 }}>
          <span className="fld">Hora</span>
          <input className="cin w100 bbox" value={hour} onChange={(e) => setHour(e.target.value)} placeholder="10:00" />
        </div>
        <div style={{ flex: 2 }}>
          <span className="fld">Zona</span>
          <input className="cin w100 bbox" value={zone} onChange={(e) => setZone(e.target.value)} placeholder="Colonia o comunidad" />
        </div>
      </div>

      <span className="fld">Servicio</span>
      <Combobox
        options={serviceOptions}
        value={serviceId}
        onChange={setServiceId}
        placeholder="Buscar producto o servicio…"
        unselectedLabel="Elegir servicio"
      />

      <span className="fld">Técnico asignado</span>
      <Combobox
        options={techOptions}
        value={technicianId}
        onChange={setTechnicianId}
        placeholder="Buscar por nombre, especialidad o zona…"
        unselectedLabel="Sin asignar"
        emptyLabel="Sin técnicos que coincidan"
      />
    </Modal>
  );
}
