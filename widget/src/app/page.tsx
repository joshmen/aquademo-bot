import { ChatLauncher } from '@/components/ChatLauncher';
import { GarrafonCalculator } from '@/components/GarrafonCalculator';
import { HeroVideo } from '@/components/HeroVideo';
import { OpenChatButton } from '@/components/OpenChatButton';
import { CATALOG, isService, money, productImageUrl } from '@/lib/catalog';

const brand = 'AquaDemo';

// Backoffice real. En la demo apunta al túnel del admin.
const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'http://localhost:3021';

const VIDEO_SRC = '/demo-assets/video/water-lead-agent-demo.mp4';
const HERO_VIDEO = '/demo-assets/video/hero-video.mp4';
// Cada poster es el primer frame real de su video correspondiente, para que no
// haya un salto visual entre la imagen estatica y el arranque del autoplay.
const HERO_POSTER = '/demo-assets/renovacion/hero-video-poster.jpg';
const VIDEO_POSTER = '/demo-assets/renovacion/water-lead-agent-demo-poster.jpg';

// El equipo estrella se pinta oscuro; el resto en blanco.
const FEATURED_ID = 'p5';

const PROBLEMS = [
  { n: '01', t: 'Garrafones cada semana', d: 'Cargar, pedir, esperar y almacenar agua se vuelve una tarea fija en casa u oficina.' },
  { n: '02', t: 'Gasto que no se ve', d: 'Entre garrafones, propinas y compras urgentes, el costo mensual rara vez queda claro.' },
  { n: '03', t: 'Dudas de calidad', d: 'Sabor a plástico, cloro o sarro hacen que el cliente busque una solución más confiable.' },
  { n: '04', t: 'Seguimiento desordenado', d: 'El negocio recibe mensajes sueltos y pierde prospectos listos para cotizar.' },
];

const STEPS = [
  { n: '01', t: 'Pregunta', d: 'El prospecto pregunta por precio, instalación o mantenimiento, a cualquier hora.' },
  { n: '02', t: 'Califica', d: 'El bot pide tipo de lugar, colonia, equipo de interés y teléfono. Solo lo que hace falta.' },
  { n: '03', t: 'Entrega', d: 'El backoffice recibe la conversación, la ficha del lead y el siguiente paso.' },
];

function Drop({ size, fill = 'var(--acc)' }: { size: number; fill?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2C12 2 5 10.2 5 15a7 7 0 0 0 14 0C19 10.2 12 2 12 2Z" style={{ fill }}></path>
    </svg>
  );
}

