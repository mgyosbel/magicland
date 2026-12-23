// Estrés de la Personalización: toca muestras muchas veces y mide tweens activos (deben quedarse estables).
// Uso: npm run build && npx vite preview --port <p>; node scripts/estres-personalizacion.mjs <p>
import puppeteer from 'puppeteer-core';
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const n = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--enable-unsafe-swiftshader'], defaultViewport: { width: 1920, height: 1080 } });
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
// Las coordenadas salen de la escena: los botones del paso de Género y las posiciones de cada muestra.
const botonesGenero = () => p.evaluate(() => {
  const s = window.__magicland.scene.getScene('Personalizacion');
  const interactivos = (lista) => lista.flatMap((o) => [...(o.input ? [o] : []), ...(o.list ? interactivos(o.list) : [])]);
  return interactivos(s.children.list).filter((o) => o.type === 'Container').map((o) => o.getBounds()).map((b) => ({ x: b.centerX, y: b.centerY }));
});
const posiciones = () => p.evaluate(() => {
  const s = window.__magicland.scene.getScene('Personalizacion');
  return Object.fromEntries(Object.entries(s.posiciones).map(([rasgo, mapa]) => [rasgo, [...mapa.values()]]));
});
const [primero] = await botonesGenero();
await p.mouse.click(primero.x, primero.y); await esperar(1500);
console.log(await medir('inicio'));
const { genero, ...filas } = await posiciones();
const muestras = Object.values(filas);
for (let i = 0; i < 80; i++) { const fila = muestras[i % muestras.length]; const m = fila[i % fila.length]; await p.mouse.click(m.x, m.y); await esperar(60); }
console.log(await medir('80 toques'));
for (let i = 0; i < 20; i++) { const g = genero[i % genero.length]; await p.mouse.click(g.x, g.y); await esperar(60); }
console.log(await medir('+20 género'));
await p.screenshot({ path: '/tmp/estres.png' });
await n.close();
