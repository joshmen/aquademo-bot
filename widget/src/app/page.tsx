import { ChatWidget } from '@/components/ChatWidget';
import { ADMIN_DEMO_URL, SiteHeader } from '@/components/SiteHeader';

const proof = [
  ['24/7', 'respuesta inicial'],
  ['6 datos', 'lead para cotizar'],
  ['3 min', 'para precalificar'],
];

const pains = [
  ['Garrafones cada semana', 'Cargar, pedir, esperar y almacenar agua se vuelve una tarea fija en casa u oficina.'],
  ['Gasto que no se ve', 'Entre garrafones, propinas y compras urgentes, el costo mensual rara vez queda claro.'],
  ['Dudas de calidad', 'Sabor a plástico, cloro o sarro hacen que el cliente busque una solución más confiable.'],
  ['Seguimiento desordenado', 'El negocio recibe mensajes sueltos y pierde prospectos listos para cotizar.'],
];

const products = [
  {
    name: 'Purificador bajo tarja',
    tag: 'Casa',
    price: 'desde $4,900 instalado',
    copy: 'Equipo compacto para cocina. Ideal para dejar de comprar garrafones y tener agua lista en el grifo.',
  },
  {
    name: 'Ósmosis inversa',
    tag: 'Familia',
    price: '$7,900 – $12,900',
    copy: 'Para zonas con agua dura, sabor fuerte o mayor exigencia de filtrado. Incluye revisión del punto de instalación.',
  },
  {
    name: 'Plan oficina',
    tag: 'Negocio',
    price: 'cotización por consumo',
    copy: 'Solución para equipos de trabajo, consultorios y negocios con alto consumo. El bot pide personas, zona y horario.',
  },
  {
    name: 'Mantenimiento',
    tag: 'Servicio',
    price: '$850 – $1,800',
    copy: 'Cambio de filtros, limpieza, revisión de flujo y detección de fugas. Ideal para reactivar clientes existentes.',
  },
];

const savings = [
  ['4 garrafones/semana', '$1,120/mes estimado'],
  ['2 personas cargando', '0 vueltas al expendio'],
  ['12 meses', 'hasta $13,440 visible'],
];

const included = [
  'Diagnóstico rápido por chat',
  'Instalación en una visita',
  'Opciones para casa, oficina y negocio',
  'Mantenimiento y cambio de filtros',
  'Garantía a confirmar por asesor',
  'Lead ordenado en backoffice',
];

const stories = [
  ['María · casa', '“Quería dejar de pedir garrafones. El chat me pidió zona, consumo y horario; al día siguiente ya tenía cotización.”'],
  ['Daniel · oficina', '“Antes nos llegaban mensajes sueltos. Ahora cada prospecto entra con resumen, interés y siguiente paso.”'],
  ['Laura · consultorio', '“Nos gustó que el bot no solo responde: separa curiosos de clientes listos para agendar.”'],
];

