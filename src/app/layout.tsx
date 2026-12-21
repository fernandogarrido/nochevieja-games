import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Toaster } from '@/components/Toaster';
import { RegisterSW } from '@/components/RegisterSW';

export const metadata: Metadata = {
  title: 'NOCHEVIEJA GAMES',
  description: 'El gran concurso de Nochevieja de nuestro grupo',
  applicationName: 'NOCHEVIEJA GAMES',
  appleWebApp: { capable: true, title: 'Nochevieja Games', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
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
