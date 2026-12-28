import { IDIOMAS, type Idioma } from '../../contenido/tipos';
import type { Rng } from '../azar';
import type { Evaluacion, Mecanica, ResultadoParametros } from '../contrato';

/** Ayuda visual del Cuervo Guía tras el primer fallo. */
/** `ninguna`: sin ayuda visual, solo el ánimo genérico (p. ej. en Ciencias). */
export type TipoPista = 'palmadas' | 'tonica' | 'vocales' | 'verbo' | 'ninguna';
export const TIPOS_PISTA: readonly TipoPista[] = ['palmadas', 'tonica', 'vocales', 'verbo', 'ninguna'];

/** Una palabra u oración de la lista del Grado, con su columna y los datos de su pista. */
export interface EntradaClasificar {
  texto: string;
  /** Idioma en que se lee (por defecto `es`). */
  idioma?: Idioma;
  /** Nombre de la columna correcta. */
  columna: string;
  /** Sílabas separadas por guiones ("di-no-sau-rio"); para `palmadas` y `tonica`. */
  silabas?: string;
  /** Índice (desde 0) de la sílaba tónica; para `tonica`. */
  tonica?: number;
  /** El verbo tal como aparece en el texto; para `verbo`. */
  verbo?: string;
}

export interface ParametrosClasificar {
  columnas: string[];
  pista: TipoPista;
  /** Con pista `tonica`: el Reto aparece ya separado en sílabas y con la tónica resaltada. */
  resaltarTonica?: boolean;
  retos: EntradaClasificar[];
}

export interface RetoClasificar {
  texto: string;
  idioma: Idioma;
  columnas: string[];
  /** Índice de la columna correcta. */
  correcta: number;
  pista: TipoPista;
  resaltarTonica?: boolean;
  silabas?: string[];
  tonica?: number;
  verbo?: string;
}

export interface RespuestaClasificar {
  /** Índice de la columna tocada; null si aún no se ha tocado ninguna. */
  columna: number | null;
}

/** Trozo del texto tal como se pinta con la pista visual. */
export interface Segmento {
  texto: string;
  marca: 'normal' | 'silaba' | 'tonica' | 'abierta' | 'cerrada' | 'verbo';
}

const esTexto = (x: unknown): x is string => typeof x === 'string' && x.trim() !== '';
const sinGuiones = (s: string) => s.replaceAll('-', '');

function leerParametros(p: Record<string, unknown>): ResultadoParametros<ParametrosClasificar> {
  const errores: string[] = [];
  const { columnas, pista, retos, resaltarTonica } = p;
  const columnasOk = Array.isArray(columnas) && columnas.length >= 2 && columnas.length <= 4 && columnas.every(esTexto);
  if (!columnasOk) errores.push('columnas: deben ser de 2 a 4 nombres');
  else if (new Set(columnas).size !== columnas.length) errores.push('columnas: no se pueden repetir');
  if (!TIPOS_PISTA.includes(pista as TipoPista)) errores.push(`pista: debe ser una de ${TIPOS_PISTA.join(', ')}`);
  if (resaltarTonica !== undefined && (typeof resaltarTonica !== 'boolean' || pista !== 'tonica'))
    errores.push('resaltarTonica: debe ser true o false y solo vale con pista tonica');
  if (!Array.isArray(retos) || retos.length === 0) errores.push('retos: debe haber al menos uno');
  else
    retos.forEach((r: unknown, i) => {
      const ruta = `retos[${i}]`;
      if (typeof r !== 'object' || r === null) return errores.push(`${ruta}: debe ser un objeto`);
      const { texto, idioma, columna, silabas, tonica, verbo } = r as Record<string, unknown>;
      if (!esTexto(texto)) errores.push(`${ruta}.texto: es obligatorio`);
      if (idioma !== undefined && !IDIOMAS.includes(idioma as Idioma)) errores.push(`${ruta}.idioma: debe ser uno de: ${IDIOMAS.join(', ')}`);
      if (columnasOk && !(columnas as unknown[]).includes(columna)) errores.push(`${ruta}.columna: debe ser una de las columnas`);
      if (pista === 'palmadas' || pista === 'tonica') {
        if (!esTexto(silabas) || silabas.split('-').some((s) => s === '')) errores.push(`${ruta}.silabas: separa las sílabas con guiones`);
        else if (esTexto(texto) && sinGuiones(silabas) !== texto) errores.push(`${ruta}.silabas: no coinciden con el texto`);
      }
      if (pista === 'tonica') {
        const n = esTexto(silabas) ? silabas.split('-').length : 0;
        if (typeof tonica !== 'number' || !Number.isInteger(tonica) || tonica < 0 || tonica >= n)
          errores.push(`${ruta}.tonica: debe ser el índice de una sílaba`);
      }
      if (pista === 'verbo' && (!esTexto(verbo) || (esTexto(texto) && !texto.includes(verbo))))
        errores.push(`${ruta}.verbo: debe aparecer en el texto`);
      return undefined;
    });
  if (errores.length) return { ok: false, errores };
  return {
    ok: true,
    parametros: {
      columnas: columnas as string[],
      pista: pista as TipoPista,
      ...(resaltarTonica === true && { resaltarTonica: true }),
      retos: retos as EntradaClasificar[],
    },
  };
}