const flow = [
  ['01', 'Pregunta', 'El prospecto pregunta por precio, instalación o mantenimiento.'],
  ['02', 'Califica', 'El agente solicita casa/oficina/negocio, zona, consumo, teléfono y horario.'],
  ['03', 'Entrega', 'El backoffice muestra conversación, estado, canal y resumen para seguimiento.'],
];

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f7fbff] text-[#071b34]">
      <SiteHeader />

      <section id="top" className="relative min-h-screen overflow-hidden bg-[#06172c] pt-32 text-white">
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
        <div className="absolute inset-0 bg-[#06172c]/74" />
        <div className="water-drop absolute left-[7%] top-[30%] h-10 w-7 rounded-b-full rounded-t-[2rem] bg-white/18 blur-[1px]" />
        <div className="water-drop absolute right-[12%] top-[22%] h-16 w-11 rounded-b-full rounded-t-[3rem] bg-cyan-200/18 blur-[1px] [animation-delay:1.4s]" />
        <div className="water-drop absolute bottom-[18%] right-[28%] h-8 w-6 rounded-b-full rounded-t-[2rem] bg-white/14 blur-[1px] [animation-delay:2.2s]" />

        <div className="relative mx-auto grid min-h-[calc(100vh-6rem)] max-w-7xl items-center gap-10 px-5 py-16 lg:grid-cols-[0.95fr_0.72fr] lg:px-8">
          <div className="max-w-3xl">
            <div className="reveal mb-6 w-fit border border-white/25 bg-white/12 px-4 py-2 text-xs font-black uppercase tracking-[0.22em] text-sky-100 shadow-sm backdrop-blur-xl">
              Página + bot + backoffice para purificadores
            </div>
            <h1 className="aqua-display reveal reveal-delay-1 text-5xl text-white drop-shadow-2xl md:text-7xl lg:text-8xl">
              Deja de perder clientes que preguntan por agua.
            </h1>
            <p className="reveal reveal-delay-2 mt-7 max-w-2xl text-lg font-medium leading-8 text-blue-50/90 md:text-xl">
              Una página comercial con bot operativo: explica productos, calcula interés, captura datos y entrega el lead listo para cotizar.
            </p>
            <div className="reveal reveal-delay-3 mt-9 flex flex-col gap-3 sm:flex-row">
              <a href="#productos" className="retail-button bg-white px-7 py-4 text-center text-[12px] font-black text-[#071b34] shadow-2xl shadow-blue-950/30 hover:bg-sky-50">
                Ver productos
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

          <aside className="reveal reveal-delay-2 hidden rounded-[2rem] border border-white/20 bg-white/14 p-5 shadow-2xl shadow-black/30 backdrop-blur-xl lg:block">
            <div className="rounded-[1.5rem] bg-white p-5 text-[#071b34]">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <div className="text-xs font-black uppercase tracking-[0.18em] text-[#0755b8]">Lead caliente</div>
                  <div className="mt-1 text-xl font-black">Casa · quiere dejar garrafones</div>
                </div>
                <span className="rounded-full bg-[#e8f8f6] px-3 py-1 text-xs font-black text-[#05756f]">Web</span>
              </div>
              <div className="mt-5 grid gap-3 text-sm font-bold text-slate-700">
                {['Zona: Culiacán', 'Interés: ósmosis inversa', 'Horario: tarde', 'Siguiente paso: cotizar instalación'].map((item) => (
                  <div key={item} className="rounded-2xl bg-[#f7fbff] px-4 py-3 ring-1 ring-blue-100">{item}</div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section id="problema" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:items-end">
          <div>
            <div className="section-kicker">El problema que sí entiende el cliente</div>
            <h2 className="aqua-heading mt-3 text-4xl md:text-5xl">No vendes “un filtro”. Vendes tranquilidad diaria.</h2>
          </div>
          <p className="text-lg leading-8 text-slate-600">
            La página debe hablar como negocio real: menos explicación técnica, más razones concretas para pedir cotización hoy.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {pains.map(([title, text]) => (
            <article key={title} className="lift-card rounded-[2rem] bg-white p-6 ring-1 ring-blue-100">
              <div className="mb-8 h-2 w-14 rounded-full bg-[#12bfd1]" />
              <h3 className="text-xl font-black">{title}</h3>
              <p className="mt-3 leading-7 text-slate-600">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="productos" className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="section-kicker">Catálogo para cotizar</div>
              <h2 className="aqua-heading mt-3 max-w-3xl text-4xl md:text-5xl">Más productos en pantalla. Más caminos al bot.</h2>
            </div>
            <a href="#demo" className="retail-button w-fit bg-[#071b34] px-6 py-4 text-xs font-black text-white hover:bg-[#0755b8]">Probar flujo</a>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {products.map((product) => (
              <article key={product.name} className="product-card group rounded-[2.25rem] bg-[#f7fbff] p-5 ring-1 ring-blue-100">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-[#0755b8] ring-1 ring-blue-100">{product.tag}</span>
                  <span className="h-3 w-3 rounded-full bg-[#12bfd1] transition group-hover:scale-[1.8]" />
                </div>
                <h3 className="mt-8 text-2xl font-black tracking-tight">{product.name}</h3>
                <p className="mt-3 text-sm font-black text-[#0755b8]">{product.price}</p>
                <p className="mt-4 min-h-[112px] leading-7 text-slate-600">{product.copy}</p>
                <a href="#demo" className="retail-button mt-5 block w-full rounded-xl border border-[#0755b8] bg-white px-4 py-3 text-center text-xs font-black text-[#0755b8] group-hover:bg-[#0755b8] group-hover:text-white">
                  Cotizar con bot
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="ahorro" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-stretch">
          <div className="rounded-[2.5rem] bg-[#071b34] p-8 text-white shadow-2xl shadow-blue-200">
            <div className="section-kicker text-sky-200">Calculadora demo</div>
            <h2 className="aqua-heading mt-3 text-4xl md:text-5xl">Haz visible lo que el cliente ya gasta.</h2>
            <p className="mt-5 text-lg leading-8 text-blue-50/85">
              En vez de solo preguntar “¿quieres precio?”, el bot puede convertir consumo semanal en una razón clara para cotizar.
            </p>
            <div className="mt-8 grid gap-3">
              {savings.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between rounded-2xl bg-white/10 px-5 py-4 text-sm font-black ring-1 ring-white/15">
                  <span>{label}</span>
                  <span className="text-sky-100">{value}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[2.5rem] bg-white p-8 ring-1 ring-blue-100">
            <div className="section-kicker">Todo incluido</div>
            <h3 className="mt-3 text-3xl font-black tracking-tight">La oferta se entiende rápido.</h3>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {included.map((item) => (
                <div key={item} className="rounded-2xl bg-[#f7fbff] px-5 py-4 font-bold text-slate-700 ring-1 ring-blue-100">✓ {item}</div>
              ))}
            </div>
            <p className="mt-6 text-sm leading-7 text-slate-500">
              Textos y precios son de demostración. Para producción se cambian por cobertura, productos y garantías reales del cliente.
            </p>
          </div>
        </div>
      </section>

      <section id="video" className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
        <div className="grid gap-8 rounded-[2.75rem] bg-white p-4 shadow-xl shadow-blue-100 ring-1 ring-blue-100 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:p-6">
          <div className="overflow-hidden rounded-[2.25rem] bg-[#06172c]">
            <video className="h-[360px] w-full object-cover md:h-[500px]" src="/demo-assets/video/water-lead-agent-demo.mp4" poster="/demo-assets/nano-banana/premium-hero.png" autoPlay muted loop playsInline controls />
          </div>
          <div className="px-3 py-6 lg:px-6">
            <div className="section-kicker">Video generado</div>
            <h2 className="aqua-heading mt-3 text-4xl md:text-5xl">Una demo que se entiende en segundos.</h2>
            <p className="mt-5 text-lg leading-8 text-slate-600">
              El video vende la idea; las secciones nuevas venden el servicio. El bot queda como siguiente paso natural.
            </p>
          </div>
        </div>
      </section>

      <section id="flujo" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div>
            <div className="section-kicker">Flujo simple</div>
            <h2 className="aqua-heading mt-3 text-4xl md:text-5xl">Menos explicación. Más claridad.</h2>
          </div>
          <p className="text-lg leading-8 text-slate-600">
            La venta queda clara: visitante pregunta, bot califica, asesor recibe contexto y responde desde backoffice.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {flow.map(([num, title, text]) => (
            <article key={num} className="lift-card rounded-[2rem] bg-white p-7 ring-1 ring-blue-100">
              <div className="text-sm font-black text-[#0755b8]">{num}</div>
              <h3 className="mt-8 text-2xl font-black">{title}</h3>
              <p className="mt-3 leading-7 text-slate-600">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="historias" className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="section-kicker">Historias de ejemplo para demo</div>
          <h2 className="aqua-heading mt-3 max-w-4xl text-4xl md:text-5xl">Prueba social sin fingir reseñas verificadas.</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {stories.map(([who, quote]) => (
              <article key={who} className="lift-card rounded-[2rem] bg-[#f7fbff] p-7 ring-1 ring-blue-100">
                <div className="text-2xl tracking-[0.18em] text-[#0755b8]">★★★★★</div>
                <p className="mt-6 min-h-[120px] text-lg font-bold leading-8 text-[#071b34]">{quote}</p>
                <div className="mt-6 border-t border-blue-100 pt-4 text-sm font-black text-slate-600">{who}</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="backoffice" className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div className="reveal overflow-hidden rounded-[2.5rem] bg-[#071b34] p-3 shadow-2xl shadow-blue-100">
            <img src="/demo-assets/nano-banana/advisor-chat-mockup.png" alt="Backoffice para leads" className="h-[420px] w-full rounded-[2rem] object-cover opacity-95" />
          </div>
          <div>
            <div className="section-kicker">Backoffice en vivo</div>
            <h2 className="aqua-heading mt-3 text-4xl md:text-5xl">El dueño no recibe caos. Recibe seguimiento.</h2>
            <p className="mt-5 text-lg leading-8 text-slate-600">
              Conversaciones, origen del canal, resumen del lead, estado de atención y control humano desde un solo lugar.
            </p>
            <div className="mt-7 grid gap-3">
              {['Inbox de conversaciones', 'Lead resumido', 'Handoff humano', 'Canal web / Facebook / Instagram'].map((item) => (
                <div key={item} className="rounded-2xl border border-blue-100 bg-white px-5 py-4 text-sm font-black text-[#071b34]">✓ {item}</div>
              ))}
            </div>
            <a href={ADMIN_DEMO_URL} target="_blank" rel="noreferrer" className="retail-button mt-8 inline-flex rounded-xl bg-[#071b34] px-6 py-4 text-xs font-black text-white hover:bg-[#0755b8]">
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
              <div className="max-w-[78%] rounded-3xl bg-white/10 px-5 py-4 text-sm">Hola, quiero dejar de comprar garrafones. ¿Qué me recomiendan?</div>
              <div className="ml-auto max-w-[78%] rounded-3xl bg-[#0755b8] px-5 py-4 text-sm">Claro. ¿Es para casa, oficina o negocio y en qué zona estás?</div>
              <div className="max-w-[78%] rounded-3xl bg-white/10 px-5 py-4 text-sm">Casa en Culiacán. Somos 4 personas.</div>
              <div className="ml-auto max-w-[78%] rounded-3xl bg-[#0755b8] px-5 py-4 text-sm">Perfecto. Te conviene revisar bajo tarja u ósmosis. ¿A qué teléfono te contacta un asesor?</div>
            </div>
          </div>
          <aside className="rounded-[2.5rem] bg-white p-7 shadow-sm ring-1 ring-blue-100">
            <div className="section-kicker">Lead listo</div>
            <h3 className="mt-3 text-3xl font-black">Resumen para cotizar</h3>
            <div className="mt-6 grid gap-3 text-sm">
              {['Origen: Web / campaña', 'Tipo: Casa', 'Interés: dejar garrafones', 'Producto sugerido: bajo tarja / ósmosis', 'Estado: caliente'].map((item) => (
                <div key={item} className="rounded-2xl bg-[#f7fbff] px-4 py-3 font-bold text-slate-700">{item}</div>
              ))}
            </div>
          </aside>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 lg:px-8">
        <div className="rounded-[2.5rem] bg-[#0755b8] p-8 text-center text-white md:p-12">
          <h2 className="aqua-heading mx-auto max-w-3xl text-4xl md:text-5xl">Ahora sí se ve como demo vendible.</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-blue-100">Página comercial, bot operativo y backoffice listo para enseñar el flujo completo.</p>
        </div>
      </section>

      <ChatWidget />
    </main>
  );
}
