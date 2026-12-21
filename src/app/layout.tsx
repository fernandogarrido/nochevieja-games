import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Toaster } from '@/components/Toaster';
import { RegisterSW } from '@/components/RegisterSW';
import { asset } from '@/lib/base';

export const metadata: Metadata = {
  title: 'NOCHEVIEJA GAMES',
  description: 'Concurso de Nochevieja por equipos para jugar desde el móvil y verlo en la tele',
  applicationName: 'NOCHEVIEJA GAMES',
  appleWebApp: { capable: true, title: 'Nochevieja Games', statusBarStyle: 'black-translucent' },
  icons: { icon: asset('/icon-192.png'), apple: asset('/apple-touch-icon.png') },
  manifest: asset('/manifest.webmanifest'),
};

export const viewport: Viewport = {
  themeColor: '#07051a',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-dvh bg-stage antialiased">
        {children}
        <Toaster />
        <RegisterSW />
      </body>
    </html>
  );
}
