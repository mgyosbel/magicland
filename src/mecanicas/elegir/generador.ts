import { IDIOMAS, type Idioma, type Locucion } from '../../contenido/tipos';
import type { Rng } from '../azar';
import type { Evaluacion, Mecanica, ResultadoParametros } from '../contrato';

/** `unica`: «Elige una». `multiple`: «Elige varias» (sin decir cuántas). */
export type ModoElegir = 'unica' | 'multiple';
export const MODOS_ELEGIR: readonly ModoElegir[] = ['unica', 'multiple'];

export const MAXIMO_OPCIONES = 6;

/** Una opción tal como se ve: texto y, opcionalmente, emoji; `imagen` (ruta de arte) queda para un issue de arte posterior. */
export interface OpcionElegir {
  texto: string;
  /** Idioma en que se lee (por defecto `es`). */
  idioma?: Idioma;
  emoji?: string;
  imagen?: string;
}

/** Una pregunta del banco del Grado; las opciones correctas llevan `correcta: true`. */
export interface PreguntaElegir {
  /** Un texto en `idioma`, o trozos con su idioma («¿Qué significa» + «Hello?») que se muestran en una línea. */
  enunciado: string | Locucion[];
  /** Idioma del enunciado si es un texto (por defecto `es`). */
  idioma?: Idioma;
  opciones: (OpcionElegir & { correcta?: boolean })[];
}

export interface ParametrosElegir {
  modo: ModoElegir;
  preguntas: PreguntaElegir[];
}

export interface RetoElegir {
  /** Tal como se muestra, en una sola línea. */
  enunciado: string;
  /** Cómo se lee el enunciado: trozo a trozo, cada uno con su voz. */
  locucion: Locucion[];
  modo: ModoElegir;
  opciones: OpcionElegir[];
  /** Índices (en `opciones`, ya barajadas) de las correctas, de menor a mayor. */
  correctas: number[];
}

export interface RespuestaElegir {
  /** Índices de las opciones marcadas. */
  marcadas: number[];
}

export const PISTA_ELEGIR = '¡Casi! Prueba otra vez.';

export function rotulo(modo: ModoElegir): string {
  return modo === 'unica' ? 'Elige una' : 'Elige varias';
}

const esTexto = (x: unknown): x is string => typeof x === 'string' && x.trim() !== '';
const esIdioma = (x: unknown): x is Idioma => IDIOMAS.includes(x as Idioma);
const errorIdioma = `debe ser uno de: ${IDIOMAS.join(', ')}`;

function erroresEnunciado(enunciado: unknown, idioma: unknown, ruta: string): string[] {
  if (!Array.isArray(enunciado)) {
    const errores = esTexto(enunciado) ? [] : [`${ruta}.enunciado: es obligatorio`];
    if (idioma !== undefined && !esIdioma(idioma)) errores.push(`${ruta}.idioma: ${errorIdioma}`);
    return errores;
  }
  if (enunciado.length === 0) return [`${ruta}.enunciado: debe tener al menos un trozo`];
  const errores = idioma === undefined ? [] : [`${ruta}.idioma: con un enunciado por trozos, cada trozo lleva su idioma`];
  enunciado.forEach((t: unknown, i) => {
    const r = `${ruta}.enunciado[${i}]`;
    const { texto, idioma: delTrozo } = (typeof t === 'object' && t !== null ? t : {}) as Record<string, unknown>;
    if (!esTexto(texto)) errores.push(`${r}.texto: es obligatorio`);
    if (!esIdioma(delTrozo)) errores.push(`${r}.idioma: ${errorIdioma}`);
  });
  return errores;
}

