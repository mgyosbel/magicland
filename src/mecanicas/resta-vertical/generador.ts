import { elegir, type Rng } from '../azar';
import type { Evaluacion, Mecanica, ResultadoParametros } from '../contrato';

export interface ParametrosResta {
  cifras: number;
  /** Número exacto de llevadas. */
  llevadas: number;
  /** El minuendo tiene un 0 en las decenas. */
  ceroIntermedio: boolean;
}

export interface RetoResta {
  minuendo: number;
  sustraendo: number;
  /** Cifras de la solución por columna, empezando por las unidades (siempre 3, con ceros a la izquierda). */
  columnas: number[];
  /** Llevada que entra en cada columna (la de unidades siempre es 0). */
  llevadas: number[];
}

export interface RespuestaResta {
  /** Cifras escritas por columna, empezando por las unidades. */
  columnas: (number | null)[];
}

const NOMBRES = ['unidades', 'decenas', 'centenas'];
const CIFRAS = 3;

function leerParametros(p: Record<string, unknown>): ResultadoParametros<ParametrosResta> {
  const errores: string[] = [];
  const { cifras, llevadas, ceroIntermedio } = p;
  if (cifras !== 3) errores.push('cifras: solo se admiten restas de 3 cifras');
  if (typeof llevadas !== 'number' || !Number.isInteger(llevadas) || llevadas < 0 || llevadas > 2)
    errores.push('llevadas: debe ser un entero entre 0 y 2');
  if (ceroIntermedio !== undefined && typeof ceroIntermedio !== 'boolean')
    errores.push('ceroIntermedio: debe ser true o false');
  if (errores.length) return { ok: false, errores };
  return { ok: true, parametros: { cifras: 3, llevadas: llevadas as number, ceroIntermedio: ceroIntermedio === true } };
}

function generar(p: ParametrosResta, rng: Rng): RetoResta {
  // Solo las unidades y las decenas pueden generar llevada: el resultado nunca es negativo.
  const opciones = [[], [0], [1], [0, 1]].filter((s) => s.length === p.llevadas);
  for (let intento = 0; intento < 100; intento++) {
    const conLlevada = new Set(elegir(rng, opciones));
    const a: number[] = [];
    const b: number[] = [];
    let entra = 0;
    let posible = true;
    for (let i = 0; i < CIFRAS && posible; i++) {
      const min = i === CIFRAS - 1 ? 1 : 0;
      const pares: [number, number][] = [];
      for (let x = min; x <= 9; x++) {
        if (p.ceroIntermedio && i === 1 && x !== 0) continue;
        for (let y = min; y <= 9; y++) if (x < y + entra === conLlevada.has(i)) pares.push([x, y]);
      }
      if (pares.length === 0) posible = false;
      else {
        const [x, y] = elegir(rng, pares);
        a.push(x);
        b.push(y);
        entra = conLlevada.has(i) ? 1 : 0;
      }
    }
    if (!posible) continue;
    const valor = (d: number[]) => d.reduceRight((acc, c) => acc * 10 + c, 0);
    if (valor(a) <= valor(b)) continue;
    return construir(valor(a), valor(b));
  }
  throw new Error(`resta-vertical: no se puede generar un Reto con ${JSON.stringify(p)}`);
}

/** Calcula columnas y llevadas de una resta (minuendo ≥ sustraendo, 3 cifras). */
export function construir(minuendo: number, sustraendo: number): RetoResta {
  let x = minuendo;
  let y = sustraendo;
  const columnas: number[] = [];
  const llevadas: number[] = [];
  let entra = 0;
  for (let i = 0; i < CIFRAS; i++) {
    const resta = y % 10 + entra;
    const presta = x % 10 < resta;
    llevadas.push(entra);
    columnas.push((presta ? 10 : 0) + (x % 10) - resta);
    entra = presta ? 1 : 0;
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }
  return { minuendo, sustraendo, columnas, llevadas };
}

function evaluar(reto: RetoResta, respuesta: RespuestaResta): Evaluacion {
  const significativas = String(reto.minuendo - reto.sustraendo).length;
  for (let i = 0; i < reto.columnas.length; i++) {
    const escrita = respuesta.columnas[i];
    if (escrita === reto.columnas[i] || (i >= significativas && (escrita ?? null) === null)) continue;
    const nombre = NOMBRES[i]!;
    if (reto.llevadas[i] === 1) return { correcta: false, pista: `Revisa las ${nombre}: ¿te llevabas una?` };
    const siguiente = reto.llevadas[i + 1] === 1;
    if (siguiente)
      return { correcta: false, pista: `En las ${nombre} arriba hay menos: añade 10 y llévate una.` };
    return { correcta: false, pista: `¡Casi! Resta otra vez las ${nombre} con calma.` };
  }
  if (respuesta.columnas.slice(reto.columnas.length).some((c) => c !== null && c !== 0))
    return { correcta: false, pista: '¡Casi! Sobra alguna cifra a la izquierda.' };
  return { correcta: true };
}

export const restaVertical: Mecanica<ParametrosResta, RetoResta, RespuestaResta> = {
  id: 'resta-vertical',
  leerParametros,
  generar,
  evaluar,
};
