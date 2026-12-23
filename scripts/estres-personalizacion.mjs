// Estrés de la Personalización: toca muestras muchas veces y mide tweens activos (deben quedarse estables).
// Uso: npm run build && npx vite preview --port <p>; node scripts/estres-personalizacion.mjs <p>
import puppeteer from 'puppeteer-core';
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const n = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--enable-unsafe-swiftshader'], defaultViewport: { width: 1920, height: 1080 } });
const p = await n.newPage();
p.on('pageerror', (e) => console.error('error:', e.message));
await p.goto(`http://localhost:${process.argv[2]}/?personalizar&directo`, { waitUntil: 'load' });
await esperar(5000);
const medir = (et) => p.evaluate(async (et) => {
  const s = window.__magicland.scene.getScene('Personalizacion');
  const t0 = performance.now(); let f = 0;
  await new Promise((r) => { const tick = () => { f++; performance.now() - t0 < 2000 ? requestAnimationFrame(tick) : r(); }; requestAnimationFrame(tick); });
  return `${et}: tweens=${s.tweens.getTweens().length} hijos=${s.children.length} fps=${(f / 2).toFixed(0)}`;
}, et);
await p.mouse.click(580, 600); await esperar(1500);
console.log(await medir('inicio'));
const xs = [960, 1110, 1260, 1410, 1560];
for (let i = 0; i < 80; i++) { const fila = [330, 495, 660, 825][i % 4]; await p.mouse.click(xs[i % 4], fila); await esperar(60); }
console.log(await medir('80 toques'));
for (let i = 0; i < 20; i++) { await p.mouse.click(960 + (i % 2) * 190, 130); await esperar(60); }
console.log(await medir('+20 género'));
await p.screenshot({ path: '/tmp/estres.png' });
await n.close();
