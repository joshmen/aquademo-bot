'use client';

import { useMemo, useState } from 'react';
import { IconCheck, IconSearch } from './Icons';

export type ComboOption = {
  id: string;
  name: string;
  /** Segunda línea del item (rol · zona, canal · tipo, descripción del servicio). */
  sub?: string;
  /** Ruta de la foto. Si falta, no se reserva hueco. */
  photo?: string;
  /** Texto a la derecha (precio) o badge (disponibilidad). */
  right?: React.ReactNode;
  /** Texto extra que también hace match en la búsqueda. */
  search?: string;
};

type Props = {
  options: ComboOption[];
  value: string | null;
  onChange: (id: string) => void;
  placeholder: string;
  /** Icono a la izquierda del botón cuando la opción no trae foto. */
  icon?: React.ReactNode;
  /** Abre hacia arriba (por defecto) o hacia abajo, como el datepicker. */
  down?: boolean;
  emptyLabel?: string;
  /** Etiqueta cuando no hay nada seleccionado. */
  unselectedLabel?: string;
};

/**
 * Combobox buscable: botón + popover con buscador y lista. El `.popcatch` es un
 * overlay a pantalla completa detrás del popover: capturar el clic ahí es lo que
 * cierra "al hacer clic fuera" sin escuchar en `document`.
 */
export function Combobox({
  options, value, onChange, placeholder, icon, down, emptyLabel = 'Sin resultados', unselectedLabel,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = options.find((o) => o.id === value) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => `${o.name} ${o.sub ?? ''} ${o.search ?? ''}`.toLowerCase().includes(q));
  }, [options, query]);

  function pick(id: string) {
    onChange(id);
    setOpen(false);
    setQuery('');
  }

  function close() {
    setOpen(false);
    setQuery('');
  }

  return (
    <div className="combo">
      <div className="combtn" onClick={() => (open ? close() : setOpen(true))}>
        {selected?.photo
          ? <span className="tphoto-sm" style={{ backgroundImage: `url('${selected.photo}')` }} />
          : icon
            ? <span className="comico">{icon}</span>
            : null}
        <div className="f1" style={{ minWidth: 0 }}>
          <div className="cbn">{selected?.name ?? unselectedLabel ?? '—'}</div>
          {selected?.sub && <div className="cbr">{selected.sub}</div>}
        </div>
        <span className="chev">▾</span>
      </div>

      {open && (
        <>
          <div className="popcatch" onClick={close} />
          <div className={down ? 'combox cbdown' : 'combox'}>
            <div className="comsrch">
              <IconSearch size={15} />
              <input
                autoFocus
                placeholder={placeholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="comlist">
              {filtered.map((o) => (
                <div
                  key={o.id}
                  className={o.id === value ? 'comitem comon' : 'comitem'}
                  onClick={() => pick(o.id)}
                >
                  <span className="comchk">{o.id === value && <IconCheck size={12} />}</span>
                  {o.photo && <span className="tphoto" style={{ backgroundImage: `url('${o.photo}')` }} />}
                  <div className="f1" style={{ minWidth: 0 }}>
                    <div className="cbn">{o.name}</div>
                    {o.sub && <div className="cbr">{o.sub}</div>}
                  </div>
                  {o.right}
                </div>
              ))}
              {filtered.length === 0 && <div className="comempty">{emptyLabel}</div>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
