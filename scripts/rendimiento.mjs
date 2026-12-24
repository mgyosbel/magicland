// Rendimiento de una Misión con la CPU frenada, para simular una tablet de gama baja (WebGL con la GPU real).
// Uso: npm run build && npx vite preview --port <p>; node scripts/rendimiento.mjs <p> [freno=4] [tipo a ocultar, p. ej. Graphics]
// Referencia (#77): con freno 6 debe dar ~60 fps en reposo y al acertar.
import puppeteer from 'puppeteer-core';
const [puerto, freno = '4'] = process.argv.slice(2);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const n = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist'], defaultViewport: { width: 1280, height: 800 } });
const p = await n.newPage();
p.on('pageerror', (e) => console.error('error:', e.message));
const cdp = await p.createCDPSession();
await p.goto(`http://localhost:${puerto}/?mision=dino-cofre-eco&directo`, { waitUntil: 'load' });
await esperar(6000);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(freno) });
const medir = (accion, ms) => p.evaluate(async (accion, ms) => {
  const s = window.__magicland.scene.getScene('Mision');
  const t = []; let prev = performance.now(); const t0 = prev; let fin = false;
  const tick = (ahora) => { t.push(ahora - prev); prev = ahora; if (!fin) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  if (accion === 'acierto') { s.celebrar(); s.esperando = true; s.time.delayedCall(1300, () => s.completarReto(true)); }
  await new Promise((r) => setTimeout(r, ms)); fin = true;
  t.sort((a, b) => a - b);
  const q = (x) => t[Math.floor(t.length * x)].toFixed(0);
  return `${accion}: fps=${(t.length / ((performance.now() - t0) / 1000)).toFixed(1)} p50=${q(0.5)}ms p95=${q(0.95)}ms max=${t[t.length - 1].toFixed(0)}ms objetos=${s.children.length} tweens=${s.tweens.getTweens().length}`;
}, accion, ms);
const ocultar = process.argv[4];
if (ocultar) console.log('ocultos', await p.evaluate((t) => { let k = 0; const rec = (l) => l.forEach((o) => { if (o.type === t) { o.setVisible(false); k++; } if (o.list) rec(o.list); }); rec(window.__magicland.scene.getScene('Mision').children.list); return k; }, ocultar));
console.log(await medir('reposo', 3000));
await cdp.send('Profiler.enable'); await cdp.send('Profiler.start');
console.log(await medir('acierto', 4000));
const { profile } = await cdp.send('Profiler.stop');
// Tiempo propio por función.
const porId = new Map(profile.nodes.map((x) => [x.id, x])); const propio = new Map();
const dt = profile.timeDeltas; profile.samples.forEach((id, i) => { const nd = porId.get(id); const k = `${nd.callFrame.functionName || '(anon)'} ${nd.callFrame.url.split('/').pop()}:${nd.callFrame.lineNumber}`; propio.set(k, (propio.get(k) ?? 0) + (dt[i] ?? 0)); });
console.log([...propio].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `  ${(v / 1000).toFixed(0)}ms ${k}`).join('\n'));
console.log(await medir('reposo-tras', 3000));
await n.close();
