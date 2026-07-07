import { ChatWidget } from '@/components/ChatWidget';

const ADMIN_DEMO_URL = 'https://collaboration-throwing-ice-modems.trycloudflare.com';

const painPoints = [
  ['Mensajes sin contestar', 'Los leads llegan por comentarios, DMs y WhatsApp, pero se pierden cuando nadie responde a tiempo.'],
  ['Preguntas repetidas', 'Precio, cobertura, instalación, mantenimiento y garantías consumen tiempo todos los días.'],
  ['Leads desordenados', 'El prospecto escribe en redes, pero la información queda incompleta para cotizar o agendar.'],
  ['Seguimiento manual', 'Después de cotizar o instalar, casi nadie automatiza recordatorios y mantenimientos.'],
];

const steps = [
  ['1', 'Atrae', 'Una página clara explica el servicio, genera confianza y abre conversación.'],
  ['2', 'Califica', 'El agente pregunta tipo de necesidad, zona, intención y datos de contacto.'],
  ['3', 'Entrega', 'El equipo recibe un lead resumido para cotizar, agendar o tomar el chat.'],
];

const demoMessages = [
  { who: 'Prospecto', text: 'Hola, vi su anuncio. ¿Cuánto cuesta instalar un sistema para casa?' },
  { who: 'Agente', text: 'Claro 👋 Para orientarte mejor, ¿lo buscas para casa, oficina o negocio?' },
  { who: 'Prospecto', text: 'Para casa. Queremos dejar de comprar garrafones.' },
  { who: 'Agente', text: 'Perfecto. ¿En qué ciudad o colonia estás para validar cobertura?' },
  { who: 'Prospecto', text: 'Zona centro.' },
  { who: 'Agente', text: 'Listo. Te puedo dejar una solicitud de cotización/instalación. ¿Me compartes nombre y teléfono?' },
];

const leadFields = [
  ['Origen', 'Instagram / Facebook'],
  ['Interés', 'Cotización e instalación'],
  ['Tipo', 'Casa'],
  ['Necesidad', 'Dejar garrafones / agua para tomar'],
  ['Zona', 'Ciudad + colonia'],
  ['Estado', 'Lead caliente'],
];

const offerCards = [
  ['Página comercial', 'Landing bonita para explicar el servicio, beneficios, ahorro, FAQs y botón de conversación.'],
  ['Agente de leads', 'Bot conectado al chat para responder, calificar y capturar prospectos desde redes o web.'],
  ['Backoffice vivo', 'Inbox para revisar conversaciones, tomar handoff humano y dar seguimiento.'],
];

const gallery = [
  ['/demo-assets/family-water.png', 'Experiencia del cliente', 'La página vende el beneficio: comodidad, confianza y ahorro.'],
  ['/demo-assets/install-tech.png', 'Instalación y servicio', 'El flujo captura datos para cotizar, agendar o mandar técnico.'],
  ['/demo-assets/backoffice-dashboard.png', 'Operación interna', 'El equipo ve conversaciones, leads y handoffs en un panel.'],
];

