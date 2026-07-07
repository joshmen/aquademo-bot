import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Demo página + agente de leads',
  description: 'Landing generica para mostrar como una pagina bonita y un agente convierten mensajes en prospectos',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
