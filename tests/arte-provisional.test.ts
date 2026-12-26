import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cargarGrimorioBase } from '../src/partida';
import { ARTE_PROVISIONAL, rutaArte } from '../src/escenas/ui/arteProvisional';
import { archivosCriaturas } from '../src/escenas/ui/archivosCriaturas';
import { archivoAccesorio, SOMBREROS_CON_ALA } from '../src/escenas/ui/capasAprendiz';

/** Rutas finales (relativas a public/arte/) que entregan los issues de `arte` abiertos. */
const RUTAS_FINALES_PENDIENTES: Record<string, string[]> = {
  '#217': [
    'observatorio/caldero-helado.webp',
    'observatorio/telescopio.webp',
    'observatorio/planetario.webp',
    'observatorio/reloj-de-sol.webp',
    'observatorio/esfera-armilar.webp',
    'observatorio/madriguera.webp',
    'observatorio/charca.webp',
    'observatorio/gran-reloj-helado.webp',
    'accesorios/capa-reloj-helado-chica.webp',
    'accesorios/capa-reloj-helado-chico.webp',
    'accesorios/varita-telescopio-chica.webp',
    'accesorios/varita-telescopio-chico.webp',
    'accesorios/sombrero-astronomo-chica.webp',
    'accesorios/sombrero-astronomo-chico.webp',
    'accesorios/sombrero-astronomo-ala-chica.webp',
    'accesorios/sombrero-astronomo-ala-chico.webp',
    'accesorios/capa-planetas-chica.webp',
    'accesorios/capa-planetas-chico.webp',
    'accesorios/cometa-bicicleta.webp',
  ],
  '#226': [
    'criaturas/cria-pinguino.webp',
    'criaturas/cria-oso-polar.webp',
    'criaturas/cria-escorpion.webp',
    'criaturas/cria-marciano.webp',
    'criaturas/huevo-observatorio.webp',
    'criaturas/huevo-observatorio-agrietado.webp',
  ],
};

/** Todo el arte (ruta en public/) que usa el Juego Base. */
function arteDelJuegoBase(): string[] {
  const g = cargarGrimorioBase();
  const delGrimorio = g.islas.flatMap((isla) => [
    isla.tema.fondo,
    isla.jefe.arte,
    ...isla.paradas.map((p) => p.arte),
    ...(isla.rincon
      ? [isla.rincon.arte.sellado, isla.rincon.arte.abierto, isla.rincon.llave.arte, ...isla.rincon.estampas.map((e) => e.arte)]
      : []),
    ...(isla.capitulo?.paginas.map((p) => p.arte) ?? []),
  ]);
  const accesorios = g.accesorios.flatMap((a) =>
    (['chica', 'chico'] as const).flatMap((genero) => {
      const [, archivo] = archivoAccesorio(a, genero);
      const ala = a.ranura === 'sombrero' && SOMBREROS_CON_ALA.has(a.id) ? [rutaArte(`accesorios/${a.id}-ala-${genero}.webp`)] : [];
      return [archivo, ...ala];
    }),
  );
  return [...delGrimorio.map((a) => `arte/${a}`), ...archivosCriaturas(g.islas).map(([, r]) => r), ...accesorios];
}

function archivosEn(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => `${d.parentPath}/${d.name}`.slice('public/'.length));
}

describe('arte provisional', () => {
  it('todo el arte que usa el Juego Base existe', () => {
    for (const ruta of arteDelJuegoBase()) expect(existsSync(`public/${ruta}`), ruta).toBe(true);
  });

  it('ninguna ruta final de un issue de arte abierto está ocupada por un provisional', () => {
    for (const [issue, rutas] of Object.entries(RUTAS_FINALES_PENDIENTES))
      for (const ruta of rutas) expect(existsSync(`public/arte/${ruta}`), `${issue} ${ruta}`).toBe(false);
  });

  it('cada provisional está en public/arte/provisional/ y se usa', () => {
    const usados = new Set(arteDelJuegoBase());
    for (const ruta of archivosEn('public/arte/provisional')) expect(usados.has(ruta), ruta).toBe(true);
    for (const ruta of ARTE_PROVISIONAL) expect(rutaArte(ruta)).toBe(`arte/provisional/${ruta}`);
  });
});
