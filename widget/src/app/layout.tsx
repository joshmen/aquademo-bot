import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Demo agente de leads',
  description: 'Demo generica para mostrar como un agente convierte mensajes en prospectos',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
