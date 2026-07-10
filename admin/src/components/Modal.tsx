'use client';

type Props = {
  title: string;
  subtitle?: string;
  /** 540px en vez de 452px (cotización, que lleva tabla de líneas). */
  wide?: boolean;
  onClose: () => void;
  footer: React.ReactNode;
  children: React.ReactNode;
};

/**
 * Diálogo modal. El clic en el velo cierra; el clic dentro se detiene para que no
 * burbujee al velo. `overflow: visible` en `.modal` deja que los popover de los
 * combobox se salgan de la caja.
 */
export function Modal({ title, subtitle, wide, onClose, footer, children }: Props) {
  return (
    <div className="ovl" onClick={onClose}>
      <div
        className={wide ? 'modal modal-lg' : 'modal'}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="mh">
          <div>
            <div className="mtl">{title}</div>
            {subtitle && <div className="msubx">{subtitle}</div>}
          </div>
          <button className="mx" onClick={onClose} aria-label="Cerrar">×</button>
        </div>
        <div className="mbd">{children}</div>
        <div className="mf">{footer}</div>
      </div>
    </div>
  );
}
