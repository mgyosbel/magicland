import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cargarGrimorioBase } from '../src/partida';
import { ARTE_PROVISIONAL, rutaArte } from '../src/escenas/ui/arteProvisional';
import { archivosCriaturas } from '../src/escenas/ui/archivosCriaturas';
import { archivoAccesorio, SOMBREROS_CON_ALA } from '../src/escenas/ui/capasAprendiz';

/** Rutas finales (relativas a public/arte/) que entregan los issues de `arte` abiertos. */
const RUTAS_FINALES_PENDIENTES: Record<string, string[]> = {
  '#142': [
    'fondo-isla-bosque',
    'cartel',
    'puente-colgante',
    'caldero',
    'maquina-tiempo',
    'farol',
    'tejado',
    'arbol-hueco',
    'gran-farol',
  ].map((n) => `bosque/${n}.webp`),
  '#143': ['cria-luciernaga', 'cria-buho', 'cria-zorro', 'cria-mapache', 'huevo-bosque', 'huevo-bosque-agrietado'].map(
    (n) => `criaturas/${n}.webp`,
  ),
  '#144': ['sombrero-buho', 'sombrero-buho-ala', 'capa-musgo-lunar', 'varita-rama-plateada', 'varita-luciernaga'].flatMap((n) => [
    `accesorios/${n}-chica.webp`,
    `accesorios/${n}-chico.webp`,
  ]),
  ...Object.fromEntries(
    (['dinosaurios', 'bosque'] as const).flatMap((isla, i) => [
      [
        ['#163', '#164'][i],
        ['rincon-sellado', 'rincon-abierto', 'llave', ...[1, 2, 3, 4, 5, 6].map((n) => `estampa-${n}`)].map(
          (n) => `rincones/${isla}/${n}.webp`,
        ),
      ],
      [['#174', '#175'][i], [1, 2, 3, 4, 5, 6, 7].map((n) => `capitulos/${isla}/pagina-${n}.webp`)],
    ]),
  ),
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
