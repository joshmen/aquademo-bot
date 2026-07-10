'use client';

import { useMemo } from 'react';
import type { VisitDto } from '@/lib/api';
import { isoDay, monthGrid, todayIso, WEEKDAYS } from '@/lib/calendar';

const MAX_CHIPS = 3;

/** Color del chip según el estado de la visita. */
const CHIP: Record<string, string> = { ok: 'vc-ok', pend: 'vc-pend', mant: 'vc-mant' };

type Props = {
  year: number;
  month: number;
  view: 'month' | 'week';
  visits: VisitDto[];
  /** Clic en un día libre: abre el modal de agendar con ese día preseleccionado. */
  onPickDay: (iso: string) => void;
  /** Clic en una visita: abre su conversación, si tiene. */
  onPickVisit: (visit: VisitDto) => void;
};

/**
 * Rejilla mensual Domingo→Sábado con las visitas como chips. En vista `week` se
 * recorta a la fila que contiene hoy (o la primera del mes si hoy cae fuera).
 */
export function AgendaCalendar({ year, month, view, visits, onPickDay, onPickVisit }: Props) {
  const today = todayIso();

  const byDay = useMemo(() => {
    const map = new Map<string, VisitDto[]>();
    for (const v of visits) {
      const list = map.get(v.day) ?? [];
      list.push(v);
      map.set(v.day, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.hour.localeCompare(b.hour));
    return map;
  }, [visits]);

  const cells = useMemo(() => {
    const all = monthGrid(year, month);
    if (view === 'month') return all;

    const todayIndex = all.findIndex((c) => !c.out && isoDay(c.date) === today);
    const anchor = todayIndex >= 0 ? todayIndex : all.findIndex((c) => !c.out);
    const row = Math.floor(Math.max(anchor, 0) / 7);
    return all.slice(row * 7, row * 7 + 7);
  }, [year, month, view, today]);

  return (
    <div className={view === 'week' ? 'bcal week' : 'bcal'} data-screen-label="Calendario de visitas">
      <div className="bcwd">
        {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
      </div>
      <div className="bcgrid">
        {cells.map((cell) => {
          const iso = isoDay(cell.date);
          const dayVisits = cell.out ? [] : byDay.get(iso) ?? [];
          const classes = ['bcell'];
          if (cell.out) classes.push('bcout');
          if (!cell.out && iso === today) classes.push('bctoday');

          return (
            <div
              key={iso}
              className={classes.join(' ')}
              onClick={cell.out ? undefined : () => onPickDay(iso)}
            >
              <span className="bcn">{cell.date.getDate()}</span>
              {dayVisits.slice(0, MAX_CHIPS).map((v) => (
                <div
                  key={v.id}
                  className={`vchip ${CHIP[v.status] ?? 'vc-pend'}`}
                  title={`${v.hour} · ${v.serviceName ?? 'Visita'}${v.technicianName ? ` · ${v.technicianName}` : ''}`}
                  onClick={(e) => { e.stopPropagation(); onPickVisit(v); }}
                >
                  <b>{v.hour}</b> {v.clientName ?? 'Visita'}
                </div>
              ))}
              {dayVisits.length > MAX_CHIPS && (
                <span className="vmore">+{dayVisits.length - MAX_CHIPS} más</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