function leerParametros(p: Record<string, unknown>): ResultadoParametros<ParametrosElegir> {
  const errores: string[] = [];
  const { modo, preguntas } = p;
  if (!MODOS_ELEGIR.includes(modo as ModoElegir)) errores.push(`modo: debe ser uno de ${MODOS_ELEGIR.join(', ')}`);
  if (!Array.isArray(preguntas) || preguntas.length === 0) errores.push('preguntas: debe haber al menos una');
  else
    preguntas.forEach((q: unknown, i) => {
      const ruta = `preguntas[${i}]`;
      if (typeof q !== 'object' || q === null) return errores.push(`${ruta}: debe ser un objeto`);
      const { enunciado, idioma, opciones } = q as Record<string, unknown>;
      errores.push(...erroresEnunciado(enunciado, idioma, ruta));
      if (!Array.isArray(opciones) || opciones.length < 2 || opciones.length > MAXIMO_OPCIONES)
        return errores.push(`${ruta}.opciones: deben ser de 2 a ${MAXIMO_OPCIONES}`);
      let correctas = 0;
      opciones.forEach((o: unknown, j) => {
        const r = `${ruta}.opciones[${j}]`;
        if (typeof o !== 'object' || o === null) return errores.push(`${r}: debe ser un objeto`);
        const { texto, idioma: idiomaOpcion, emoji, imagen, correcta } = o as Record<string, unknown>;
        if (!esTexto(texto)) errores.push(`${r}.texto: es obligatorio`);
        if (idiomaOpcion !== undefined && !esIdioma(idiomaOpcion)) errores.push(`${r}.idioma: ${errorIdioma}`);
        if (emoji !== undefined && !esTexto(emoji)) errores.push(`${r}.emoji: debe ser un texto`);
        if (imagen !== undefined && !esTexto(imagen)) errores.push(`${r}.imagen: debe ser una ruta de arte`);
        if (correcta !== undefined && typeof correcta !== 'boolean') errores.push(`${r}.correcta: debe ser true o false`);
        if (correcta === true) correctas += 1;
        return undefined;
      });
      const textos = opciones.map((o) => (o as Record<string, unknown> | null)?.texto);
      if (new Set(textos).size !== textos.length) errores.push(`${ruta}.opciones: no se pueden repetir`);
      if (modo === 'unica' && correctas !== 1) errores.push(`${ruta}: en modo unica debe haber exactamente una correcta`);
      if (modo === 'multiple' && correctas === 0) errores.push(`${ruta}: debe haber al menos una correcta`);
      return undefined;
    });
  if (errores.length) return { ok: false, errores };
  return { ok: true, parametros: { modo: modo as ModoElegir, preguntas: preguntas as PreguntaElegir[] } };
}

/** Preguntas ya salidas con cada RNG: una Misión usa un único RNG, así no se repite ninguna hasta agotar el banco. */
const salidas = new WeakMap<Rng, Map<string, Set<number>>>();

function barajar(rng: Rng): (n: number) => number[] {
  return (n) => {
    const orden = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [orden[i], orden[j]] = [orden[j]!, orden[i]!];
    }
    return orden;
  };
}

function generar(p: ParametrosElegir, rng: Rng): RetoElegir {
  const porBanco = salidas.get(rng) ?? new Map<string, Set<number>>();
  salidas.set(rng, porBanco);
  const banco = p.preguntas.map((q) => textoEnunciado(q)).join('|');
  let usadas = porBanco.get(banco) ?? new Set<number>();
  if (usadas.size >= p.preguntas.length) usadas = new Set();
  porBanco.set(banco, usadas);
  const libres = p.preguntas.map((_, i) => i).filter((i) => !usadas.has(i));
  const indice = libres[Math.floor(rng() * libres.length)]!;
  usadas.add(indice);
  return construir(p.modo, p.preguntas[indice]!, barajar(rng));
}

const trozosEnunciado = (q: PreguntaElegir): Locucion[] =>
  Array.isArray(q.enunciado) ? q.enunciado.map(({ texto, idioma }) => ({ texto, idioma })) : [{ texto: q.enunciado, idioma: q.idioma ?? 'es' }];

const textoEnunciado = (q: PreguntaElegir): string =>
  trozosEnunciado(q).map((t) => t.texto.trim()).join(' ');

/** Monta el Reto con las opciones en el orden que da `ordenar` (una permutación de 0..n-1). */
export function construir(modo: ModoElegir, q: PreguntaElegir, ordenar: (n: number) => number[]): RetoElegir {
  const orden = ordenar(q.opciones.length);
  const opciones = orden.map((i) => {
    const { texto, idioma = 'es', emoji, imagen } = q.opciones[i]!;
    return { texto, idioma, ...(emoji !== undefined && { emoji }), ...(imagen !== undefined && { imagen }) };
  });
  const correctas = orden.flatMap((i, pos) => (q.opciones[i]!.correcta ? [pos] : []));
  return { enunciado: textoEnunciado(q), locucion: trozosEnunciado(q), modo, opciones, correctas };
}

function evaluar(reto: RetoElegir, respuesta: RespuestaElegir): Evaluacion {
  const marcadas = [...new Set(respuesta.marcadas)].sort((a, b) => a - b);
  const ok = marcadas.length === reto.correctas.length && marcadas.every((m, i) => m === reto.correctas[i]);
  return ok ? { correcta: true } : { correcta: false, pista: PISTA_ELEGIR };
}

export const elegir: Mecanica<ParametrosElegir, RetoElegir, RespuestaElegir> = {
  id: 'elegir',
  leerParametros,
  generar,
  evaluar,
};