const tickerItems = ['Página comercial', 'Agente 24/7', 'Instagram/Facebook', 'Lead calificado', 'Backoffice en vivo', 'Handoff humano', 'Seguimiento', 'Cotización'];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f4f8ff] text-[#082452]">
      <div className="bg-[#083b82] px-4 py-2 text-center text-sm font-semibold text-white">
        Demo white-label · Página + agente + backoffice para negocios que cotizan o instalan
      </div>

      <nav className="sticky top-0 z-30 border-b border-blue-100/80 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-sky-400 to-blue-700 text-lg font-black text-white shadow-lg shadow-blue-200">AD</div>
            <div>
              <div className="text-sm font-black tracking-tight">AquaDemo</div>
              <div className="text-xs font-semibold text-slate-400">marca editable</div>
            </div>
          </div>
          <div className="hidden items-center gap-7 text-sm font-bold text-slate-600 md:flex">
            <a href="#problema" className="hover:text-blue-700">Problema</a>
            <a href="#como-funciona" className="hover:text-blue-700">Cómo funciona</a>
            <a href="#video" className="hover:text-blue-700">Video</a>
            <a href="#demo" className="hover:text-blue-700">Demo</a>
            <a href="#backoffice" className="hover:text-blue-700">Backoffice</a>
            <a href="#paquete" className="hover:text-blue-700">Paquete</a>
          </div>
          <a href="#demo" className="rounded-full bg-[#0b63f6] px-5 py-2.5 text-sm font-black text-white shadow-lg shadow-blue-200 hover:bg-[#064fc5]">
            Ver demo
          </a>
        </div>
      </nav>

      <div className="overflow-hidden border-b border-blue-100 bg-white/70 py-3">
        <div className="ticker-track flex w-max gap-3 whitespace-nowrap">
          {[...tickerItems, ...tickerItems].map((item, idx) => (
            <span key={`${item}-${idx}`} className="rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-black uppercase tracking-wide text-blue-700">
              ✦ {item}
            </span>
          ))}
        </div>
      </div>

      <section className="relative overflow-hidden">
        <div className="absolute left-1/2 top-[-220px] h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-sky-200/70 blur-3xl" />
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-16 lg:grid-cols-[1fr_0.9fr] lg:px-8 lg:py-24">
          <div className="relative z-10 flex flex-col justify-center">
            <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-blue-100 bg-white px-4 py-2 text-sm font-black text-blue-700 shadow-sm">
              💧 Demo comercial lista para enseñar
            </div>
            <h1 className="max-w-4xl text-5xl font-black tracking-[-0.055em] text-[#061b3a] md:text-7xl">
              Una página bonita que también captura prospectos.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 md:text-xl">
              Esta es una demo genérica: muestra cómo un negocio puede explicar su servicio, resolver dudas y convertir mensajes de Facebook/Instagram en leads listos para cotizar o agendar.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#demo" className="rounded-2xl bg-[#0b63f6] px-6 py-4 text-center text-sm font-black text-white shadow-xl shadow-blue-200 hover:bg-[#064fc5]">
                Ver flujo de lead →
              </a>
              <a href="#video" className="rounded-2xl border border-sky-200 bg-sky-50 px-6 py-4 text-center text-sm font-black text-[#083b82] shadow-sm hover:bg-sky-100">
                Ver video
              </a>
              <a href="#backoffice" className="rounded-2xl border border-blue-100 bg-white px-6 py-4 text-center text-sm font-black text-[#083b82] shadow-sm hover:bg-blue-50">
                Ver backoffice
              </a>
            </div>
            <div className="mt-10 grid max-w-2xl grid-cols-3 gap-3">
              <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-blue-100">
                <div className="text-2xl font-black">24/7</div>
                <div className="text-xs font-bold text-slate-500">respuesta inicial</div>
              </div>
              <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-blue-100">
                <div className="text-2xl font-black">6</div>
                <div className="text-xs font-bold text-slate-500">datos clave del lead</div>
              </div>
              <div className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-blue-100">
                <div className="text-2xl font-black">1</div>
                <div className="text-xs font-bold text-slate-500">inbox para seguimiento</div>
              </div>
            </div>
          </div>

          <div className="relative z-10">
            <div className="pulse-glow floaty overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#0b63f6] via-[#07a7d8] to-[#7dd3fc] p-2 shadow-2xl shadow-blue-200">
              <div className="rounded-[2rem] bg-white p-3">
                <img src="/demo-assets/hero-water.png" alt="Cocina moderna con agua purificada" className="h-[290px] w-full rounded-[1.6rem] object-cover md:h-[360px]" />
                <div className="grid gap-3 p-4 md:grid-cols-3">
                  {['Página', 'Agente', 'Backoffice'].map((x) => <div key={x} className="rounded-2xl bg-blue-50 p-3 text-center text-xs font-black text-blue-700">{x}</div>)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-5 pb-16 lg:grid-cols-3 lg:px-8">
        {gallery.map(([src, title, text]) => (
          <article key={title} className="overflow-hidden rounded-[2rem] border border-blue-100 bg-white shadow-sm">
            <img src={src} alt={title} className="h-56 w-full object-cover" />
            <div className="p-5">
              <h3 className="text-lg font-black text-[#061b3a]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
            </div>
          </article>
        ))}
      </section>

      <section id="video" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <div className="text-xs font-black uppercase tracking-[0.25em] text-blue-500">Video demo</div>
            <h2 className="mt-3 text-4xl font-black tracking-tight text-[#061b3a] md:text-5xl">En 15 segundos se entiende todo el sistema.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-600">Este clip animado muestra el antes/después: página que vende, agente que califica y backoffice que organiza el cierre.</p>
            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              {['Impacto visual', 'Explicación rápida', 'Demo vendible'].map((x) => (
                <div key={x} className="drop-in rounded-2xl bg-white px-4 py-3 text-sm font-black text-[#083b82] shadow-sm ring-1 ring-blue-100">✓ {x}</div>
              ))}
            </div>
          </div>
          <div className="relative overflow-hidden rounded-[2.5rem] bg-[#082452] p-3 shadow-2xl shadow-blue-200">
            <div className="absolute left-6 top-6 z-10 rounded-full bg-white/90 px-4 py-2 text-xs font-black text-blue-700 shadow-lg">Video automático</div>
            <img src="/demo-assets/lead-agent-demo-video.webp" alt="Video animado de la demo página, agente y backoffice" className="h-auto w-full rounded-[2rem]" />
          </div>
        </div>
      </section>

      <section id="problema" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="text-xs font-black uppercase tracking-[0.25em] text-blue-500">¿Te suena familiar?</div>
          <h2 className="mt-3 text-4xl font-black tracking-tight text-[#061b3a] md:text-5xl">El problema no es falta de interés. Es falta de seguimiento.</h2>
          <p className="mt-4 text-lg text-slate-600">Una landing puede verse bonita, pero si no captura y ordena leads, sigue dejando dinero en la mesa.</p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {painPoints.map(([title, text]) => (
            <div key={title} className="rounded-[1.75rem] border border-blue-100 bg-white p-6 shadow-sm">
              <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-blue-50 text-xl text-blue-500">•</div>
              <h3 className="text-lg font-black text-[#061b3a]">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="como-funciona" className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            <div>
              <div className="text-xs font-black uppercase tracking-[0.25em] text-blue-500">Solo 3 pasos</div>
              <h2 className="mt-3 text-4xl font-black tracking-tight text-[#061b3a] md:text-5xl">De mensaje suelto a lead ordenado.</h2>
              <p className="mt-4 text-lg leading-8 text-slate-600">El objetivo de la demo es que el prospecto entienda el sistema sin tocar todavía su marca real.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {steps.map(([num, title, text]) => (
                <div key={title} className="rounded-[1.75rem] bg-[#f4f8ff] p-6 ring-1 ring-blue-100">
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-[#0b63f6] text-sm font-black text-white">{num}</div>
                  <h3 className="mt-5 text-xl font-black text-[#061b3a]">{title}</h3>
                  <p className="mt-3 text-sm leading-6 text-slate-600">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="demo" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="rounded-[2.5rem] bg-[#082452] p-4 shadow-2xl shadow-blue-200 md:p-6">
          <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-[2rem] bg-white p-5 md:p-7">
              <div className="mb-5 flex items-center justify-between border-b border-slate-100 pb-5">
                <div>
                  <div className="text-sm font-black text-[#061b3a]">Conversación simulada</div>
                  <div className="text-xs font-semibold text-slate-500">Ejemplo de mensaje desde anuncio o DM</div>
                </div>
                <div className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">Lead detectado</div>
              </div>
              <div className="space-y-3 rounded-[1.5rem] bg-slate-50 p-4">
                {demoMessages.map((m, idx) => (
                  <div key={idx} className={m.who === 'Prospecto' ? 'flex justify-end' : 'flex justify-start'}>
                    <div className={m.who === 'Prospecto'
                      ? 'max-w-[82%] rounded-2xl bg-[#0b63f6] px-4 py-3 text-sm font-medium text-white'
                      : 'max-w-[82%] rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800'}>
                      <div className="mb-1 text-[10px] font-black uppercase tracking-wide opacity-60">{m.who}</div>
                      {m.text}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <aside className="rounded-[2rem] bg-[#eaf5ff] p-5 md:p-7">
              <div className="text-sm font-black text-[#061b3a]">Resumen que recibe el negocio</div>
              <div className="mt-5 grid gap-3">
                {leadFields.map(([label, value]) => (
                  <div key={label} className="rounded-2xl bg-white px-4 py-3 shadow-sm">
                    <div className="text-[11px] font-black uppercase tracking-wide text-slate-400">{label}</div>
                    <div className="text-sm font-black text-[#061b3a]">{value}</div>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-2xl bg-[#0b63f6] p-4 text-sm font-bold leading-6 text-white">
                Siguiente paso: cotizar, tomar conversación o agendar visita desde el panel.
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section id="backoffice" className="bg-white py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-[0.95fr_1.05fr] lg:px-8">
          <div className="flex flex-col justify-center">
            <div className="text-xs font-black uppercase tracking-[0.25em] text-blue-500">Backoffice en vivo</div>
            <h2 className="mt-3 text-4xl font-black tracking-tight text-[#061b3a] md:text-5xl">El negocio no solo recibe chats. Recibe operación.</h2>
            <p className="mt-4 text-lg leading-8 text-slate-600">
              El panel muestra conversaciones, estado del lead, origen del canal y permite que un humano tome el control cuando conviene.
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {['Bandeja de conversaciones', 'Handoff humano', 'Origen: web / Instagram / Facebook', 'Seguimiento de leads'].map((x) => (
                <div key={x} className="rounded-2xl bg-[#f4f8ff] px-4 py-3 text-sm font-black text-[#083b82] ring-1 ring-blue-100">✓ {x}</div>
              ))}
            </div>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href={ADMIN_DEMO_URL} target="_blank" rel="noreferrer" className="rounded-2xl bg-[#0b63f6] px-6 py-4 text-center text-sm font-black text-white shadow-xl shadow-blue-200 hover:bg-[#064fc5]">
                Abrir backoffice en vivo →
              </a>
              <a href="#demo" className="rounded-2xl border border-blue-100 bg-white px-6 py-4 text-center text-sm font-black text-[#083b82] shadow-sm hover:bg-blue-50">
                Volver al flujo del cliente
              </a>
            </div>
            <p className="mt-4 text-xs font-semibold text-slate-400">El acceso al admin usa credenciales temporales compartidas por separado.</p>
          </div>
          <div className="rounded-[2.5rem] bg-[#f4f8ff] p-3 ring-1 ring-blue-100">
            <img src="/demo-assets/backoffice-dashboard.png" alt="Vista conceptual del backoffice" className="h-[360px] w-full rounded-[2rem] object-cover shadow-xl shadow-blue-100" />
            <div className="grid gap-3 p-4 md:grid-cols-3">
              <div className="rounded-2xl bg-white p-4 shadow-sm"><div className="text-2xl font-black">12</div><div className="text-xs font-bold text-slate-500">leads hoy</div></div>
              <div className="rounded-2xl bg-white p-4 shadow-sm"><div className="text-2xl font-black">4</div><div className="text-xs font-bold text-slate-500">esperan asesor</div></div>
              <div className="rounded-2xl bg-white p-4 shadow-sm"><div className="text-2xl font-black">78%</div><div className="text-xs font-bold text-slate-500">calificados</div></div>
            </div>
          </div>
        </div>
      </section>

      <section id="paquete" className="py-16">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="text-xs font-black uppercase tracking-[0.25em] text-blue-500">Lo que se puede vender</div>
            <h2 className="mt-3 text-4xl font-black tracking-tight text-[#061b3a] md:text-5xl">No solo un bot. Un mini sistema comercial.</h2>
            <p className="mt-4 text-lg text-slate-600">La página da confianza; el agente captura; el admin permite seguimiento humano.</p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {offerCards.map(([title, text]) => (
              <div key={title} className="rounded-[1.75rem] border border-blue-100 bg-white p-6 shadow-sm">
                <h3 className="text-xl font-black text-[#061b3a]">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-slate-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="rounded-[2.5rem] bg-gradient-to-br from-[#0b63f6] to-[#072e65] p-8 text-center text-white md:p-12">
          <div className="text-sm font-black uppercase tracking-[0.25em] text-sky-200">Demo editable</div>
          <h2 className="mx-auto mt-3 max-w-3xl text-4xl font-black tracking-tight md:text-5xl">Esta misma estructura se puede convertir en página real para cualquier negocio.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-blue-100">Primero mostramos cómo funciona. Si le gusta, después se adapta a su marca, servicios, cobertura, preguntas frecuentes y canales de Meta.</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <a href="#demo" className="inline-flex justify-center rounded-2xl bg-white px-6 py-4 text-sm font-black text-[#0b63f6] shadow-xl shadow-blue-900/20">Revisar demo otra vez</a>
            <a href={ADMIN_DEMO_URL} target="_blank" rel="noreferrer" className="inline-flex justify-center rounded-2xl border border-white/30 px-6 py-4 text-sm font-black text-white hover:bg-white/10">Abrir backoffice</a>
          </div>
        </div>
      </section>

      <ChatWidget />
    </main>
  );
}
