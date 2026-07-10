'use client';

import { Drop } from './Icons';

type Props = { name: string; greeting: string };

/**
 * Vista estática de la cajita del bot, idéntica al widget de la landing.
 * Refleja en vivo lo que se escribe en Configuración; no habla con la API.
 */
export function WidgetPreview({ name, greeting }: Props) {
  return (
    <div className="wbx">
      <div className="wbh">
        <div className="wbt">
          <span className="wlogo"><Drop size={20} fill="#fff" /></span>
          <div>
            <div className="wkick">Asistente de cotización</div>
            <div className="wname">{name || 'AquaDemo'}</div>
            <div className="wst"><span className="wdot" />Respuesta automática activa</div>
          </div>
        </div>
        <div className="wqi"><span className="wq">Precio</span><span className="wq">Zona</span><span className="wq">Agenda</span></div>
      </div>
      <div className="wbody">
        <div className="wrow">
          <span className="wav"><Drop size={14} fill="#fff" /></span>
          <div className="wm wmb">{greeting || 'Hola, soy el asistente. ¿Buscas purificador, filtros o instalación?'}</div>
        </div>
        <div className="wrow wrv"><div className="wm wmv">Quiero dejar de comprar garrafones.</div></div>
        <div className="wrow">
          <span className="wav"><Drop size={14} fill="#fff" /></span>
          <div className="wm wmb">Claro. ¿Es para casa, oficina o negocio y en qué colonia estás?</div>
        </div>
      </div>
      <div className="wfoot">
        <div className="wchips"><span className="wchip">Quiero cotizar para casa</span><span className="wchip">Tengo negocio u oficina</span></div>
        <div className="wcomp"><input className="wcin" placeholder="Escribe tu mensaje…" readOnly /><button className="wsend">→</button></div>
      </div>
    </div>
  );
}
