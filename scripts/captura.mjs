// Captura de pantalla del juego con Chrome real.
// Uso: node scripts/captura.mjs <url> <salida.png> [espera-ms] [clic x,y …]
// Los clics usan coordenadas del juego (1920×1080).
import puppeteer from 'puppeteer-core';

const [url, salida, espera = '2500', ...clics] = process.argv.slice(2);
const navegador = await puppeteer.launch({
  executablePath: process.env.CHROME ?? '/usr/bin/google-chrome',
  args: ['--autoplay-policy=no-user-gesture-required', '--enable-unsafe-swiftshader'],
  defaultViewport: { width: 1920, height: 1080 },
});
const pagina = await navegador.newPage();
pagina.on('console', (m) => m.type() === 'error' && console.error('consola:', m.text()));
pagina.on('pageerror', (e) => console.error('error:', e.message));
await pagina.goto(url, { waitUntil: 'load' });
await new Promise((r) => setTimeout(r, Number(espera)));
for (const clic of clics) {
  if (clic.startsWith('espera:')) { await new Promise((r) => setTimeout(r, Number(clic.slice(7)))); continue; }
  const [x, y] = clic.split(',').map(Number);
  await pagina.mouse.click(x, y);
  await new Promise((r) => setTimeout(r, 250));
}
await new Promise((r) => setTimeout(r, 900));
await pagina.screenshot({ path: salida });
await navegador.close();
