import type { Rng } from '../azar';
import type { Evaluacion, Mecanica, ResultadoParametros } from '../contrato';

/** Un cartel de la lista del Grado: la oración tal como se muestra y las palabras con mayúscula indebida. */
export interface CartelCorregir {
  oracion: string;
  /** Palabras (sin puntuación) que deberían ir en minúscula. */
  corregir: string[];
}

export interface ParametrosCorregir {
  carteles: CartelCorregir[];
}

export interface RetoCorregir {
  /** La oración separada por espacios, con su puntuación pegada. */
  palabras: string[];
  /** Índices de las palabras que hay que corregir, en orden. */
  corregir: number[];
  /** La oración ya corregida, palabra a palabra. */
  correccion: string[];
}

export interface RespuestaCorregir {
  /** Índice de la palabra recién tocada; null si aún no se ha tocado ninguna. */
  tocada: number | null;
  /** Palabras ya corregidas antes de este toque. */
  corregidas: number[];
  /** Fallos previos en este Reto: decide qué pista da el Cuervo Guía. */
  fallos: number;
}

const esTexto = (x: unknown): x is string => typeof x === 'string' && x.trim() !== '';
const trocear = (oracion: string) => oracion.trim().split(/\s+/);
/** La palabra sin la puntuación que lleva pegada («Árbol.» → «Árbol»). */
const limpia = (s: string) => s.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
const minuscula = (s: string) => s.replace(/\p{L}/u, (c) => c.toLowerCase());
const empiezaEnMayuscula = (s: string) => /^\p{Lu}/u.test(s);

function leerParametros(p: Record<string, unknown>): ResultadoParametros<ParametrosCorregir> {
  const errores: string[] = [];
  const { carteles } = p;
  if (!Array.isArray(carteles) || carteles.length === 0) errores.push('carteles: debe haber al menos uno');
  else
    carteles.forEach((c: unknown, i) => {
      const ruta = `carteles[${i}]`;
      if (typeof c !== 'object' || c === null) return errores.push(`${ruta}: debe ser un objeto`);
      const { oracion, corregir } = c as Record<string, unknown>;
      if (!esTexto(oracion)) errores.push(`${ruta}.oracion: es obligatoria`);
      if (!Array.isArray(corregir) || corregir.length === 0 || !corregir.every(esTexto))
        return errores.push(`${ruta}.corregir: indica al menos una palabra`);
      if (new Set(corregir).size !== corregir.length) errores.push(`${ruta}.corregir: no se pueden repetir palabras`);
      if (!esTexto(oracion)) return undefined;
      const palabras = trocear(oracion).map(limpia);
      for (const w of corregir as string[]) {
        const veces = palabras.filter((x) => x === w).length;
        if (veces === 0) errores.push(`${ruta}.corregir: «${w}» no está en la oración`);
        else if (veces > 1) errores.push(`${ruta}.corregir: «${w}» aparece más de una vez`);
        else if (palabras.indexOf(w) === 0) errores.push(`${ruta}.corregir: «${w}» es la primera palabra y lleva mayúscula`);
        else if (!empiezaEnMayuscula(w)) errores.push(`${ruta}.corregir: «${w}» debe empezar en mayúscula`);
      }
      return undefined;
    });
  if (errores.length) return { ok: false, errores };
  return { ok: true, parametros: { carteles: carteles as CartelCorregir[] } };
}

export function construir(c: CartelCorregir): RetoCorregir {
  const palabras = trocear(c.oracion);
  const limpias = palabras.map(limpia);
  const corregir = c.corregir.map((w) => limpias.indexOf(w)).sort((a, b) => a - b);
  return { palabras, corregir, correccion: palabras.map((p, i) => (corregir.includes(i) ? minuscula(p) : p)) };
}

/** Carteles ya salidos con cada RNG: una Misión usa un único RNG, así no se repite ninguno hasta agotar la lista. */
const salidos = new WeakMap<Rng, Map<string, Set<number>>>();

function generar(p: ParametrosCorregir, rng: Rng): RetoCorregir {
  const porLista = salidos.get(rng) ?? new Map<string, Set<number>>();
  salidos.set(rng, porLista);
  const lista = p.carteles.map((c) => c.oracion).join('|');
  let usados = porLista.get(lista) ?? new Set<number>();
  if (usados.size >= p.carteles.length) usados = new Set();
  porLista.set(lista, usados);
  const libres = p.carteles.map((_, i) => i).filter((i) => !usados.has(i));
  const indice = libres[Math.floor(rng() * libres.length)]!;
  usados.add(indice);
  return construir(p.carteles[indice]!);
}

export const PISTA_REGLA = '¡Casi! Recuerda: los nombres comunes van en minúscula. Solo llevan mayúscula los nombres propios y la primera palabra.';
export const PISTA_SENALAR = '¡Mira la palabra que brilla! ¿Debería ir en minúscula?';

function evaluar(reto: RetoCorregir, r: RespuestaCorregir): Evaluacion {
  if (r.tocada !== null && reto.corregir.includes(r.tocada) && !r.corregidas.includes(r.tocada)) {
    const pendientes = reto.corregir.filter((i) => i !== r.tocada && !r.corregidas.includes(i));
    return pendientes.length === 0 ? { correcta: true } : { correcta: false, parcial: true };
  }
  return { correcta: false, pista: r.fallos === 0 ? PISTA_REGLA : PISTA_SENALAR };
}

export const corregir: Mecanica<ParametrosCorregir, RetoCorregir, RespuestaCorregir> = {
  id: 'corregir',
  leerParametros,
  generar,
  evaluar,
};
