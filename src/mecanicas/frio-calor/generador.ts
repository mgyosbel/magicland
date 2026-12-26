import type { Rng } from '../azar';
import type { Evaluacion, Mecanica, ResultadoParametros } from '../contrato';

export type Accion = 'frio' | 'calor';
/** convertir: «Convierte el agua en hielo» (se aplica ❄️ o 🔥); predecir: «¿Qué pasa si calientas el hielo?» (se elige el resultado). */
export type ModoFrioCalor = 'convertir' | 'predecir';

/** Una sustancia en un estado, tal como se muestra: «el agua», con emoji opcional. */
export interface Sustancia {
  nombre: string;
  articulo: 'el' | 'la';
  emoji?: string;
}

/** Un cambio de estado que declara el Grimorio: aplicar `accion` a `desde` da `hacia`. */
export interface CasoFrioCalor {
  desde: Sustancia;
  hacia: Sustancia;
  accion: Accion;
}

export interface ParametrosFrioCalor {
  modo: ModoFrioCalor;
  casos: CasoFrioCalor[];
}

export interface RetoFrioCalor extends CasoFrioCalor {
  modo: ModoFrioCalor;
  consigna: string;
  /** Solo en predecir: resultados posibles, sin repetir; `correcta` es el índice de `hacia`. */
  opciones: Sustancia[];
  correcta: number;
}

/** En convertir se aplica una acción; en predecir se elige una opción. */
export interface RespuestaFrioCalor {
  accion?: Accion | null;
  opcion?: number | null;
}

const MAXIMO_OPCIONES = 3;
const MODOS: readonly string[] = ['convertir', 'predecir'];
const ACCIONES: readonly string[] = ['frio', 'calor'];

const esTexto = (x: unknown): x is string => typeof x === 'string' && x.trim() !== '';

function leerSustancia(s: unknown, ruta: string, errores: string[]): void {
  if (typeof s !== 'object' || s === null) {
    errores.push(`${ruta}: debe ser un objeto`);
    return;
  }
  const { nombre, articulo, emoji } = s as Record<string, unknown>;
  if (!esTexto(nombre)) errores.push(`${ruta}.nombre: es obligatorio`);
  if (articulo !== 'el' && articulo !== 'la') errores.push(`${ruta}.articulo: debe ser "el" o "la"`);
  if (emoji !== undefined && !esTexto(emoji)) errores.push(`${ruta}.emoji: debe ser un texto`);
}

/** Sustancias a las que se llega desde `desde` aplicando `accion` una o más veces (hielo + calor → agua, vapor). */
export function alcanzables(desde: string, accion: Accion, casos: CasoFrioCalor[]): Set<string> {
  const r = new Set<string>();
  const pendientes = [desde];
  while (pendientes.length) {
    const actual = pendientes.pop()!;
    for (const c of casos)
      if (c.accion === accion && c.desde.nombre === actual && !r.has(c.hacia.nombre)) {
        r.add(c.hacia.nombre);
        pendientes.push(c.hacia.nombre);
      }
  }
  return r;
}

/** Resultados alternativos para un caso: las demás sustancias de la lista, sin la de partida ni ninguna a la que se llegue con la misma acción. */
function alternativas(c: CasoFrioCalor, casos: CasoFrioCalor[]): Sustancia[] {
  const vistas = new Set([c.desde.nombre, c.hacia.nombre, ...alcanzables(c.desde.nombre, c.accion, casos)]);
  const r: Sustancia[] = [];
  for (const s of casos.flatMap((x) => [x.hacia, x.desde])) {
    if (vistas.has(s.nombre)) continue;
    vistas.add(s.nombre);
    r.push(s);
  }
  return r;
}

