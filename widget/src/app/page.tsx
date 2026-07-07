import { ChatWidget } from '@/components/ChatWidget';

const demoMessages = [
  { who: 'Prospecto', text: 'Hola, vi su publicación. ¿Me pasan precio?' },
  { who: 'Agente', text: 'Claro 👋 ¿Lo buscas para casa, oficina o negocio?' },
  { who: 'Prospecto', text: 'Para casa. Quiero dejar de comprar garrafones.' },
  { who: 'Agente', text: 'Perfecto. ¿En qué ciudad o colonia estás para validar cobertura?' },
  { who: 'Prospecto', text: 'Cajeme, zona centro.' },
  { who: 'Agente', text: 'Listo. Te puedo dejar una solicitud de cotización/instalación. ¿Me compartes nombre y teléfono?' },
];

const leadFields = [
  ['Origen', 'Instagram / Facebook'],
  ['Interés', 'Cotización e instalación'],
  ['Tipo', 'Casa'],
  ['Necesidad', 'Agua para tomar / dejar garrafones'],
  ['Zona', 'Ciudad + colonia'],
  ['Estado', 'Lead caliente'],
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f6f7fb] text-slate-950">
      <section className="mx-auto grid min-h-screen max-w-7xl grid-cols-1 gap-8 px-5 py-8 lg:grid-cols-[1.05fr_0.95fr] lg:px-8">
        <div className="flex flex-col justify-center">
          <div className="mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-violet-100 bg-white px-3 py-1 text-sm font-semibold text-violet-700 shadow-sm">
            Demo white-label · Facebook / Instagram / Web
          </div>

          <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-slate-950 md:text-6xl">
            Así funciona un agente que convierte mensajes en prospectos listos.
          </h1>

          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
            Esta demo no representa a una empresa específica. Muestra el flujo general: una persona pregunta por redes,
            el agente responde, califica la necesidad, captura datos y deja el lead en una bandeja para seguimiento humano.
          </p>

          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-sm font-bold text-violet-700">1. Entra el mensaje</div>
              <p className="mt-2 text-sm text-slate-600">Desde comentario, DM, anuncio o widget web.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-sm font-bold text-violet-700">2. Se califica</div>
              <p className="mt-2 text-sm text-slate-600">El agente pregunta zona, necesidad, intención y datos.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="text-sm font-bold text-violet-700">3. Llega al equipo</div>
              <p className="mt-2 text-sm text-slate-600">El dueño recibe un resumen claro para cotizar o agendar.</p>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a href="#demo" className="rounded-xl bg-violet-600 px-5 py-3 text-center text-sm font-bold text-white shadow-sm hover:bg-violet-700">
              Ver flujo de ejemplo
            </a>
            <span className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-center text-sm font-semibold text-slate-700">
              Abre el chat abajo a la derecha
            </span>
          </div>
        </div>

        <div id="demo" className="flex items-center">
          <div className="w-full rounded-[2rem] border border-slate-200 bg-white p-4 shadow-xl shadow-slate-200/70">
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="text-sm font-bold text-slate-900">Simulación de conversación</div>
                <div className="text-xs text-slate-500">Ejemplo genérico para servicios con instalación/cotización</div>
              </div>
              <div className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Lead detectado</div>
            </div>

            <div className="grid gap-5 lg:grid-cols-[1fr_0.8fr]">
              <div className="space-y-3 rounded-3xl bg-slate-50 p-4">
                {demoMessages.map((m, idx) => (
                  <div key={idx} className={m.who === 'Prospecto' ? 'flex justify-end' : 'flex justify-start'}>
                    <div className={m.who === 'Prospecto'
                      ? 'max-w-[82%] rounded-2xl bg-violet-600 px-3 py-2 text-sm text-white'
                      : 'max-w-[82%] rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800'}>
                      <div className="mb-1 text-[10px] font-bold opacity-70">{m.who}</div>
                      {m.text}
                    </div>
                  </div>
                ))}
              </div>

              <aside className="rounded-3xl border border-slate-200 bg-white p-4">
                <div className="mb-3 text-sm font-bold text-slate-900">Resumen para el negocio</div>
                <div className="space-y-2">
                  {leadFields.map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-slate-50 px-3 py-2">
                      <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{label}</div>
                      <div className="text-sm font-semibold text-slate-800">{value}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-2xl bg-violet-50 p-3 text-sm text-violet-900">
                  Siguiente paso sugerido: enviar cotización inicial o agendar visita de instalación.
                </div>
              </aside>
            </div>
          </div>
        </div>
      </section>

      <ChatWidget />
    </main>
  );
}
