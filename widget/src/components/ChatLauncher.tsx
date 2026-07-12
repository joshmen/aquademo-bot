'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChatWidget } from './ChatWidget';

/**
 * Contenedor flotante del bot en la landing (idéntico a prototypes/concepto-renovado.dc.html):
 * la píldora `.bot` abre/cierra y el panel `.wpanel` monta la caja real conectada al backend.
 * Escucha el evento `aquademo:open-chat` que disparan los CTA de la página.
 */
export function ChatLauncher() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const openChat = () => setOpen(true);
    window.addEventListener('aquademo:open-chat', openChat);
    return () => window.removeEventListener('aquademo:open-chat', openChat);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <div className={open ? 'wpanel won' : 'wpanel'} data-screen-label="Cajita del bot">
        <ChatWidget open={open} onClose={close} />
      </div>
      <div className="bot" data-screen-label="Widget bot" onClick={() => setOpen((v) => !v)}>
        <div className="bic">
          <span className="ping"></span>
          <svg width="17" height="17" viewBox="0 0 24 24"><path d="M4 4h16v12H8l-4 4z" style={{ fill: '#fff' }}></path></svg>
        </div>
        <div>
          <div className="bt1">Asistente</div>
          <div className="bt2">Cotizar ahora · responde 24/7</div>
        </div>
      </div>
    </>
  );
}
