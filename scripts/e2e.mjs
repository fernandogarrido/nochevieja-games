// Prueba de extremo a extremo de la versión "solo móvil": sirve la carpeta out/ y juega
// con un iPhone simulado (vertical y horizontal), recarga, copia de seguridad y sin internet.
// Uso: npm run build && npm run e2e   (requiere playwright: npm i -D playwright)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const PORT = 4179;
const BASE = `http://localhost:${PORT}`;
const SHOTS = process.env.SHOTS_DIR || path.join(process.cwd(), 'test-results');
fs.mkdirSync(SHOTS, { recursive: true });

const server = spawn(process.execPath, ['scripts/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const errors = [];
const step = (name) => console.log(`• ${name}`);
const assert = (cond, msg) => {
  if (!cond) throw new Error(`FALLO: ${msg}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitServer() {
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {}
    await sleep(250);
  }
  throw new Error('El servidor estático no arrancó');
}

try {
  await waitServer();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], acceptDownloads: true });
  ctx.setDefaultTimeout(10000);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/youtube|vimeo|Failed to load resource/i.test(m.text()) && errors.push(m.text()));
  page.on('dialog', (d) => d.accept(d.type() === 'prompt' ? 'BORRAR' : undefined));
  const stage = page.locator('[data-stage]');
  const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`) });

  step('Crear concurso en el móvil');
  await page.goto(BASE);
  await page.getByRole('button', { name: /Crear concurso/ }).click();
  await page.getByRole('button', { name: 'Crear y configurar' }).click();
  await page.waitForURL(/\/evento\/\?id=/);
  const eventId = new URL(page.url()).searchParams.get('id');
  await page.getByText(/equipos y jugadores/i).waitFor();

  step('Equipos');
  const areas = page.locator('textarea');
  await areas.nth(0).fill('Ana\nBea\nCarlos\nDani\nEva\nFer');
  await areas.nth(1).fill('Gema\nHugo\nIrene\nJavi\nKike\nLaura');
  await areas.nth(2).fill('Marta\nNacho\nÓscar\nPaula\nQuique\nRaúl');
  await page.getByRole('button', { name: '💾 Guardar cambios' }).first().click();
  await page.getByText('Guardado').first().waitFor();
  await shot('movil-equipos');

  step('Contenido: frase y foto');
  await page.getByRole('button', { name: /Contenido/ }).click();
  await page.getByRole('button', { name: '💬 Frases' }).click();
  await page.getByRole('button', { name: '＋ Añadir' }).click();
  await page.getByRole('dialog').locator('textarea, input').first().fill('Yo esta noche me retiro pronto');
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click();
  await page.getByText('Yo esta noche me retiro pronto').first().waitFor();
  await page.getByRole('button', { name: '📸 Fotos' }).click();
  await page.locator('input[type=file][accept="image/*"]').setInputFiles('public/icon-512.png');
  await page.getByText('Datos de la foto').waitFor();
  await page.getByRole('dialog').locator('input').first().fill('Eva');
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click();
  await page.locator('img[src^="blob:"]').first().waitFor();

  step('Concurso en vertical: rosco con la respuesta oculta');
  await page.getByRole('button', { name: '▶ Concurso' }).click();
  await stage.waitFor();
  await page.getByRole('button', { name: /Escaleta/ }).click();
  await page.getByRole('button', { name: '▶ Jugar' }).first().click();
  const begin = page.getByRole('button', { name: /Empezar el rosco|Comenzar|▶ Empezar/ });
  if (await begin.count()) await begin.first().click();
  const hold = page.getByRole('button', { name: /Respuesta: mantén pulsado/ });
  await hold.waitFor();
  assert(!(await hold.innerText()).includes('Atenas'), 'la respuesta está oculta hasta pulsar');
  await stage.getByText(/Empieza por/i).first().waitFor();
  const stageText = await stage.innerText();
  assert(!stageText.includes('Atenas'), 'el escenario no muestra la respuesta');
  await hold.scrollIntoViewIfNeeded();
  const box = await hold.boundingBox();
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await page.waitForTimeout(150);
  const peek = await hold.innerText();
  await page.mouse.up();
  assert(peek.includes('Atenas'), 'al mantener pulsado se ve la respuesta');
  await page.waitForTimeout(150);
  assert(!(await hold.innerText()).includes('Atenas'), 'al soltar se oculta otra vez');
  await page.getByRole('button', { name: /Acierto/ }).click();
  await page.waitForTimeout(400);
  await shot('movil-concurso-vertical');

  step('Recargar: el concurso sigue donde estaba');
  await page.waitForTimeout(600);
  await page.reload();
  await stage.waitFor();
  await page.getByRole('button', { name: /Respuesta: mantén pulsado/ }).waitFor();
  assert(/EMPIEZA POR\s*B/i.test(await stage.innerText()), 'sigue en la letra B tras recargar');

  step('Horizontal: escenario a pantalla completa y mandos plegables');
  await page.setViewportSize({ width: 844, height: 390 });
  await page.getByRole('button', { name: 'Abrir mandos' }).waitFor();
  const sb = await stage.boundingBox();
  assert(sb.width > 800 && sb.height > 380, 'el escenario ocupa la pantalla');
  await shot('movil-concurso-horizontal');
  await page.getByRole('button', { name: 'Abrir mandos' }).click();
  await page.getByRole('button', { name: /Escaleta/ }).click();
  await shot('movil-mandos-horizontal');
  await page.locator('aside').getByRole('button', { name: '▶ Jugar' }).nth(1).click();
  await page.getByRole('button', { name: /Del banco/ }).click();
  await page.getByRole('button', { name: 'Cerrar mandos' }).click();
  await page.waitForTimeout(700);
  const qd = await stage.innerText();
  assert(/retiro pronto|esta noche|.{20,}/i.test(qd), 'el escenario muestra una frase');
  assert(!/LA DIJO/i.test(qd), 'el autor no se ve antes de revelar');
  await shot('movil-quien-dijo-horizontal');

  step('Vertical otra vez: juicio a mano alzada');
  await page.setViewportSize({ width: 390, height: 664 });
  await page.getByRole('button', { name: /Escaleta/ }).click();
  await page.getByRole('button', { name: '▶ Jugar' }).nth(2).click();
  await page.getByRole('button', { name: /Del banco/ }).click();
  await page.getByRole('button', { name: 'Sumar voto a Hugo' }).click();
  await page.getByRole('button', { name: 'Sumar voto a Hugo' }).click();
  await page.getByRole('button', { name: /Dictar sentencia/ }).click();
  await stage.getByText(/culpable/i).waitFor();
  assert(/hugo/i.test(await stage.innerText()), 'veredicto Hugo');

  step('¿Quién es ese? con la foto guardada en el móvil');
  await page.getByRole('button', { name: /Escaleta/ }).click();
  await page.getByRole('button', { name: '▶ Jugar' }).nth(5).click();
  await page.getByRole('button', { name: 'Mostrar esta foto' }).first().click();
  await stage.locator('img[src^="blob:"]').waitFor();
  assert(!/\bEva\b/.test(await stage.innerText()), 'el nombre no se ve antes de revelar');

  step('Podio');
  await page.getByRole('button', { name: /Escaleta/ }).click();
  await page.getByRole('button', { name: /Podio final/ }).click();
  await page.waitForTimeout(2500);
  await shot('movil-podio');

  step('Copia de seguridad, borrar e importar');
  await page.getByRole('button', { name: '← Preparar' }).click();
  await page.getByRole('button', { name: /Ajustes/ }).click();
  const dl = page.waitForEvent('download');
  await page.getByRole('button', { name: /Copia con fotos/ }).click();
  const file = path.join(SHOTS, 'copia.nochevieja.json');
  await (await dl).saveAs(file);
  const backup = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert(backup.format === 'nochevieja-games/backup@2' && Object.keys(backup.media).length === 1, 'la copia incluye la foto');
  await page.getByRole('button', { name: 'Eliminar evento' }).click();
  await page.waitForURL(`${BASE}/`);
  await page.getByText(/Aún no hay ninguno/).waitFor();
  await page.locator('input[type=file]').setInputFiles(file);
  await page.waitForURL(/\/evento\/\?id=/);
  assert(new URL(page.url()).searchParams.get('id') !== eventId, 'se importa como evento nuevo');
  await page.getByRole('button', { name: /Contenido/ }).click();
  await page.getByRole('button', { name: '📸 Fotos' }).click();
  await page.locator('img[src^="blob:"]').first().waitFor();

  step('Sin internet');
  await page.goto(BASE);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(800);
  await ctx.setOffline(true);
  await page.reload();
  await page.getByText('Mis concursos').waitFor();
  await page.getByRole('link', { name: '▶ Jugar' }).first().click();
  await stage.waitFor();
  await ctx.setOffline(false);

  const man = await (await fetch(`${BASE}/manifest.webmanifest`)).json();
  assert(man.display === 'standalone' && man.icons.length >= 2, 'manifest PWA');

  await browser.close();
  if (errors.length) {
    console.error('\nErrores en consola:\n' + errors.join('\n'));
    process.exitCode = 1;
  } else console.log(`\n✅ E2E completado sin errores. Capturas en ${SHOTS}`);
} catch (err) {
  console.error(err);
  if (errors.length) console.error('Errores en consola:\n' + errors.join('\n'));
  process.exitCode = 1;
} finally {
  server.kill();
  setTimeout(() => process.exit(), 300);
}
