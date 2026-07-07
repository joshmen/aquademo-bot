import { ChatWidget } from '@/components/ChatWidget';

const ADMIN_DEMO_URL = 'https://collaboration-throwing-ice-modems.trycloudflare.com';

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
      <nav className="fixed left-0 right-0 top-0 z-40 border-b border-white/50 bg-white/75 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-[#0b63f6]" />
            <div className="leading-tight">
              <div className="text-sm font-black">AquaDemo</div>
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">white-label</div>
            </div>
          </div>
          <div className="hidden gap-8 text-sm font-bold text-slate-600 md:flex">
            <a href="#flujo" className="hover:text-[#0b63f6]">Flujo</a>
            <a href="#video" className="hover:text-[#0b63f6]">Video</a>
            <a href="#backoffice" className="hover:text-[#0b63f6]">Backoffice</a>
            <a href="#demo" className="hover:text-[#0b63f6]">Demo</a>
          </div>
          <a href="#demo" className="rounded-full bg-[#071b34] px-5 py-2.5 text-sm font-black text-white hover:bg-[#0b63f6]">
            Ver demo
          </a>
        </div>
      </nav>

      <section className="relative overflow-hidden pt-24">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(14,165,233,0.20),transparent_34%),radial-gradient(circle_at_90%_20%,rgba(11,99,246,0.14),transparent_30%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-14 lg:grid-cols-[0.9fr_1.1fr] lg:px-8 lg:py-24">
          <div className="flex flex-col justify-center">
            <div className="mb-5 w-fit rounded-full border border-blue-100 bg-white px-4 py-2 text-xs font-black uppercase tracking-[0.18em] text-[#0b63f6] shadow-sm">
              Página + agente + operación
            </div>
            <h1 className="max-w-3xl text-5xl font-black tracking-[-0.06em] text-[#06172c] md:text-7xl">
              Convierte mensajes en cotizaciones listas.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Una demo visual para explicar cómo funciona: el cliente pregunta, el agente califica y el negocio recibe el lead ordenado.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#flujo" className="rounded-2xl bg-[#0b63f6] px-6 py-4 text-center text-sm font-black text-white shadow-xl shadow-blue-200 hover:bg-[#0754d4]">
                Ver cómo funciona
              </a>
              <a href={ADMIN_DEMO_URL} target="_blank" rel="noreferrer" className="rounded-2xl border border-blue-100 bg-white px-6 py-4 text-center text-sm font-black text-[#071b34] shadow-sm hover:bg-blue-50">
                Abrir backoffice
              </a>
            </div>
            <div className="mt-10 grid max-w-xl grid-cols-3 gap-3">
              {proof.map(([value, label]) => (
                <div key={value} className="rounded-3xl border border-blue-100 bg-white/80 p-4 shadow-sm backdrop-blur">
                  <div className="text-xl font-black text-[#06172c]">{value}</div>
                  <div className="mt-1 text-xs font-bold text-slate-500">{label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-[3rem] bg-gradient-to-br from-sky-200 via-blue-100 to-white blur-2xl" />
            <div className="relative overflow-hidden rounded-[2.5rem] bg-white p-3 shadow-2xl shadow-blue-200/70 ring-1 ring-blue-100">
              <img src="/demo-assets/nano-banana/premium-hero.png" alt="Servicio premium de agua" className="h-[430px] w-full rounded-[2rem] object-cover" />
              <div className="absolute bottom-8 left-8 right-8 rounded-[1.75rem] bg-white/88 p-5 shadow-xl backdrop-blur-xl">
                <div className="text-xs font-black uppercase tracking-[0.2em] text-[#0b63f6]">Lead nuevo</div>
                <div className="mt-2 text-2xl font-black text-[#06172c]">Casa · quiere cotización</div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-blue-100"><div className="h-full w-[78%] rounded-full bg-[#0b63f6]" /></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="video" className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <div className="grid gap-8 rounded-[2.75rem] bg-white p-4 shadow-xl shadow-blue-100 ring-1 ring-blue-100 lg:grid-cols-[1.15fr_0.85fr] lg:p-6 lg:items-center">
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
            <h2 className="mt-3 text-4xl font-black tracking-tight md:text-5xl">Una demo que se entiende en segundos.</h2>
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
            <h2 className="mt-3 text-4xl font-black tracking-tight md:text-5xl">Menos explicación. Más claridad.</h2>
          </div>
          <p className="text-lg leading-8 text-slate-600">
            La demo ya no intenta impresionar con efectos; enseña el valor en tres pasos y deja que el prospecto vea el panel en vivo.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {flow.map(([num, title, text]) => (
            <article key={num} className="rounded-[2rem] bg-white p-7 shadow-sm ring-1 ring-blue-100">
              <div className="text-sm font-black text-[#0b63f6]">{num}</div>
              <h3 className="mt-8 text-2xl font-black">{title}</h3>
              <p className="mt-3 leading-7 text-slate-600">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="backoffice" className="bg-white py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:items-center">
          <div className="overflow-hidden rounded-[2.5rem] bg-[#071b34] p-3 shadow-2xl shadow-blue-100">
            <img src="/demo-assets/nano-banana/advisor-chat-mockup.png" alt="Backoffice para leads" className="h-[420px] w-full rounded-[2rem] object-cover opacity-95" />
          </div>
          <div>
            <div className="text-xs font-black uppercase tracking-[0.25em] text-[#0b63f6]">Backoffice en vivo</div>
            <h2 className="mt-3 text-4xl font-black tracking-tight md:text-5xl">El dueño no recibe caos. Recibe seguimiento.</h2>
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
          <h2 className="mx-auto max-w-3xl text-4xl font-black tracking-tight md:text-5xl">Esto se puede vender como página + agente + panel.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-blue-100">Primero se muestra genérico. Si le gusta, se adapta a su marca, servicios, cobertura y canales reales.</p>
        </div>
      </section>

      <ChatWidget />
    </main>
  );
}
