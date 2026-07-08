import { ChatWidget } from '@/components/ChatWidget';
import { OpenChatButton } from '@/components/OpenChatButton';
import { ADMIN_DEMO_URL, SiteHeader } from '@/components/SiteHeader';

const brand = 'AquaDemo';

const stats = [
  ['24/7', 'Respuesta inicial'],
  ['6 datos', 'Lead para cotizar'],
  ['3 min', 'Para precalificar'],
];

const pains = [
  ['01', 'Garrafones cada semana', 'Cargar, pedir, esperar y almacenar agua se vuelve una tarea fija en casa u oficina.'],
  ['02', 'Gasto que no se ve', 'Entre garrafones, propinas y compras urgentes, el costo mensual rara vez queda claro.'],
  ['03', 'Dudas de calidad', 'Sabor a plástico, cloro o sarro hacen que el cliente busque una solución más confiable.'],
  ['04', 'Seguimiento desordenado', 'El negocio recibe mensajes sueltos y pierde prospectos listos para cotizar.'],
];

const products = [
  {
    name: 'Purificador bajo tarja',
    tag: 'Casa',
    price: 'desde $4,900',
    suffix: ' instalado',
    image: '/demo-assets/renovacion/bajo-tarja.png',
    copy: 'Equipo compacto para cocina. Ideal para dejar de comprar garrafones y tener agua lista en el grifo.',
  },
  {
    name: 'Ósmosis inversa',
    tag: 'Familia · más pedido',
    price: '$7,900 – $12,900',
    image: '/demo-assets/renovacion/familia.png',
    featured: true,
    copy: 'Para zonas con agua dura, sabor fuerte o mayor exigencia de filtrado. Incluye revisión del punto de instalación.',
  },
  {
    name: 'Plan oficina',
    tag: 'Negocio',
    price: 'cotización por consumo',
    image: '/demo-assets/renovacion/grifo.png',
    copy: 'Para equipos, consultorios y negocios con alto consumo. El bot pide personas, zona y horario.',
  },
  {
    name: 'Mantenimiento',
    tag: 'Servicio',
    price: '$850 – $1,800',
    image: '/demo-assets/renovacion/instalacion.png',
    copy: 'Cambio de filtros, limpieza, revisión de flujo y detección de fugas para clientes existentes.',
  },
];

const calc = [
  ['4 garrafones / semana', '$1,120', 'al mes, estimado entre garrafones, propinas y compras urgentes.'],
  ['12 meses', '$13,440', 'visibles al año. El purificador se justifica frente a este gasto recurrente.'],
  ['2 personas cargando', '0 vueltas', 'al expendio. Agua lista en el grifo, sin pedidos ni almacenaje.'],
];

const steps = [
  ['01', 'Pregunta', 'El prospecto pregunta por precio, instalación o mantenimiento, a cualquier hora.'],
  ['02', 'Califica', 'El agente solicita casa/oficina/negocio, zona, consumo, teléfono y horario.'],
  ['03', 'Entrega', 'El backoffice muestra conversación, estado, canal y resumen para seguimiento.'],
];

const stories = [
  ['María · Casa', '“Quería dejar de pedir garrafones. El chat me pidió zona, consumo y horario; al día siguiente ya tenía cotización.”'],
  ['Daniel · Oficina', '“Antes nos llegaban mensajes sueltos. Ahora cada prospecto entra con resumen, interés y siguiente paso.”'],
  ['Laura · Consultorio', '“Nos gustó que el bot no solo responde: separa curiosos de clientes listos para agendar.”'],
];

