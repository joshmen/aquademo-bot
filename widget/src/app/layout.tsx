import type { Metadata, Viewport } from 'next';
import type { CSSProperties } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'AquaDemo · página + agente de leads',
  description:
    'Demo white-label: una página comercial con bot operativo que califica prospectos y entrega el lead listo para cotizar.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

/** Color de acento de la marca. Se personaliza por cliente sin tocar el CSS. */
const ACCENT = process.env.NEXT_PUBLIC_ACCENT || '#0B72C4';

/**
 * Modo cliente: oculta la barra de demo, los chips y los descargos (`.demo-only`).
 * `NEXT_PUBLIC_MODO_CLIENTE` es el nombre anterior; se mantiene por compatibilidad.
 */
const CLIENT_MODE =
  process.env.NEXT_PUBLIC_CLIENT_MODE === '1' || process.env.NEXT_PUBLIC_MODO_CLIENTE === '1';

/**
 * `?cliente=1` activa el modo cliente en caliente, para enseñar la demo sin rebuild.
 * Corre antes de pintar (primer hijo de <body>) para que no se vea el parpadeo de la
 * barra de demo. No usa `next/navigation` porque eso obligaría a hidratar primero.
 */
const CLIENT_MODE_SCRIPT = `try{if(new URLSearchParams(location.search).get('cliente')==='1'){document.body.classList.add('cmode')}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body
        className={CLIENT_MODE ? 'cmode' : undefined}
        style={{ '--acc': ACCENT } as CSSProperties}
      >
        <script dangerouslySetInnerHTML={{ __html: CLIENT_MODE_SCRIPT }} />
        {children}
      </body>
    </html>
  );
}
