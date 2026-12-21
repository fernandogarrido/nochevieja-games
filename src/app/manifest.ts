import type { MetadataRoute } from 'next';
import { asset } from '@/lib/base';

export const dynamic = 'force-static';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'NOCHEVIEJA GAMES',
    short_name: 'Nochevieja',
    description: 'El gran concurso de Nochevieja de nuestro grupo',
    id: asset('/'),
    start_url: asset('/'),
    scope: asset('/'),
    display: 'standalone',
    orientation: 'any',
    background_color: '#07051a',
    theme_color: '#07051a',
    lang: 'es',
    icons: [
      { src: asset('/icon-192.png'), sizes: '192x192', type: 'image/png' },
      { src: asset('/icon-512.png'), sizes: '512x512', type: 'image/png' },
      { src: asset('/icon-maskable-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