/** Retos ya salidos con cada RNG: una Misión usa un único RNG, así no se repite ninguno hasta agotar la lista. */
const salidos = new WeakMap<Rng, Map<string, Set<number>>>();

function generar(p: ParametrosClasificar, rng: Rng): RetoClasificar {
  const porLista = salidos.get(rng) ?? new Map<string, Set<number>>();
  salidos.set(rng, porLista);
  const lista = p.retos.map((r) => r.texto).join('|');
  let usados = porLista.get(lista) ?? new Set<number>();
  if (usados.size >= p.retos.length) usados = new Set();
  porLista.set(lista, usados);
  const libres = p.retos.map((_, i) => i).filter((i) => !usados.has(i));
  const indice = libres[Math.floor(rng() * libres.length)]!;
  usados.add(indice);
  return construir(p, p.retos[indice]!);
}

export function construir(p: Pick<ParametrosClasificar, 'columnas' | 'pista' | 'resaltarTonica'>, e: EntradaClasificar): RetoClasificar {
  return {
    texto: e.texto,
    idioma: e.idioma ?? 'es',
    columnas: [...p.columnas],
    correcta: p.columnas.indexOf(e.columna),
    pista: p.pista,
    ...(p.resaltarTonica && { resaltarTonica: true }),
    ...(e.silabas !== undefined && { silabas: e.silabas.split('-') }),
    ...(e.tonica !== undefined && { tonica: e.tonica }),
    ...(e.verbo !== undefined && { verbo: e.verbo }),
  };
}

const PISTAS: Record<TipoPista, string> = {
  palmadas: '¡Casi! Da una palmada por cada sílaba y cuéntalas.',
  tonica: '¡Casi! Fíjate en la sílaba que suena más fuerte.',
  vocales: '¡Casi! Mira los colores: a, e, o son vocales abiertas; i, u son cerradas.',
  verbo: '¡Casi! Mira el verbo: ¿pasó antes, pasa ahora o pasará después?',
  ninguna: '¡Casi! Prueba otra vez.',
};

function evaluar(reto: RetoClasificar, respuesta: RespuestaClasificar): Evaluacion {
  if (respuesta.columna === reto.correcta) return { correcta: true };
  return { correcta: false, pista: PISTAS[reto.pista] };
}

const ABIERTAS = 'aáàeéèoóò';
const CERRADAS = 'iíìuúùü';

/** Cómo se pinta el texto del Reto al aparecer. */
export function segmentosIniciales(reto: RetoClasificar): Segmento[] {
  return reto.resaltarTonica ? segmentosPista(reto) : [{ texto: reto.texto, marca: 'normal' }];
}

/** Cómo se pinta el texto del Reto cuando el Cuervo Guía enseña su pista. */
export function segmentosPista(reto: RetoClasificar): Segmento[] {
  switch (reto.pista) {
    case 'ninguna':
      return [{ texto: reto.texto, marca: 'normal' }];
    case 'palmadas':
    case 'tonica':
      return (reto.silabas ?? [reto.texto]).map((s, i) => ({ texto: s, marca: reto.pista === 'tonica' && i === reto.tonica ? 'tonica' : 'silaba' }));
    case 'vocales':
      return [...reto.texto].map((c) => {
        const l = c.toLowerCase();
        return { texto: c, marca: ABIERTAS.includes(l) ? 'abierta' : CERRADAS.includes(l) ? 'cerrada' : 'normal' };
      });
    case 'verbo': {
      const i = reto.verbo ? reto.texto.indexOf(reto.verbo) : -1;
      if (i < 0) return [{ texto: reto.texto, marca: 'normal' }];
      const fin = i + reto.verbo!.length;
      const trozos: Segmento[] = [
        { texto: reto.texto.slice(0, i), marca: 'normal' },
        { texto: reto.verbo!, marca: 'verbo' },
        { texto: reto.texto.slice(fin), marca: 'normal' },
      ];
      return trozos.filter((s) => s.texto !== '');
    }
  }
}

export const clasificar: Mecanica<ParametrosClasificar, RetoClasificar, RespuestaClasificar> = {
  id: 'clasificar',
  leerParametros,
  generar,
  evaluar,
};
