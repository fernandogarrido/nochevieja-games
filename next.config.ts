import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Permite abrir el servidor de desarrollo desde móviles de la red local
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.16.*.*', '*.local'],
  poweredByHeader: false,
};

export default nextConfig;
