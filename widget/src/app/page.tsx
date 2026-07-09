import { ChatLauncher } from '@/components/ChatLauncher';
import { OpenChatButton } from '@/components/OpenChatButton';

const brand = 'AquaDemo';

// Backoffice real: en la demo apunta al túnel del admin (equivale a "Backoffice Concepto.dc.html").
const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL || 'https://gmt-live-exists-amenities.trycloudflare.com';

const VIDEO_SRC = '/demo-assets/video/water-lead-agent-demo.mp4';

// "Modo cliente": al presentar la demo a un cliente final se ocultan la barra DEMO
// WHITE-LABEL, los chips "contenido de demo" y el disclaimer del footer (`.demo-only`,
// que `globals.css` esconde bajo `.cmode`). Se activa con `?cliente=1` o con la env
// NEXT_PUBLIC_MODO_CLIENTE=1. Se resuelve en el servidor para que no haya parpadeo.
const MODO_CLIENTE_ENV = process.env.NEXT_PUBLIC_MODO_CLIENTE === '1';

function Drop({ size, fill = 'var(--acc)' }: { size: number; fill?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M12 2C12 2 5 10.2 5 15a7 7 0 0 0 14 0C19 10.2 12 2 12 2Z" style={{ fill }}></path>
    </svg>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ cliente?: string | string[] }>;
}) {
  const { cliente } = await searchParams;
  const modoCliente = MODO_CLIENTE_ENV || cliente === '1';

  return (
    <div className={modoCliente ? 'cmode' : undefined}>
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
            <a className="nlink" href="#productos">Productos</a>
            <a className="nlink" href="#flujo">Flujo</a>
            <a className="nlink" href="#backoffice">Backoffice</a>
          </div>
          <OpenChatButton className="btn btns">Probar el bot</OpenChatButton>
        </div>
      </div>

      <div className="hero" data-screen-label="Hero">
        <video className="hvid" src={VIDEO_SRC} poster="/demo-assets/renovacion/hero.png" autoPlay muted loop playsInline preload="auto" />
        <div className="hscrim"></div>
        <div className="wrap" style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ maxWidth: 660 }}>
            <div className="kick">Página + bot + backoffice · purificadores</div>
            <h1 className="h1">Deja de perder clientes que preguntan por <span className="aq">agua</span>.</h1>
            <p className="lead">Una página comercial con bot operativo: explica productos, calcula interés, captura datos y entrega el lead listo para cotizar.</p>
            <div className="fx ac gap12 mt16" style={{ marginTop: 30 }}>
              <a className="btn btnw" href="#productos">Ver productos</a>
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

      <div className="sec" id="problema" data-screen-label="Problema">
        <div className="wrap">
          <div className="kick">El problema que sí entiende el cliente</div>
          <h2 className="h2">No vendes &quot;un filtro&quot;.<br />Vendes tranquilidad diaria.</h2>
          <p className="lead">Menos explicación técnica, más razones concretas para pedir cotización hoy.</p>
          <div style={{ marginTop: 44 }}>
            <div className="prow"><span className="pn">01</span><h3 className="pt">Garrafones cada semana</h3><p className="pd">Cargar, pedir, esperar y almacenar agua se vuelve una tarea fija en casa u oficina.</p></div>
            <div className="prow"><span className="pn">02</span><h3 className="pt">Gasto que no se ve</h3><p className="pd">Entre garrafones, propinas y compras urgentes, el costo mensual rara vez queda claro.</p></div>
            <div className="prow"><span className="pn">03</span><h3 className="pt">Dudas de calidad</h3><p className="pd">Sabor a plástico, cloro o sarro hacen que el cliente busque una solución más confiable.</p></div>
            <div className="prow" style={{ borderBottom: '1px solid var(--line)' }}><span className="pn">04</span><h3 className="pt">Seguimiento desordenado</h3><p className="pd">El negocio recibe mensajes sueltos y pierde prospectos listos para cotizar.</p></div>
          </div>
        </div>
      </div>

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
            <div className="card prod">
              <div className="pimg"><img className="cover" src="/demo-assets/renovacion/bajo-tarja.png" alt="Purificador bajo tarja" /></div>
              <span className="chip" style={{ alignSelf: 'flex-start' }}>Casa</span>
              <h3 className="pt fs16" style={{ fontSize: 19, marginTop: 6 }}>Purificador bajo tarja</h3>
              <div className="price">desde $4,900<span style={{ fontSize: 13, fontWeight: 500, color: 'var(--mut)' }}> instalado</span></div>
              <p className="pdesc">Equipo compacto para cocina. Ideal para dejar de comprar garrafones y tener agua lista en el grifo.</p>
              <OpenChatButton className="plink">Cotizar con bot →</OpenChatButton>
            </div>
            <div className="card prod feat">
              <div className="pimg"><img className="cover" src="/demo-assets/renovacion/familia.png" alt="Familia sirviendo agua purificada" /></div>
              <span className="chip" style={{ alignSelf: 'flex-start' }}>Familia · más pedido</span>
              <h3 className="pt" style={{ fontSize: 19, marginTop: 6 }}>Ósmosis inversa</h3>
              <div className="price">$7,900 – $12,900</div>
              <p className="pdesc">Para zonas con agua dura, sabor fuerte o mayor exigencia de filtrado. Incluye revisión del punto de instalación.</p>
              <OpenChatButton className="plink">Cotizar con bot →</OpenChatButton>
            </div>
            <div className="card prod">
              <div className="pimg"><img className="cover" src="/demo-assets/renovacion/grifo.png" alt="Agua purificada en grifo" /></div>
              <span className="chip" style={{ alignSelf: 'flex-start' }}>Negocio</span>
              <h3 className="pt" style={{ fontSize: 19, marginTop: 6 }}>Plan oficina</h3>
              <div className="price" style={{ fontSize: 19, padding: '2px 0' }}>cotización por consumo</div>
              <p className="pdesc">Para equipos, consultorios y negocios con alto consumo. El bot pide personas, zona y horario.</p>
              <OpenChatButton className="plink">Cotizar con bot →</OpenChatButton>
            </div>
            <div className="card prod">
              <div className="pimg"><img className="cover" src="/demo-assets/renovacion/instalacion.png" alt="Técnico instalando purificador" /></div>
              <span className="chip" style={{ alignSelf: 'flex-start' }}>Servicio</span>
              <h3 className="pt" style={{ fontSize: 19, marginTop: 6 }}>Mantenimiento</h3>
              <div className="price">$850 – $1,800</div>
              <p className="pdesc">Cambio de filtros, limpieza, revisión de flujo y detección de fugas. Reactiva clientes existentes.</p>
              <OpenChatButton className="plink">Cotizar con bot →</OpenChatButton>
            </div>
          </div>
          <div className="card band">
            <span className="kick" style={{ marginRight: 8 }}>Todo incluido</span>
            <span className="ok"><span className="okm">✓</span>Diagnóstico por chat</span>
            <span className="ok"><span className="okm">✓</span>Instalación en una visita</span>
            <span className="ok"><span className="okm">✓</span>Casa, oficina y negocio</span>
            <span className="ok"><span className="okm">✓</span>Mantenimiento de filtros</span>
            <span className="ok"><span className="okm">✓</span>Garantía con asesor</span>
          </div>
        </div>
      </div>

      <div className="sec dark" data-screen-label="Calculadora">
        <div className="wrap">
          <div className="kick">Calculadora demo</div>
          <h2 className="h2">Haz visible lo que el cliente<br />ya gasta.</h2>
          <p className="lead dim">En vez de solo preguntar &quot;¿quieres precio?&quot;, el bot convierte consumo semanal en una razón clara para cotizar.</p>
          <div className="cgrid">
            <div className="calc"><div className="cl">4 garrafones / semana</div><div className="big">$1,120</div><div className="cs">al mes, estimado entre garrafones, propinas y compras urgentes.</div></div>
            <div className="calc"><div className="cl">12 meses</div><div className="big">$13,440</div><div className="cs">visibles al año. El purificador se paga solo frente a este gasto.</div></div>
            <div className="calc"><div className="cl">2 personas cargando</div><div className="big">0 vueltas</div><div className="cs">al expendio. Agua lista en el grifo, sin pedidos ni almacenaje.</div></div>
          </div>
        </div>
      </div>

      <div className="sec" id="flujo" data-screen-label="Flujo">
        <div className="wrap">
          <div className="kick">Flujo simple</div>
          <h2 className="h2">Menos explicación. Más claridad.</h2>
          <p className="lead">Visitante pregunta, bot califica, asesor recibe contexto y responde desde backoffice.</p>
          <div className="fgrid">
            <div className="card step"><span className="gn">01</span><span className="kick">Paso 01</span><h3 className="st">Pregunta</h3><p className="sd">El prospecto pregunta por precio, instalación o mantenimiento, a cualquier hora.</p></div>
            <div className="card step"><span className="gn">02</span><span className="kick">Paso 02</span><h3 className="st">Califica</h3><p className="sd">El agente solicita casa/oficina/negocio, zona, consumo, teléfono y horario.</p></div>
            <div className="card step"><span className="gn">03</span><span className="kick">Paso 03</span><h3 className="st">Entrega</h3><p className="sd">El backoffice muestra conversación, estado, canal y resumen para seguimiento.</p></div>
          </div>
        </div>
      </div>

      <div className="sec" id="chat-lead" style={{ paddingTop: 0 }} data-screen-label="Del chat al lead">
        <div className="wrap">
          <div className="kick">Del chat al lead</div>
          <h2 className="h2">Así se ve una conversación<br />que termina en venta.</h2>
          <p className="lead">El bot pregunta lo justo — tipo, zona, consumo, teléfono — y entrega un resumen listo para cotizar.</p>
          <div className="dgrid">
            <div className="card chat">
              <div className="chead"><span className="dot"></span><span>Asistente</span><span className="chip" style={{ marginLeft: 'auto' }}>web · fb · ig</span></div>
              <div className="bu in anim d1">Hola, quiero dejar de comprar garrafones. ¿Qué me recomiendan?</div>
              <div className="bu out anim d2">Claro. ¿Es para casa, oficina o negocio y en qué zona estás?</div>
              <div className="bu in anim d3">Casa en Culiacán. Somos 4 personas.</div>
              <div className="bu out anim d4">Te conviene bajo tarja u ósmosis. ¿A qué teléfono te contacta un asesor?</div>
            </div>
            <div>
              <div className="hand anim d5"><span className="hline"></span>el bot entrega<span className="hline"></span></div>
              <div className="card tick anim d6">
                <span className="stamp">Lead caliente</span>
                <div className="trow"><span className="tl">Origen</span><span className="tv">Web / campaña</span></div>
                <div className="trow"><span className="tl">Tipo</span><span className="tv">Casa · Culiacán</span></div>
                <div className="trow"><span className="tl">Interés</span><span className="tv">Dejar garrafones</span></div>
                <div className="trow"><span className="tl">Sugerido</span><span className="tv">Bajo tarja / ósmosis</span></div>
                <div className="trow" style={{ borderBottom: 0 }}><span className="tl">Teléfono</span><span className="tv">667 ··· 4821</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="sec" id="backoffice" style={{ paddingTop: 0 }} data-screen-label="Backoffice">
        <div className="wrap bgrid">
          <div>
            <div className="kick">Backoffice en vivo</div>
            <h2 className="h2">El dueño no recibe caos. Recibe seguimiento.</h2>
            <p className="lead">Conversaciones, origen del canal, resumen del lead, estado de atención y control humano desde un solo lugar.</p>
            <div className="oklist">
              <span className="ok"><span className="okm">✓</span>Inbox de conversaciones</span>
              <span className="ok"><span className="okm">✓</span>Lead resumido con interés y estado</span>
              <span className="ok"><span className="okm">✓</span>Handoff humano cuando hace falta</span>
              <span className="ok"><span className="okm">✓</span>Canal web / Facebook / Instagram</span>
            </div>
            <div className="fx ac gap12" style={{ flexWrap: 'wrap' }}>
              <a className="btn" href={ADMIN_URL} target="_blank" rel="noopener noreferrer">Abrir backoffice →</a>
            </div>
          </div>
          <div className="shot"><img className="cover" src="/demo-assets/renovacion/backoffice.png" alt="Backoffice en vivo" /></div>
        </div>
      </div>

      <div className="sec" style={{ paddingTop: 0 }} data-screen-label="Testimonios">
        <div className="wrap">
          <div className="fx ac gap12"><div className="kick">Historias de ejemplo</div><span className="chip demo-only">contenido de demo</span></div>
          <h2 className="h2">Prueba social sin fingir reseñas verificadas.</h2>
          <div className="tgrid">
            <div className="card quote"><div className="stars">★★★★★</div><p className="qtx">&quot;Quería dejar de pedir garrafones. El chat me pidió zona, consumo y horario; al día siguiente ya tenía cotización.&quot;</p><div className="who">María · Casa</div></div>
            <div className="card quote"><div className="stars">★★★★★</div><p className="qtx">&quot;Antes nos llegaban mensajes sueltos. Ahora cada prospecto entra con resumen, interés y siguiente paso.&quot;</p><div className="who">Daniel · Oficina</div></div>
            <div className="card quote"><div className="stars">★★★★★</div><p className="qtx">&quot;Nos gustó que el bot no solo responde: separa curiosos de clientes listos para agendar.&quot;</p><div className="who">Laura · Consultorio</div></div>
          </div>
        </div>
      </div>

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
    </div>
  );
}
