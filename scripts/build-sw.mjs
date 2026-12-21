// Genera out/sw.js después de `next build`: guarda en caché TODA la app para que
// funcione sin internet una vez abierta (ideal para la noche del concurso).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const OUT = path.resolve('out');
const BASE = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');
if (!fs.existsSync(OUT)) throw new Error('No existe out/: ejecuta antes `next build`');

const files = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else files.push(p);
  }
};
walk(OUT);

const hash = crypto.createHash('sha256');
const urls = [];
for (const f of files.sort()) {
  const rel = '/' + path.relative(OUT, f).split(path.sep).join('/');
  if (rel === '/sw.js' || rel.endsWith('.map') || rel === '/404.html' || rel.startsWith('/404/') || rel.startsWith('/_not-found/')) continue;
  hash.update(rel).update(fs.readFileSync(f));
  // las páginas se piden como carpeta: /evento/ en vez de /evento/index.html
  urls.push(BASE + rel.replace(/(^|\/)index\.html$/, '$1'));
}
const version = hash.digest('hex').slice(0, 12);

const sw = `// Generado por scripts/build-sw.mjs — no editar a mano.
const CACHE = 'ng-${version}';
const BASE = ${JSON.stringify(BASE)};
const FILES = ${JSON.stringify(urls)};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('ng-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASE + '/')) return;
  if (req.mode === 'navigate') {
    // Páginas: primero la copia guardada (funciona sin internet); la búsqueda ?id= no cambia la página
    let p = url.pathname;
    if (!p.endsWith('/') && !p.split('/').pop().includes('.')) p += '/';
    e.respondWith(
      caches.match(p, { ignoreSearch: true })
        .then((r) => r || fetch(req))
        .catch(() => caches.match(BASE + '/')),
    );
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req)));
});
`;
fs.writeFileSync(path.join(OUT, 'sw.js'), sw);
console.log(`sw.js: ${urls.length} archivos en caché (versión ${version})`);
