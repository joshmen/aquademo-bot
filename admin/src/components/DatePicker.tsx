'use client';

import { useState } from 'react';
import { addMonths, isoDay, longDateLabel, MONTHS, monthGrid, todayIso, WEEKDAYS_MINI } from '@/lib/calendar';
import { IconCalendar } from './Icons';

type Props = {
  /** `YYYY-MM-DD`. */
  value: string;
  onChange: (iso: string) => void;
  /** Días con visita ya agendada: se marcan con un punto. */
  markedDays?: Set<string>;
};

/**
 * Campo de fecha con calendario en popover. Cerrado por defecto; se cierra al elegir
 * un día o al hacer clic fuera (`.popcatch`). No usa `<input type=date>` porque el
 * calendario nativo no admite los puntos de "día con visita".
 */
export function DatePicker({ value, onChange, markedDays }: Props) {
  const [open, setOpen] = useState(false);
  const initial = value.split('-').map(Number);
  const [view, setView] = useState({ year: initial[0], month: initial[1] - 1 });

  const today = todayIso();
  const cells = monthGrid(view.year, view.month);

  function pick(iso: string) {
    onChange(iso);
    setOpen(false);
  }

  function shift(delta: number) {
    setView((v) => addMonths(v.year, v.month, delta));
  }

  return (
    <div className="combo">
      <div className="combtn" onClick={() => setOpen((v) => !v)}>
        <span className="comico" style={{ color: 'var(--acc)' }}><IconCalendar size={17} /></span>
        <div className="cbn f1">{longDateLabel(value)}</div>
        <span className="chev">▾</span>
      </div>

      {open && (
        <>
          <div className="popcatch" onClick={() => setOpen(false)} />
          <div className="combox cbdown">
            <div className="cal calbare">
              <div className="calh">
                <span className="calnav" onClick={() => shift(-1)}>‹</span>
                <span className="calm">{MONTHS[view.month]} de {view.year}</span>
                <span className="calnav" onClick={() => shift(1)}>›</span>
              </div>
              <div className="calgrid">
                {WEEKDAYS_MINI.map((w, i) => <span key={i} className="calwd">{w}</span>)}
                {cells.map((cell) => {
                  const iso = isoDay(cell.date);
                  const classes = ['cald'];
                  if (cell.out) classes.push('caldis');
                  else {
                    classes.push('calpick');
                    if (iso === today) classes.push('caltoday');
                    if (iso === value) classes.push('calsel');
                  }
                  return (
                    <span
                      key={iso}
                      className={classes.join(' ')}
                      onClick={cell.out ? undefined : () => pick(iso)}
                    >
                      {cell.date.getDate()}
                      {!cell.out && markedDays?.has(iso) && <span className="caldot" />}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