export default function Home() {
  return (
    <>
      <div id="top" data-screen-label="Barra demo" className="dbar demo-only">
        <div className="wrap dbin fx ac jb gap16">
          <span>DEMO WHITE-LABEL · textos, precios y marca se personalizan por cliente</span>
          <a className="dblink" href={ADMIN_URL} target="_blank" rel="noopener noreferrer">ver backoffice →</a>
        </div>
      </div>

      <div className="nav" data-screen-label="Navegación">
        <div className="wrap nin fx ac jb">
          <a href="#top" className="logo">
            <Drop size={24} />
            <span>{brand}</span>
            <span className="wl demo-only">white-label</span>
          </a>
          <div className="fx ac gap24">
            <a className="nlink" href="#problema">Problema</a>
            <a className="nlink" href="#productos">Catálogo</a>
            <a className="nlink" href="#flujo">Flujo</a>
            <a className="nlink" href="#backoffice">Backoffice</a>
          </div>
          <OpenChatButton className="btn btns">Probar el bot</OpenChatButton>
        </div>
      </div>

      {/* 1 · Hero */}
      <div className="hero" data-screen-label="Hero">
        <HeroVideo src={HERO_VIDEO} poster={HERO_POSTER} />
        <div className="wrap" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ maxWidth: 660 }}>
            <div className="kick">Página + bot + backoffice · purificadores</div>
            <h1 className="h1">Deja de perder clientes que preguntan por <span className="aq">agua</span>.</h1>
            <p className="lead">Una página comercial con bot operativo: explica el catálogo, califica la necesidad, captura los datos y entrega el lead listo para cotizar.</p>
            <div className="fx ac gap12" style={{ marginTop: 30 }}>
              <a className="btn btnw" href="#productos">Ver catálogo</a>
              <a className="btn btng" href={ADMIN_URL} target="_blank" rel="noopener noreferrer">Abrir backoffice</a>
            </div>
            <div className="stats">
              <div className="stat" style={{ borderLeft: 0, paddingLeft: 0 }}><div className="sn">24/7</div><div className="sl">Respuesta inicial</div></div>
              <div className="stat"><div className="sn">6 datos</div><div className="sl">Lead para cotizar</div></div>
              <div className="stat"><div className="sn">3 min</div><div className="sl">Para precalificar</div></div>
            </div>
          </div>
        </div>
      </div>

      {/* 2 · Problema (editorial numerado) */}
      <div className="sec" id="problema" data-screen-label="Problema">
        <div className="wrap">
          <div className="kick">El problema que sí entiende el cliente</div>
          <h2 className="h2">No vendes &quot;un filtro&quot;.<br />Vendes tranquilidad diaria.</h2>
          <p className="lead">Menos explicación técnica, más razones concretas para pedir cotización hoy.</p>
          <div style={{ marginTop: 44 }}>
            {PROBLEMS.map((p, i) => (
              <div key={p.n} className="prow" style={i === PROBLEMS.length - 1 ? { borderBottom: '1px solid var(--line)' } : undefined}>
                <span className="pn">{p.n}</span>
                <h3 className="pt">{p.t}</h3>
                <p className="pd">{p.d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3 · Catálogo (mismo catálogo que usa el bot y el backoffice) */}
      <div className="sec" id="productos" style={{ paddingTop: 20 }} data-screen-label="Catálogo">
        <div className="wrap">
          <div className="shead">
            <div>
              <div className="kick">Catálogo para cotizar</div>
              <h2 className="h2">Más productos en pantalla.<br />Más caminos al bot.</h2>
            </div>
            <OpenChatButton className="btn btng">Probar flujo</OpenChatButton>
          </div>
          <div className="pgrid">
            {CATALOG.map((p) => (
              <div key={p.id} className={p.id === FEATURED_ID ? 'card prod feat' : 'card prod'}>
                <div className="pimg"><img className="cover" src={productImageUrl(p.id)} alt={p.name} /></div>
                <span className="chip" style={{ alignSelf: 'flex-start' }}>{isService(p.id) ? 'Servicio' : 'Equipo'}</span>
                <h3 className="pt fs19">{p.name}</h3>
                <div className="price">{money(p.price)}</div>
                <p className="pdesc">{p.desc}</p>
                <OpenChatButton className="plink">Cotizar con bot →</OpenChatButton>
              </div>
            ))}
          </div>
          <div className="card band">
            <span className="kick" style={{ marginRight: 8 }}>Todo incluido</span>
            <span className="ok"><span className="okm">✓</span>Diagnóstico por chat</span>
            <span className="ok"><span className="okm">✓</span>Instalación en una visita</span>
            <span className="ok"><span className="okm">✓</span>Casa, oficina y negocio</span>
            <span className="ok"><span className="okm">✓</span>Mantenimiento de filtros</span>
            <span className="ok"><span className="okm">✓</span>Garantía con asesor</span>
          </div>
          <p className="pricenote demo-only">Precios de referencia de la demo. En producción salen de tu lista de precios.</p>
        </div>
      </div>

      {/* 4 · Calculadora de garrafones (única sección oscura del cuerpo) */}
      <div className="sec dark" id="calculadora" data-screen-label="Calculadora">
        <div className="wrap">
          <div className="kick">Calculadora de garrafones</div>
          <h2 className="h2">Haz visible lo que el cliente<br />ya gasta.</h2>
          <p className="lead dim">En vez de solo preguntar &quot;¿quieres precio?&quot;, el bot convierte el consumo semanal en una razón clara para cotizar.</p>
          <GarrafonCalculator />
        </div>
      </div>

      {/* 5 · Flujo */}
      <div className="sec" id="flujo" data-screen-label="Flujo">
        <div className="wrap">
          <div className="kick">Flujo simple</div>
          <h2 className="h2">Menos explicación. Más claridad.</h2>
          <p className="lead">Visitante pregunta, bot califica, asesor recibe contexto y responde desde el backoffice.</p>
          <div className="fgrid">
            {STEPS.map((s) => (
              <div key={s.n} className="card step">
                <span className="gn">{s.n}</span>
                <span className="kick">Paso {s.n}</span>
                <h3 className="st">{s.t}</h3>
                <p className="sd">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 6 · Video demo */}
      <div className="sec" id="video" style={{ paddingTop: 0 }} data-screen-label="Video demo">
        <div className="wrap">
          <div className="kick">Demo en video</div>
          <h2 className="h2">Del mensaje al lead,<br />en una sola pantalla.</h2>
          <p className="lead">La conversación completa: el visitante pregunta, el bot califica y el lead aparece en la bandeja.</p>
          <div className="vid">
            <video className="vfill" src={VIDEO_SRC} poster={VIDEO_POSTER} controls preload="metadata" playsInline />
          </div>
        </div>
      </div>

      {/* 7 · Backoffice */}
      <div className="sec" id="backoffice" style={{ paddingTop: 0 }} data-screen-label="Backoffice">
        <div className="wrap bgrid">
          <div>
            <div className="kick">Backoffice en vivo</div>
            <h2 className="h2">El dueño no recibe caos. Recibe seguimiento.</h2>
            <p className="lead">Conversaciones, origen del canal, ficha del lead, cotizaciones, agenda de visitas y control humano desde un solo lugar.</p>
            <div className="oklist">
              <span className="ok"><span className="okm">✓</span>Bandeja unificada de conversaciones</span>
              <span className="ok"><span className="okm">✓</span>Ficha del lead con interés y estado</span>
              <span className="ok"><span className="okm">✓</span>Cotizar y agendar sin salir del chat</span>
              <span className="ok"><span className="okm">✓</span>Canal web / WhatsApp / Facebook / Instagram</span>
            </div>
            <div className="fx ac gap12" style={{ flexWrap: 'wrap' }}>
              <a className="btn" href={ADMIN_URL} target="_blank" rel="noopener noreferrer">Abrir backoffice →</a>
            </div>
          </div>
          <div className="shot"><img className="cover" src="/demo-assets/renovacion/backoffice.png" alt="Backoffice en vivo" /></div>
        </div>
      </div>

      {/* 8 · Testimonios (marcados como demo) */}
      <div className="sec" style={{ paddingTop: 0 }} data-screen-label="Testimonios">
        <div className="wrap">
          <div className="fx ac gap12"><div className="kick">Historias de ejemplo</div><span className="chip demo-only">contenido de demo</span></div>
          <h2 className="h2">Prueba social sin fingir reseñas verificadas.</h2>
          <div className="tgrid">
            <div className="card quote"><div className="stars" aria-hidden="true">★★★★★</div><p className="qtx">&quot;Quería dejar de pedir garrafones. El chat me pidió zona, consumo y horario; al día siguiente ya tenía cotización.&quot;</p><div className="who">Testimonio de ejemplo · Casa</div></div>
            <div className="card quote"><div className="stars" aria-hidden="true">★★★★★</div><p className="qtx">&quot;Antes nos llegaban mensajes sueltos. Ahora cada prospecto entra con resumen, interés y siguiente paso.&quot;</p><div className="who">Testimonio de ejemplo · Oficina</div></div>
            <div className="card quote"><div className="stars" aria-hidden="true">★★★★★</div><p className="qtx">&quot;Nos gustó que el bot no solo responde: separa curiosos de clientes listos para agendar.&quot;</p><div className="who">Testimonio de ejemplo · Consultorio</div></div>
          </div>
        </div>
      </div>

      {/* 9 · CTA */}
      <div className="sec" id="demo" style={{ paddingTop: 0 }} data-screen-label="CTA final">
        <div className="wrap">
          <div className="dark cta">
            <div className="kick">Demo completa</div>
            <h2 className="h2" style={{ fontSize: 'clamp(34px,4vw,52px)' }}>Página comercial, bot operativo<br />y backoffice. Todo conectado.</h2>
            <p className="lead dim" style={{ margin: '0 auto', maxWidth: '52ch' }}>Enseña el flujo completo en una sola sesión: el prospecto pregunta y el lead llega listo para cotizar.</p>
            <div className="fx ac jc gap12" style={{ marginTop: 34 }}>
              <OpenChatButton className="btn btnw">Probar el bot</OpenChatButton>
              <a className="btn" style={{ borderColor: 'rgba(255,255,255,.3)' }} href={ADMIN_URL} target="_blank" rel="noopener noreferrer">Abrir backoffice →</a>
            </div>
          </div>
        </div>
      </div>

      <div className="foot" data-screen-label="Footer">
        <div className="wrap fx ac jb gap16">
          <span className="fx ac gap8"><Drop size={16} /><b>{brand}</b></span>
          <span className="demo-only">Textos y precios de demostración. En producción se usan cobertura, productos y garantías reales del cliente.</span>
        </div>
      </div>

      <ChatLauncher />
    </>
  );
}