export default function Home() {
  return (
    <main className="renovation-page min-h-screen bg-[#f3f8f8] text-[#07222e]">
      <div className="demo-strip">
        <div className="ren-wrap flex items-center justify-between gap-4 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">
          <span>Demo white-label · textos, precios y marca se personalizan por cliente</span>
          <a href={ADMIN_DEMO_URL} target="_blank" rel="noreferrer" className="border-b border-white/30 text-white">ver backoffice →</a>
        </div>
      </div>
      <SiteHeader />

      <section id="top" className="ren-hero relative overflow-hidden bg-[#07222e] text-[#f2fafb]">
        <video
          className="absolute inset-0 h-full w-full object-cover opacity-80 ren-kenburns"
          src="/demo-assets/video/water-lead-agent-demo.mp4"
          poster="/demo-assets/renovacion/hero.png"
          autoPlay
          muted
          loop
          playsInline
        />
        <div className="absolute inset-0 bg-[#041016]/72" />
        <div className="ren-wrap relative z-10 py-28 md:py-36">
          <div className="max-w-[680px]">
            <div className="ren-kick text-[#0fa3c2]">Página + bot + backoffice · purificadores</div>
            <h1 className="ren-h1 mt-5 text-[#f2fafb]">Deja de perder clientes que preguntan por <span className="text-[#0fa3c2]">agua</span>.</h1>
            <p className="mt-6 max-w-[58ch] text-lg leading-8 text-[#ecf8fa]/80">
              Una página comercial con bot operativo: explica productos, calcula interés, captura datos y entrega el lead listo para cotizar.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a className="ren-btn bg-[#0fa3c2] text-white ring-[#0fa3c2] hover:bg-white hover:text-[#07222e]" href="#productos">Ver productos</a>
              <a className="ren-btn bg-transparent text-white ring-white/35 hover:ring-white" href={ADMIN_DEMO_URL} target="_blank" rel="noreferrer">Abrir backoffice</a>
            </div>
            <div className="mt-12 flex border-t border-white/20 pt-5">
              {stats.map(([value, label], i) => (
                <div key={value} className={`flex-1 ${i ? 'border-l border-white/20 pl-6' : ''}`}>
                  <div className="font-display text-3xl font-black tracking-tight">{value}</div>
                  <div className="mt-1 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-white/60">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="problema" className="ren-sec">
        <div className="ren-wrap">
          <div className="ren-kick">El problema que sí entiende el cliente</div>
          <h2 className="ren-h2 mt-4">No vendes “un filtro”.<br />Vendes tranquilidad diaria.</h2>
          <p className="ren-lead mt-4">Menos explicación técnica, más razones concretas para pedir cotización hoy.</p>
          <div className="mt-12">
            {pains.map(([num, title, text], idx) => (
              <div key={num} className={`ren-prow ${idx === pains.length - 1 ? 'border-b' : ''}`}>
                <span className="font-mono text-sm font-semibold text-[#0fa3c2]">{num}</span>
                <h3 className="ren-pt">{title}</h3>
                <p className="m-0 text-[15.5px] leading-7 text-[#07222e]/60">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="productos" className="ren-sec pt-5">
        <div className="ren-wrap">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="ren-kick">Catálogo para cotizar</div>
              <h2 className="ren-h2 mt-4">Más productos en pantalla.<br />Más caminos al bot.</h2>
            </div>
            <OpenChatButton className="ren-btn bg-transparent text-[#07222e] ring-[#07222e]/15 hover:ring-[#07222e]">Probar flujo</OpenChatButton>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {products.map((product) => (
              <article key={product.name} className={`ren-product ${product.featured ? 'ren-product-featured' : ''}`}>
                <div className="-mx-6 -mt-6 mb-4 h-[150px] overflow-hidden rounded-t-[19px] bg-[#e9f1f2]">
                  <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                </div>
                <span className="ren-chip w-fit">{product.tag}</span>
                <h3 className="mt-4 text-[19px] font-bold tracking-tight">{product.name}</h3>
                <div className="font-display text-2xl font-black tracking-tight text-current">{product.price}<span className="text-sm font-medium opacity-55">{product.suffix}</span></div>
                <p className="min-h-[112px] text-sm leading-6 opacity-70">{product.copy}</p>
                <OpenChatButton className="mt-auto text-left text-sm font-bold text-current hover:text-[#0fa3c2]">Cotizar con bot →</OpenChatButton>
              </article>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-7 gap-y-3 rounded-[20px] border border-[#07222e]/15 bg-white px-7 py-5 text-sm font-medium text-[#07222e]/75">
            {['Diagnóstico rápido por chat', 'Instalación en una visita', 'Mantenimiento y filtros', 'Lead ordenado en backoffice'].map((x) => <span key={x}><b className="text-[#0fa3c2]">✓</b> {x}</span>)}
          </div>
        </div>
      </section>

      <section className="ren-sec bg-[#07222e] text-[#ecf6f8]">
        <div className="ren-wrap">
          <div className="ren-kick text-[#0fa3c2]">Calculadora demo</div>
          <h2 className="ren-h2 mt-4 text-[#ecf6f8]">Haz visible lo que el cliente<br />ya gasta.</h2>
          <p className="ren-lead mt-4 text-[#ecf6f8]/65">En vez de solo preguntar “¿quieres precio?”, el bot convierte consumo semanal en una razón clara para cotizar.</p>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {calc.map(([label, value, text]) => (
              <div key={label} className="rounded-[20px] border border-white/15 bg-white/[0.04] p-7">
                <div className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#0fa3c2]">{label}</div>
                <div className="font-display mt-4 text-5xl font-black tracking-tight">{value}</div>
                <p className="mt-3 text-sm leading-6 text-[#ecf6f8]/65">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="flujo" className="ren-sec">
        <div className="ren-wrap">
          <div className="ren-kick">Flujo simple</div>
          <h2 className="ren-h2 mt-4">Menos explicación. Más claridad.</h2>
          <p className="ren-lead mt-4">Visitante pregunta, bot califica, asesor recibe contexto y responde desde backoffice.</p>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {steps.map(([num, title, text]) => (
              <article key={num} className="relative overflow-hidden rounded-[20px] border border-[#07222e]/15 bg-white p-7">
                <span className="absolute -right-1 -top-7 font-display text-[110px] font-black leading-none text-[#07222e]/5">{num}</span>
                <div className="ren-kick">Paso {num}</div>
                <h3 className="mt-12 text-xl font-bold tracking-tight">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#07222e]/60">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="chat-lead" className="ren-sec pt-0">
        <div className="ren-wrap">
          <div className="ren-kick">Del chat al lead</div>
          <h2 className="ren-h2 mt-4">Así se ve una conversación<br />que termina en venta.</h2>
          <p className="ren-lead mt-4">El bot pregunta lo justo — tipo, zona, consumo, teléfono — y entrega un resumen listo para cotizar.</p>
          <div className="mt-11 grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="ren-chat-card">
              <div className="flex items-center gap-2 border-b border-[#07222e]/15 pb-3 text-sm font-bold"><span className="h-2 w-2 rounded-full bg-[#27b06a]" /> Asistente <span className="ren-chip ml-auto">web · fb · ig</span></div>
              <div className="ren-bubble-in">Hola, quiero dejar de comprar garrafones. ¿Qué me recomiendan?</div>
              <div className="ren-bubble-out">Claro. ¿Es para casa, oficina o negocio y en qué zona estás?</div>
              <div className="ren-bubble-in">Casa en Culiacán. Somos 4 personas.</div>
              <div className="ren-bubble-out">Te conviene bajo tarja u ósmosis. ¿A qué teléfono te contacta un asesor?</div>
            </div>
            <div>
              <div className="mb-4 flex items-center justify-center gap-3 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#0fa3c2]"><span className="h-px w-16 bg-[#07222e]/15" /> el bot entrega <span className="h-px w-16 bg-[#07222e]/15" /></div>
              <div className="relative rounded-[20px] border border-[#07222e]/15 bg-white p-6 shadow-[0_30px_70px_-38px_rgba(7,34,46,.45)]">
                <span className="absolute -top-3 right-5 rotate-2 rounded-lg bg-[#0fa3c2] px-3 py-2 font-mono text-[10px] font-black uppercase tracking-[0.14em] text-white">Lead caliente</span>
                {['Origen|Web / campaña', 'Tipo|Casa · Culiacán', 'Interés|Dejar garrafones', 'Sugerido|Bajo tarja / ósmosis', 'Teléfono|667 ··· 4821'].map((row) => {
                  const [l, v] = row.split('|');
                  return <div key={l} className="flex justify-between gap-4 border-b border-dashed border-[#07222e]/15 py-2 text-sm last:border-b-0"><span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#07222e]/60">{l}</span><span className="text-right font-bold">{v}</span></div>;
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="backoffice" className="ren-sec pt-0">
        <div className="ren-wrap grid items-center gap-12 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
            <div className="ren-kick">Backoffice en vivo</div>
            <h2 className="ren-h2 mt-4">El dueño no recibe caos. Recibe seguimiento.</h2>
            <p className="ren-lead mt-4">Conversaciones, origen del canal, resumen del lead, estado de atención y control humano desde un solo lugar.</p>
            <div className="my-7 flex flex-col gap-3 text-sm font-medium text-[#07222e]/75">
              {['Inbox de conversaciones', 'Lead resumido con interés y estado', 'Handoff humano cuando hace falta', 'Canal web / Facebook / Instagram'].map((x) => <span key={x}><b className="text-[#0fa3c2]">✓</b> {x}</span>)}
            </div>
            <div className="flex flex-wrap gap-3">
              <a className="ren-btn bg-[#07222e] text-white ring-[#07222e] hover:bg-[#0fa3c2] hover:ring-[#0fa3c2]" href={ADMIN_DEMO_URL} target="_blank" rel="noreferrer">Abrir backoffice →</a>
            </div>
          </div>
          <div className="overflow-hidden rounded-[22px] border border-[#07222e]/15 bg-white shadow-[0_30px_70px_-38px_rgba(7,34,46,.45)]">
            <img src="/demo-assets/renovacion/backoffice.png" alt="Backoffice renovado" className="h-full w-full object-cover" />
          </div>
        </div>
      </section>

      <section className="ren-sec pt-0">
        <div className="ren-wrap">
          <div className="flex items-center gap-3"><div className="ren-kick">Historias de ejemplo</div><span className="ren-chip">contenido de demo</span></div>
          <h2 className="ren-h2 mt-4">Prueba social sin fingir reseñas verificadas.</h2>
          <div className="mt-11 grid gap-4 md:grid-cols-3">
            {stories.map(([who, quote]) => (
              <article key={who} className="rounded-[20px] border border-[#07222e]/15 bg-white p-7 text-[15px] leading-7">
                <div className="text-[#0fa3c2] tracking-[3px]">★★★★★</div>
                <p className="mt-4">{quote}</p>
                <div className="mt-5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#07222e]/60">{who}</div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="demo" className="ren-sec pt-0">
        <div className="ren-wrap">
          <div className="rounded-[28px] bg-[#07222e] px-7 py-16 text-center text-[#ecf6f8] md:px-16">
            <div className="ren-kick text-[#0fa3c2]">Demo completa</div>
            <h2 className="ren-h2 mx-auto mt-4 max-w-4xl text-[#ecf6f8]">Página comercial, bot operativo<br />y backoffice. Todo conectado.</h2>
            <p className="ren-lead mx-auto mt-4 text-[#ecf6f8]/65">Enseña el flujo completo en una sola sesión: el prospecto pregunta y el lead llega listo para cotizar.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <OpenChatButton className="ren-btn bg-[#0fa3c2] text-white ring-[#0fa3c2] hover:bg-white hover:text-[#07222e]">Probar el bot</OpenChatButton>
              <a className="ren-btn bg-transparent text-white ring-white/30 hover:ring-white" href={ADMIN_DEMO_URL} target="_blank" rel="noreferrer">Abrir backoffice →</a>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#07222e]/15 pb-28 pt-8 text-sm text-[#07222e]/60">
        <div className="ren-wrap flex flex-wrap items-center justify-between gap-4"><b className="text-[#07222e]">{brand}</b><span>Textos y precios de demostración. En producción se usan datos reales del cliente.</span></div>
      </footer>

      <ChatWidget />
    </main>
  );
}
