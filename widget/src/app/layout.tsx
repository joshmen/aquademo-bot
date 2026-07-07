import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Chat widget demo',
  description: 'Widget de chat generico para demostraciones',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
