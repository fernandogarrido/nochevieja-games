import type { NextConfig } from 'next';

const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');

const nextConfig: NextConfig = {
  // Web 100 % estática: se puede alojar gratis (GitHub Pages, Netlify, Cloudflare Pages…)
  output: 'export',
  trailingSlash: true,
  basePath: basePath || undefined,
  images: { unoptimized: true },
  // Permite abrir el servidor de desarrollo desde móviles de la red local
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.16.*.*', '*.local'],
  poweredByHeader: false,
};

export default nextConfig;
