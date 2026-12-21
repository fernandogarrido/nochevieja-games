// Genera los iconos PNG de la PWA a partir de un SVG usando Playwright (Chromium).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // npm i -D playwright si no está instalado
import fs from 'node:fs';

const svg = (maskable) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="30%" cy="20%" r="90%"><stop offset="0" stop-color="#7c3aed"/><stop offset=".6" stop-color="#1e1b4b"/><stop offset="1" stop-color="#07051a"/></radialGradient>
    <linearGradient id="t" x1="0" x2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#f0abfc"/></linearGradient>
  </defs>
  <rect width="512" height="512" rx="${maskable ? 0 : 112}" fill="url(#bg)"/>
  <g transform="translate(256 256) scale(${maskable ? 0.78 : 1}) translate(-256 -256)">
    ${Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      const x = 256 + Math.cos(a) * 175, y = 256 + Math.sin(a) * 175;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="${['#facc15', '#f472b6', '#60a5fa', '#34d399'][i % 4]}"/>`;
    }).join('')}
    <text x="256" y="300" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="170" fill="url(#t)">NG</text>
    <text x="256" y="370" text-anchor="middle" font-family="Anton, Impact, sans-serif" font-size="46" letter-spacing="6" fill="#facc15">GAMES</text>
  </g>
</svg>`;

const out = [
  ['public/icon-192.png', 192, false],
  ['public/icon-512.png', 512, false],
  ['public/icon-maskable-512.png', 512, true],
  ['public/apple-touch-icon.png', 180, true],
  ['src/app/icon.png', 64, false],
];

const font = fs.readFileSync('public/fonts/anton-latin.woff2').toString('base64');
const fontCss = `<style>@font-face{font-family:Anton;src:url(data:font/woff2;base64,${font}) format('woff2')}</style>`;
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, size, maskable] of out) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><head>${fontCss}</head><body style="margin:0;background:transparent">${svg(maskable).replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  console.log('✓', file);
}
await browser.close();
fs.writeFileSync('public/favicon.svg', svg(false));
