import { ChatWidget } from '@/components/ChatWidget';

const ADMIN_DEMO_URL = 'https://gmt-live-exists-amenities.trycloudflare.com';

const flow = [
  ['01', 'Pregunta', 'El prospecto llega desde web, Instagram o Facebook.'],
  ['02', 'Califica', 'El agente pide necesidad, zona e intención.'],
  ['03', 'Entrega', 'El negocio recibe un lead listo para cotizar.'],
];

const proof = [
  ['24/7', 'respuesta inicial'],
  ['6 datos', 'para cotizar'],
  ['1 panel', 'para seguimiento'],
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f7fbff] text-[#071b34]">
      <nav className="fixed left-0 right-0 top-0 z-40 bg-white/94 shadow-sm backdrop-blur-xl">
        <div className="bg-[#0755b8] px-4 py-2 text-center text-[12px] font-semibold tracking-[0.08em] text-white">
          Demo white-label para atención, cotización y seguimiento de prospectos.
        </div>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="relative h-10 w-8 rounded-b-full rounded-t-[1.5rem] bg-gradient-to-b from-[#21c7e6] to-[#0755b8] shadow-md" />
            <div className="leading-none">
              <div className="aqua-heading text-2xl text-[#0755b8]">AquaDemo</div>
              <div className="mt-1 text-[10px] font-black uppercase tracking-[0.26em] text-slate-400">white-label</div>
            </div>
          </div>
          <div className="hidden gap-8 text-[12px] font-black uppercase tracking-[0.18em] text-slate-600 md:flex">
            <a href="#flujo" className="hover:text-[#0755b8]">Flujo</a>
            <a href="#video" className="hover:text-[#0755b8]">Video</a>
            <a href="#backoffice" className="hover:text-[#0755b8]">Backoffice</a>
            <a href="#demo" className="hover:text-[#0755b8]">Demo</a>
          </div>
          <a href="#demo" className="retail-button bg-[#0755b8] px-5 py-3 text-[11px] font-black text-white shadow-md hover:bg-[#12bfd1]">
            Ver demo
          </a>
        </div>
        <div className="h-2 bg-[#12bfd1]" />
      </nav>

      <section className="relative min-h-screen overflow-hidden bg-[#06172c] pt-32 text-white">
        <video
          className="animate-hero-video absolute inset-0 h-full w-full object-cover"
          src="/demo-assets/video/water-lead-agent-demo.mp4"
          poster="/demo-assets/nano-banana/premium-hero.png"
          autoPlay
          muted
          loop
          playsInline
          aria-label="Video demo de página, agente y backoffice"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#06172c]/92 via-[#06172c]/64 to-[#06172c]/22" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(14,165,233,0.28),transparent_32%),linear-gradient(to_top,rgba(6,23,44,0.92),transparent_45%)]" />
        <div className="water-drop absolute left-[7%] top-[30%] h-10 w-7 rounded-b-full rounded-t-[2rem] bg-white/18 blur-[1px]" />
        <div className="water-drop absolute right-[12%] top-[22%] h-16 w-11 rounded-b-full rounded-t-[3rem] bg-cyan-200/18 blur-[1px] [animation-delay:1.4s]" />
        <div className="water-drop absolute bottom-[18%] right-[28%] h-8 w-6 rounded-b-full rounded-t-[2rem] bg-white/14 blur-[1px] [animation-delay:2.2s]" />

        <div className="relative mx-auto flex min-h-[calc(100vh-6rem)] max-w-7xl items-center px-5 py-16 lg:px-8">
          <div className="max-w-3xl">
            <div className="reveal mb-6 w-fit border border-white/25 bg-white/12 px-4 py-2 text-xs font-black uppercase tracking-[0.22em] text-sky-100 shadow-sm backdrop-blur-xl">
              Página + agente + operación
            </div>
            <h1 className="aqua-display reveal reveal-delay-1 text-5xl text-white drop-shadow-2xl md:text-7xl lg:text-8xl">
              Convierte mensajes en cotizaciones listas.
            </h1>
            <p className="reveal reveal-delay-2 mt-7 max-w-2xl text-lg font-medium leading-8 text-blue-50/90 md:text-xl">
              Una demo visual para explicar cómo funciona: el cliente pregunta, el agente califica y el negocio recibe el lead ordenado.
            </p>
            <div className="reveal reveal-delay-3 mt-9 flex flex-col gap-3 sm:flex-row">
              <a href="#video" className="retail-button shine-card bg-white px-7 py-4 text-center text-[12px] font-black text-[#071b34] shadow-2xl shadow-blue-950/30 hover:bg-sky-50">
                Ver video completo
              </a>
              <a href={ADMIN_DEMO_URL} target="_blank" rel="noreferrer" className="retail-button border border-white/25 bg-white/12 px-7 py-4 text-center text-[12px] font-black text-white shadow-sm backdrop-blur-xl hover:bg-white/20">
                Abrir backoffice
              </a>
            </div>
            <div className="reveal reveal-delay-3 mt-12 grid max-w-xl grid-cols-3 gap-3">
              {proof.map(([value, label]) => (
                <div key={value} className="rounded-3xl border border-white/15 bg-white/12 p-4 shadow-sm backdrop-blur-xl">
                  <div className="text-2xl font-black text-white">{value}</div>
                  <div className="mt-1 text-xs font-bold text-blue-50/80">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-blue-50 backdrop-blur-xl md:block">
          Scroll para ver flujo + backoffice
        </div>
      </section>

      <section id="video" className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <div className="reveal pulse-premium grid gap-8 rounded-[2.75rem] bg-white p-4 shadow-xl shadow-blue-100 ring-1 ring-blue-100 lg:grid-cols-[1.15fr_0.85fr] lg:p-6 lg:items-center">
          <div className="overflow-hidden rounded-[2.25rem] bg-[#06172c]">
            <video
              className="h-[360px] w-full object-cover md:h-[500px]"
              src="/demo-assets/video/water-lead-agent-demo.mp4"
              poster="/demo-assets/nano-banana/premium-hero.png"
              autoPlay
              muted
              loop
              playsInline
              controls
            />
          </div>
          <div className="px-3 py-6 lg:px-6">
            <div className="text-xs font-black uppercase tracking-[0.25em] text-[#0b63f6]">Video generado</div>
            <h2 className="aqua-heading mt-3 text-4xl md:text-5xl">Una demo que se entiende en segundos.</h2>
            <p className="mt-5 text-lg leading-8 text-slate-600">
              Este clip muestra la promesa completa: una página que vende, un agente que atiende y un panel donde el negocio da seguimiento.
            </p>
            <div className="mt-7 rounded-3xl bg-[#f7fbff] p-5 text-sm font-bold leading-7 text-slate-600 ring-1 ring-blue-100">
              Generado con Gemini/Omni usando la misma línea visual de Nano Banana. Sin marca real, listo para adaptar por cliente.
            </div>
          </div>
        </div>
      </section>

      <section id="flujo" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div>
            <div className="text-xs font-black uppercase tracking-[0.25em] text-[#0b63f6]">Flujo simple</div>
            <h2 className="aqua-heading mt-3 text-4xl md:text-5xl">Menos explicación. Más claridad.</h2>
          </div>
          <p className="text-lg leading-8 text-slate-600">
            Una página con cara de negocio real: muestra el producto, contesta al prospecto y manda todo ordenado al panel.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {flow.map(([num, title, text]) => (
            <article key={num} className="reveal rounded-[2rem] bg-white p-7 shadow-sm ring-1 ring-blue-100 transition duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-blue-100">
              <div className="text-sm font-black text-[#0b63f6]">{num}</div>
              <h3 className="mt-8 text-2xl font-black">{title}</h3>
              <p className="mt-3 leading-7 text-slate-600">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="backoffice" className="bg-white py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:items-center">
          <div className="reveal overflow-hidden rounded-[2.5rem] bg-[#071b34] p-3 shadow-2xl shadow-blue-100">
            <img src="/demo-assets/nano-banana/advisor-chat-mockup.png" alt="Backoffice para leads" className="h-[420px] w-full rounded-[2rem] object-cover opacity-95" />
          </div>
          <div>
            <div className="text-xs font-black uppercase tracking-[0.25em] text-[#0b63f6]">Backoffice en vivo</div>
            <h2 className="aqua-heading mt-3 text-4xl md:text-5xl">El dueño no recibe caos. Recibe seguimiento.</h2>
            <p className="mt-5 text-lg leading-8 text-slate-600">
              Conversaciones, origen del canal, resumen del lead y opción de tomar el control humano desde un solo lugar.
            </p>
            <div className="mt-7 grid gap-3">
              {['Inbox de conversaciones', 'Lead resumido', 'Handoff humano', 'Canal web / Facebook / Instagram'].map((item) => (
                <div key={item} className="rounded-2xl border border-blue-100 bg-[#f7fbff] px-5 py-4 text-sm font-black text-[#071b34]">✓ {item}</div>
              ))}
            </div>
            <a href={ADMIN_DEMO_URL} target="_blank" rel="noreferrer" className="mt-8 inline-flex rounded-2xl bg-[#071b34] px-6 py-4 text-sm font-black text-white hover:bg-[#0b63f6]">
              Abrir backoffice en vivo →
            </a>
          </div>
        </div>
      </section>

      <section id="demo" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="grid gap-5 lg:grid-cols-[1fr_0.9fr]">
          <div className="rounded-[2.5rem] bg-[#071b34] p-6 text-white shadow-2xl shadow-blue-200">
            <div className="mb-6 text-sm font-black text-sky-200">Conversación simulada</div>
            <div className="space-y-3">
              <div className="max-w-[78%] rounded-3xl bg-white/10 px-5 py-4 text-sm">Hola, vi su anuncio. ¿Me pasan precio?</div>
              <div className="ml-auto max-w-[78%] rounded-3xl bg-[#0b63f6] px-5 py-4 text-sm">Claro. ¿Lo buscas para casa, oficina o negocio?</div>
              <div className="max-w-[78%] rounded-3xl bg-white/10 px-5 py-4 text-sm">Para casa. Quiero dejar de comprar garrafones.</div>
              <div className="ml-auto max-w-[78%] rounded-3xl bg-[#0b63f6] px-5 py-4 text-sm">Perfecto. ¿En qué zona estás y a qué teléfono te contactamos?</div>
            </div>
          </div>
          <aside className="rounded-[2.5rem] bg-white p-7 shadow-sm ring-1 ring-blue-100">
            <div className="text-sm font-black uppercase tracking-[0.22em] text-[#0b63f6]">Lead listo</div>
            <h3 className="mt-3 text-3xl font-black">Resumen para cotizar</h3>
            <div className="mt-6 grid gap-3 text-sm">
              {['Origen: Instagram/Facebook', 'Tipo: Casa', 'Interés: Cotización', 'Necesidad: dejar garrafones', 'Estado: caliente'].map((item) => (
                <div key={item} className="rounded-2xl bg-[#f7fbff] px-4 py-3 font-bold text-slate-700">{item}</div>
              ))}
            </div>
          </aside>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 lg:px-8">
        <div className="rounded-[2.5rem] bg-gradient-to-br from-[#0b63f6] to-[#06172c] p-8 text-center text-white md:p-12">
          <h2 className="aqua-heading mx-auto max-w-3xl text-4xl md:text-5xl">Esto se puede vender como página + agente + panel.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-blue-100">Primero se muestra genérico. Si le gusta, se adapta a su marca, servicios, cobertura y canales reales.</p>
        </div>
      </section>

      <ChatWidget />
    </main>
  );
}
