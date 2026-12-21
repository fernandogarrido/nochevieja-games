// Prueba de extremo a extremo: arranca el servidor de producción y juega con
// tres navegadores a la vez (presentador, TV y móvil).
// Uso: npm run build && npm run e2e   (requiere playwright: npm i -D playwright)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const PORT = 3123;
const BASE = `http://localhost:${PORT}`;
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'ng-e2e-'));
const SHOTS = process.env.SHOTS_DIR || path.join(process.cwd(), 'test-results');
fs.mkdirSync(SHOTS, { recursive: true });

const server = spawn(process.execPath, [path.join('node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(PORT)], {
  env: { ...process.env, DATA_DIR },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => (serverLog += d));
server.stderr.on('data', (d) => (serverLog += d));

const errors = [];
const step = (name) => console.log(`• ${name}`);
const assert = (cond, msg) => {
  if (!cond) throw new Error(`FALLO: ${msg}`);
};

async function waitServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(BASE);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('El servidor no arrancó\n' + serverLog);
}

const watch = (page, label) => {
  page.on('pageerror', (e) => errors.push(`[${label}] ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/Failed to load resource|youtube|vimeo/i.test(m.text())) errors.push(`[${label}] ${m.text()}`);
  });
};

try {
  await waitServer();
  const browser = await chromium.launch();
  const origNewContext = browser.newContext.bind(browser);
  browser.newContext = async (o) => {
    const c = await origNewContext(o);
    c.setDefaultTimeout(15000);
    return c;
  };

  // ---------- Presentador: crear evento ----------
  const hostCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const host = await hostCtx.newPage();
  watch(host, 'host');
  host.on('dialog', (d) => d.accept());
  step('Crear evento');
  await host.goto(BASE);
  await host.getByRole('button', { name: /Crear nuevo evento/ }).click();
  await host.getByLabel('PIN del presentador (mín. 4)').fill('2026');
  await host.getByRole('button', { name: 'Crear y configurar' }).click();
  await host.waitForURL(/\/host\/[a-z0-9]+/);
  const eventId = host.url().match(/host\/([a-z0-9]+)/)[1];
  await host.getByText(/equipos y jugadores/i).waitFor();

  step('Renombrar jugadores');
  const areas = host.locator('textarea');
  await areas.nth(0).fill('Ana\nBea\nCarlos\nDani\nEva\nFer');
  await areas.nth(1).fill('Gema\nHugo\nIrene\nJavi\nKike\nLaura');
  await areas.nth(2).fill('Marta\nNacho\nÓscar\nPaula\nQuique\nRaúl');
  await host.getByRole('button', { name: '💾 Guardar cambios' }).first().click();
  await host.getByText('Guardado').first().waitFor();

  const code = (await (await hostCtx.request.get(`${BASE}/api/events/${eventId}`)).json()).code;
  assert(/^[A-Z0-9]{6}$/.test(code), 'código de evento');

  // ---------- Móvil: aportaciones anónimas ----------
  step('Aportaciones desde el móvil');
  const phoneCtx = await browser.newContext({ ...devices['iPhone 13'] });
  const phone = await phoneCtx.newPage();
  watch(phone, 'móvil');
  await phone.goto(`${BASE}/c/${code}`);
  await phone.getByRole('button', { name: /Frase mítica/ }).click();
  await phone.locator('textarea').fill('Yo esta noche me retiro pronto');
  await phone.getByPlaceholder('Nombre').fill('Carlos');
  await phone.getByRole('button', { name: '🤫 Enviar' }).click();
  await phone.getByText('¡Enviado! 🤫').last().waitFor();

  await phone.getByRole('button', { name: /Pregunta para el rosco/ }).click();
  await phone.getByRole('button', { name: 'Ñ', exact: true }).click();
  await phone.locator('select').first().selectOption('contiene');
  await phone.locator('textarea').fill('Lo que Dani nunca hace antes de un examen: madrugar por la ___');
  await phone.locator('input:not([type=checkbox])').first().fill('mañana');
  await phone.getByRole('button', { name: '🤫 Enviar' }).click();
  await phone.getByText('¡Enviado! 🤫').last().waitFor();

  await phone.getByRole('button', { name: /Fotografía/ }).click();
  const png = Buffer.from(fs.readFileSync('public/icon-512.png'));
  await phone.locator('input[type=file]').setInputFiles({ name: 'peque.png', mimeType: 'image/png', buffer: png });
  await phone.getByPlaceholder('Nombre').fill('Eva');
  await phone.getByRole('button', { name: '🤫 Enviar' }).click();
  await phone.getByText('¡Enviado! 🤫').last().waitFor();
  await phone.getByText(/tus envíos desde este móvil \(3\)/i).waitFor();
  await phone.screenshot({ path: `${SHOTS}/movil-aportaciones.png` });

  // ---------- Privacidad: el presentador no ve el contenido ----------
  step('Privacidad en backend');
  const contribRes = await hostCtx.request.get(`${BASE}/api/events/${eventId}/contributions`);
  const contribTxt = await contribRes.text();
  assert(contribRes.ok() && contribTxt.includes('"total":3'), 'recuento de aportaciones');
  assert(!contribTxt.includes('retiro pronto') && !contribTxt.includes('mañana'), 'el presentador no debe ver los textos');
  const modRes = await hostCtx.request.get(`${BASE}/api/events/${eventId}/mod`);
  assert(modRes.status() === 401, 'el presentador no puede usar la API de moderación');
  const cMeta = await (await hostCtx.request.get(`${BASE}/api/events/${eventId}`)).json();
  const sealedMedia = Object.values(cMeta.media).find((m) => m.sealed);
  const mediaRes = await hostCtx.request.get(`${BASE}/api/media/${eventId}/${sealedMedia.id}`);
  assert(mediaRes.status() === 403, 'la foto secreta no se sirve antes de jugar');

  await host.getByRole('button', { name: '🤫 Aportaciones' }).click();
  await host.getByText(/recuento \(sin ver el contenido\)/i).waitFor();
  await host.screenshot({ path: `${SHOTS}/host-aportaciones.png` });

  // ---------- Generar rosco secreto ----------
  step('Generar roscos sellados');
  await host.getByRole('button', { name: '📚 Contenido' }).click();
  await host.getByRole('button', { name: /Generar con aportaciones/ }).click();
  await host.getByRole('button', { name: 'Generar', exact: true }).click();
  await host.getByText(/roscos creados/).waitFor();
  await host.getByText('🔒 Rosco secreto 1').waitFor();
  const viewTxt = await (await hostCtx.request.get(`${BASE}/api/events/${eventId}`)).text();
  assert(!viewTxt.includes('madrugar por la'), 'rosco sellado oculto al presentador');

  // ---------- TV ----------
  step('Abrir pantalla de TV');
  const tvCtx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const tv = await tvCtx.newPage();
  watch(tv, 'tv');
  await tv.goto(`${BASE}/tv/${eventId}`);
  await tv.getByText(/pulsa para empezar/i).click();
  await tv.getByText(/envía tus secretos/i).waitFor();
  await tv.screenshot({ path: `${SHOTS}/tv-portada.png` });

  // ---------- Rosco ----------
  step('Rosco: presentar y jugar');
  await host.getByRole('button', { name: '🎬 En directo' }).click();
  const roscoCard = host.locator('div.rounded-xl', { hasText: 'El Rosco de los Amigos' }).first();
  await roscoCard.getByRole('button', { name: '🎞️ Presentar' }).click();
  await tv.getByText('De la A a la Z').waitFor();
  await tv.waitForTimeout(1200);
  await tv.screenshot({ path: `${SHOTS}/tv-intro-rosco.png` });
  await roscoCard.getByRole('button', { name: '▶ Jugar' }).click();
  // asignar el rosco secreto al primer equipo
  const firstSelect = host.locator('select').first();
  const secretOpt = await firstSelect.locator('option', { hasText: 'Rosco secreto 1' }).getAttribute('value');
  await firstSelect.selectOption(secretOpt);
  await host.waitForTimeout(300);
  await host.getByRole('button', { name: '🔤 Empezar el rosco' }).click();
  await host.getByText(/respuesta \(solo tú la ves\)/i).waitFor();
  await host.evaluate(() => (document.activeElement instanceof HTMLElement) && document.activeElement.blur());
  await host.keyboard.press(' ');
  await host.waitForTimeout(400);
  await host.keyboard.press('a');
  await host.waitForTimeout(400);
  await host.keyboard.press('a');
  await tv.waitForTimeout(800);
  const tvText = await tv.locator('main').innerText();
  assert(/Empieza por|Contiene la/i.test(tvText), 'la TV muestra la definición');
  await tv.screenshot({ path: `${SHOTS}/tv-rosco.png` });
  await host.screenshot({ path: `${SHOTS}/host-rosco.png` });
  await host.keyboard.press('f');
  await host.getByRole('button', { name: '🔁 Abrir rebote' }).click();
  await tv.getByText(/¡rebote!/i).waitFor();
  await host.getByRole('button', { name: /Acierta/ }).first().click();
  await host.getByRole('button', { name: /Terminar rosco/ }).click();
  await tv.getByText(/resultado del rosco/i).waitFor();
  await tv.waitForTimeout(800);
  await tv.screenshot({ path: `${SHOTS}/tv-rosco-final.png` });

  // ---------- ¿Quién dijo eso? con frase secreta ----------
  step('¿Quién dijo eso? con frase secreta');
  const qdCard = host.locator('div.rounded-xl', { hasText: '¿Quién dijo eso?' }).first();
  await qdCard.getByRole('button', { name: '▶ Jugar' }).click();
  await host.getByRole('button', { name: /Frase secreta \(1\)/ }).click();
  await tv.getByText('Yo esta noche me retiro pronto').waitFor();
  const tvPhraseTxt = await tv.locator('main').innerText();
  assert(!/la dijo/i.test(tvPhraseTxt), 'autor oculto en TV antes de revelar');
  const pickers = host.locator('select[aria-label^="Elección de"]');
  await pickers.nth(0).selectOption('Carlos');
  await pickers.nth(1).selectOption('Ana');
  await host.getByRole('button', { name: '🎤 Revelar autor' }).click();
  await tv.getByText(/la dijo…/i).waitFor();
  await tv.waitForTimeout(700);
  await tv.screenshot({ path: `${SHOTS}/tv-quien-dijo.png` });

  // ---------- ¿Quién es ese? con foto secreta ----------
  step('¿Quién es ese? con foto secreta');
  const qeCard = host.locator('div.rounded-xl', { hasText: '¿Quién es ese?' }).first();
  await qeCard.getByRole('button', { name: '▶ Jugar' }).click();
  await host.getByRole('button', { name: /Foto secreta \(1\)/ }).click();
  await tv.locator('img[alt="Foto del concurso"]').waitFor();
  const mediaAfter = await hostCtx.request.get(`${BASE}/api/media/${eventId}/${sealedMedia.id}`);
  assert(mediaAfter.status() === 200, 'la foto se sirve una vez revelada en el juego');

  // ---------- Juicio con voto desde móvil ----------
  step('Juicio con votación móvil');
  const juCard = host.locator('div.rounded-xl', { hasText: 'El Juicio de los Amigos' }).first();
  await juCard.getByRole('button', { name: '▶ Jugar' }).click();
  await host.getByRole('button', { name: '⚖️ Del banco' }).click();
  await host.getByRole('button', { name: /Abrir votación por móvil/ }).click();
  await phone.goto(`${BASE}/p/${code}`);
  await phone.getByRole('button', { name: 'Bea', exact: true }).click();
  await phone.getByText(/votación del juicio/i).waitFor();
  await phone.getByRole('button', { name: 'Hugo', exact: true }).click();
  await phone.getByText('Has votado a Hugo').waitFor();
  await phone.screenshot({ path: `${SHOTS}/movil-voto.png` });
  await tv.getByText('1 votos').waitFor();
  await host.locator('select[aria-label^="Elección de"]').nth(2).selectOption('Hugo');
  await host.getByRole('button', { name: '🔨 Dictar sentencia' }).click();
  await tv.getByText(/veredicto: culpable/i).waitFor();
  await tv.waitForTimeout(600);
  await tv.screenshot({ path: `${SHOTS}/tv-juicio.png` });

  // ---------- Gran Desafío ----------
  step('Gran Desafío');
  const deCard = host.locator('div.rounded-xl', { hasText: 'El Gran Desafío' }).first();
  await deCard.getByRole('button', { name: '▶ Jugar' }).click();
  await host.getByRole('button', { name: '🔠 4 opciones' }).click();
  await tv.locator('main').getByText('4 opciones').waitFor();
  await tv.waitForTimeout(600);
  await tv.screenshot({ path: `${SHOTS}/tv-desafio.png` });
  await host.getByRole('button', { name: '⚡ Revelar respuesta' }).click();

  // ---------- Gymkana ----------
  step('Gymkana');
  const gyCard = host.locator('div.rounded-xl', { hasText: 'Gymkana: Expediente Secreto' }).first();
  await gyCard.getByRole('button', { name: '▶ Jugar' }).click();
  await host.getByPlaceholder('CAMPANADAS').fill('UVAS');
  await host.getByRole('button', { name: '🕵️ Abrir expediente' }).click();
  await host.getByRole('button', { name: /✅ Aprobar/ }).click();
  await tv.getByText(/prueba superada/i).first().waitFor();
  await tv.waitForTimeout(7500); // esperar a que se cierre el rótulo
  await tv.screenshot({ path: `${SHOTS}/tv-gymkana.png` });

  // ---------- Mímica ----------
  step('Mímica');
  const miCard = host.locator('div.rounded-xl', { hasText: 'Mímica y Tabú' }).first();
  await miCard.getByRole('button', { name: '▶ Jugar' }).click();
  await host.getByRole('button', { name: /Empezar turno/ }).click();
  await host.getByRole('button', { name: '✅ Acierto' }).click();
  await tv.waitForTimeout(800);
  await tv.screenshot({ path: `${SHOTS}/tv-mimica.png` });
  await host.getByRole('button', { name: '⏹ Fin del turno' }).click();

  // ---------- No te rías (sin vídeos: comprobar aviso y participantes) ----------
  step('No te rías');
  const ntCard = host.locator('div.rounded-xl', { hasText: 'NO TE RÍAS' }).first();
  await ntCard.getByRole('button', { name: '▶ Jugar' }).click();
  await host.getByText('La biblioteca de vídeos está vacía').waitFor();
  await host.getByRole('button', { name: '😐 Empezar ronda' }).click();
  await host.getByRole('button', { name: /Ana 😐/ }).click();
  await host.getByRole('button', { name: /Dar puntos a supervivientes/ }).click();
  await tv.waitForTimeout(7500);
  await tv.screenshot({ path: `${SHOTS}/tv-no-te-rias.png` });

  // ---------- Cartas ----------
  step('Cartas especiales');
  await host.getByRole('button', { name: '🎴 Azar' }).first().click();
  await tv.locator('text=Nueva carta para').waitFor();

  // ---------- Marcador y podio ----------
  step('Clasificación y podio');
  await host.getByRole('button', { name: '📊 Clasificación' }).click();
  await tv.getByText(/clasificación/i).first().waitFor();
  await tv.waitForTimeout(8000);
  await tv.screenshot({ path: `${SHOTS}/tv-clasificacion.png` });
  await host.getByRole('button', { name: '🏆 Podio final' }).click();
  await tv.waitForTimeout(4500);
  await tv.screenshot({ path: `${SHOTS}/tv-podio.png` });
  await host.screenshot({ path: `${SHOTS}/host-directo.png` });

  // ---------- Persistencia ----------
  step('Persistencia tras recargar');
  const live1 = await (await hostCtx.request.get(`${BASE}/api/events/${eventId}/live`)).json();
  const sum = live1.totals.reduce((a, t) => a + t.total, 0);
  assert(sum > 0, 'hay puntos en el marcador');
  await host.reload();
  await host.getByText(/puntos rápidos/i).waitFor();

  // ---------- Página de moderación (invitación) ----------
  step('Moderador independiente');
  const inv = await (await hostCtx.request.post(`${BASE}/api/events/${eventId}/moderator`)).json();
  const modCtx = await browser.newContext({ ...devices['Pixel 7'] });
  const mod = await modCtx.newPage();
  watch(mod, 'mod');
  await mod.goto(`${BASE}/mod/${eventId}?invite=${encodeURIComponent(inv.token)}`);
  await mod.getByPlaceholder('Nuevo PIN').fill('9999');
  await mod.getByRole('button', { name: 'Empezar a moderar' }).click();
  await mod.getByRole('button', { name: /todas \(3\)/ }).click();
  await mod.getByText('Yo esta noche me retiro pronto').waitFor();
  await mod.screenshot({ path: `${SHOTS}/movil-moderacion.png` });

  // ---------- Manifest PWA ----------
  const man = await (await fetch(`${BASE}/manifest.webmanifest`)).json();
  assert(man.icons.length >= 2 && man.display === 'standalone', 'manifest PWA');

  await browser.close();
  if (errors.length) {
    console.error('\nErrores en consola:\n' + errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`\n✅ E2E completado sin errores. Capturas en ${SHOTS}`);
  }
} catch (err) {
  console.error(err);
  if (errors.length) console.error('Errores en consola:\n' + errors.join('\n'));
  process.exitCode = 1;
} finally {
  server.kill();
  fs.rmSync(DATA_DIR, { recursive: true, force: true });
  setTimeout(() => process.exit(), 500);
}