function leerParametros(p: Record<string, unknown>): ResultadoParametros<ParametrosFrioCalor> {
  const errores: string[] = [];
  const { modo, casos } = p;
  if (typeof modo !== 'string' || !MODOS.includes(modo)) errores.push(`modo: debe ser ${MODOS.join(' o ')}`);
  if (!Array.isArray(casos) || casos.length === 0) errores.push('casos: debe haber al menos uno');
  else
    casos.forEach((c: unknown, i) => {
      const ruta = `casos[${i}]`;
      if (typeof c !== 'object' || c === null) return errores.push(`${ruta}: debe ser un objeto`);
      const { desde, hacia, accion } = c as Record<string, unknown>;
      leerSustancia(desde, `${ruta}.desde`, errores);
      leerSustancia(hacia, `${ruta}.hacia`, errores);
      if (typeof accion !== 'string' || !ACCIONES.includes(accion)) errores.push(`${ruta}.accion: debe ser ${ACCIONES.join(' o ')}`);
      if ((desde as Sustancia | null)?.nombre === (hacia as Sustancia | null)?.nombre) errores.push(`${ruta}: desde y hacia deben ser estados distintos`);
      return undefined;
    });
  if (errores.length) return { ok: false, errores };
  const parametros = { modo: modo as ModoFrioCalor, casos: casos as CasoFrioCalor[] };
  if (parametros.modo === 'predecir')
    parametros.casos.forEach((c, i) => {
      if (alternativas(c, parametros.casos).length === 0)
        errores.push(`casos[${i}]: en predecir hacen falta otras sustancias en la lista para dar opciones (que no se alcancen con la misma acción)`);
    });
  if (errores.length) return { ok: false, errores };
  return { ok: true, parametros };
}

function barajar<T>(xs: T[], rng: Rng): T[] {
  const r = [...xs];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [r[i], r[j]] = [r[j]!, r[i]!];
  }
  return r;
}

const conArticulo = (s: Sustancia) => `${s.articulo} ${s.nombre}`;

export function consigna(modo: ModoFrioCalor, c: CasoFrioCalor): string {
  if (modo === 'convertir') return `Convierte ${conArticulo(c.desde)} en ${c.hacia.nombre}.`;
  return `¿Qué pasa si ${c.accion === 'frio' ? 'enfrías' : 'calientas'} ${conArticulo(c.desde)}?`;
}

/** Casos ya salidos con cada RNG: una Misión usa un único RNG, así no se repite ninguno hasta agotar la lista. */
const salidos = new WeakMap<Rng, Map<string, Set<number>>>();

function generar(p: ParametrosFrioCalor, rng: Rng): RetoFrioCalor {
  const porLista = salidos.get(rng) ?? new Map<string, Set<number>>();
  salidos.set(rng, porLista);
  const lista = p.modo + p.casos.map((c) => consigna(p.modo, c) + c.hacia.nombre).join('|');
  let usados = porLista.get(lista) ?? new Set<number>();
  if (usados.size >= p.casos.length) usados = new Set();
  porLista.set(lista, usados);
  const libres = p.casos.map((_, i) => i).filter((i) => !usados.has(i));
  const indice = libres[Math.floor(rng() * libres.length)]!;
  usados.add(indice);
  const caso = p.casos[indice]!;

  let opciones: Sustancia[] = [];
  let correcta = -1;
  if (p.modo === 'predecir') {
    const otras = barajar(alternativas(caso, p.casos), rng).slice(0, MAXIMO_OPCIONES - 1);
    opciones = barajar([caso.hacia, ...otras], rng);
    correcta = opciones.indexOf(caso.hacia);
  }
  return { ...caso, modo: p.modo, consigna: consigna(p.modo, caso), opciones, correcta };
}

export const PISTA_FRIO = 'Piensa: el frío congela.';
export const PISTA_CALOR = 'Piensa: el calor derrite y calienta.';

function evaluar(reto: RetoFrioCalor, r: RespuestaFrioCalor): Evaluacion {
  const correcta = reto.modo === 'convertir' ? r.accion === reto.accion : r.opcion === reto.correcta;
  return correcta ? { correcta: true } : { correcta: false, pista: reto.accion === 'frio' ? PISTA_FRIO : PISTA_CALOR };
}

export const frioCalor: Mecanica<ParametrosFrioCalor, RetoFrioCalor, RespuestaFrioCalor> = {
  id: 'frio-calor',
  leerParametros,
  generar,
  evaluar,
};
