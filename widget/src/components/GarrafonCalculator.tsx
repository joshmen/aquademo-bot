'use client';

import { useState } from 'react';
import { money } from '@/lib/catalog';

/** Semanas por mes (52 / 12). Evita subestimar el gasto contando solo 4 semanas. */
const WEEKS_PER_MONTH = 52 / 12;

/**
 * Convierte el consumo semanal declarado por el visitante en gasto mensual y anual.
 * Todo sale de los dos controles: no hay cifras cableadas que finjan ser un estudio.
 */
export function GarrafonCalculator() {
  const [perWeek, setPerWeek] = useState(4);
  const [price, setPrice] = useState(35);

  const monthly = perWeek * price * WEEKS_PER_MONTH;
  const yearly = monthly * 12;
  const tripsPerYear = Math.round(perWeek * 52);

  return (
    <>
      <div className="calcbar">
        <label className="cfield">
          <span className="cl">Garrafones por semana</span>
          <input
            type="range"
            min={1}
            max={15}
            step={1}
            value={perWeek}
            onChange={(e) => setPerWeek(Number(e.target.value))}
            aria-label="Garrafones por semana"
          />
          <output className="cout">{perWeek}</output>
        </label>
        <label className="cfield">
          <span className="cl">Precio por garrafón</span>
          <input
            type="range"
            min={15}
            max={80}
            step={5}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            aria-label="Precio por garrafón"
          />
          <output className="cout">{money(price)}</output>
        </label>
      </div>

      <div className="cgrid">
        <div className="calc">
          <div className="cl">{perWeek} garrafones / semana</div>
          <div className="big">{money(monthly)}</div>
          <div className="cs">al mes, contando {WEEKS_PER_MONTH.toFixed(2)} semanas por mes.</div>
        </div>
        <div className="calc">
          <div className="cl">12 meses</div>
          <div className="big">{money(yearly)}</div>
          <div className="cs">visibles al año. El purificador se compara contra este gasto, no contra cero.</div>
        </div>
        <div className="calc">
          <div className="cl">{tripsPerYear} cargas al año</div>
          <div className="big">0 vueltas</div>
          <div className="cs">al expendio. Agua lista en el grifo, sin pedidos ni almacenaje.</div>
        </div>
      </div>

      <p className="cnote demo-only">
        Cifras calculadas con los valores de arriba. En producción se usan el precio y el consumo reales de la zona.
      </p>
    </>
  );
}
