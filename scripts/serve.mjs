// Servidor estático mínimo para probar la carpeta out/ en local o en la wifi de casa.
// Uso: npm run build && npm run preview   →  http://localhost:4173
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('out');
const PORT = Number(process.env.PORT || 4173);
const BASE = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain',
};

http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (BASE && p.startsWith(BASE)) p = p.slice(BASE.length) || '/';
  let file = path.join(OUT, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) file = path.join(OUT, '404.html');
  res.writeHead(file.endsWith('404.html') && !p.startsWith('/404') ? 404 : 200, { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, '0.0.0.0', () => console.log(`NOCHEVIEJA GAMES en http://localhost:${PORT}${BASE}/`));
