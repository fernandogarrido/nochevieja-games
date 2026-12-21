import os from 'node:os';
import { json } from '@/server/http';

export const dynamic = 'force-dynamic';

/** Devuelve las IP de la red local para generar QR que funcionen desde los móviles. */
export async function GET(req: Request) {
  const ips: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list ?? []) {
      if (i.family === 'IPv4' && !i.internal) ips.push(i.address);
    }
  }
  const url = new URL(req.url);
  return json({ ips, port: url.port || (url.protocol === 'https:' ? '443' : '80'), protocol: url.protocol.replace(':', '') });
}
