import { elegir, type Rng } from '../azar';
import type { Evaluacion, Mecanica, ResultadoParametros } from '../contrato';

export interface ParametrosSuma {
  cifras: number;
  /** Número exacto de llevadas. */
  llevadas: number;
  /** Al menos un sumando tiene un 0 en las decenas. */
  ceroIntermedio: boolean;
}

export interface RetoSuma {
  sumandos: [number, number];
  /** Cifras de la solución por columna, empezando por las unidades. */
  columnas: number[];
  /** Llevada que entra en cada columna (la de unidades siempre es 0). */
  llevadas: number[];
}

export interface RespuestaSuma {
  /** Cifras escritas por columna, empezando por las unidades. */
  columnas: (number | null)[];
}

const NOMBRES = ['unidades', 'decenas', 'centenas', 'unidades de mil'];

function leerParametros(p: Record<string, unknown>): ResultadoParametros<ParametrosSuma> {
  const errores: string[] = [];
  const { cifras, llevadas, ceroIntermedio } = p;
  if (cifras !== 3) errores.push('cifras: solo se admiten sumas de 3 cifras');
  if (typeof llevadas !== 'number' || !Number.isInteger(llevadas) || llevadas < 0 || llevadas > 3)
    errores.push('llevadas: debe ser un entero entre 0 y 3');
  if (ceroIntermedio !== undefined && typeof ceroIntermedio !== 'boolean')
    errores.push('ceroIntermedio: debe ser true o false');
  if (errores.length) return { ok: false, errores };
  return { ok: true, parametros: { cifras: 3, llevadas: llevadas as number, ceroIntermedio: ceroIntermedio === true } };
}

function subconjuntos(n: number, k: number): number[][] {
  const res: number[][] = [];
  for (let m = 0; m < 1 << n; m++) {
    const s = [...Array(n).keys()].filter((i) => m & (1 << i));
    if (s.length === k) res.push(s);
  }
  return res;
}

function generar(p: ParametrosSuma, rng: Rng): RetoSuma {
  const n = p.cifras;
  const opciones = subconjuntos(n, p.llevadas);
  for (let intento = 0; intento < 100; intento++) {
    const conLlevada = new Set(elegir(rng, opciones));
    const a: number[] = [];
    const b: number[] = [];
    let entra = 0;
    let posible = true;
    for (let i = 0; i < n && posible; i++) {
      const min = i === n - 1 ? 1 : 0;
      const pares: [number, number][] = [];
      for (let x = min; x <= 9; x++)
        for (let y = min; y <= 9; y++) {
          if (p.ceroIntermedio && i === 1 && x !== 0 && y !== 0) continue;
          if (x + y + entra >= 10 === conLlevada.has(i)) pares.push([x, y]);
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
    return construir(valor(a), valor(b));
  }
  throw new Error(`suma-vertical: no se puede generar un Reto con ${JSON.stringify(p)}`);
}

/** Calcula columnas y llevadas de una suma. */
export function construir(a: number, b: number): RetoSuma {
  let x = a;
  let y = b;
  const columnas: number[] = [];
  const llevadas: number[] = [];
  let entra = 0;
  while (x > 0 || y > 0 || entra > 0) {
    const s = (x % 10) + (y % 10) + entra;
    llevadas.push(entra);
    columnas.push(s % 10);
    entra = s >= 10 ? 1 : 0;
    x = Math.floor(x / 10);
    y = Math.floor(y / 10);
  }
  return { sumandos: [a, b], columnas, llevadas };
}

function evaluar(reto: RetoSuma, respuesta: RespuestaSuma): Evaluacion {
  for (let i = 0; i < reto.columnas.length; i++) {
    if (respuesta.columnas[i] === reto.columnas[i]) continue;
    const nombre = NOMBRES[i] ?? 'última columna';
    if (i === reto.columnas.length - 1 && i >= reto.sumandos.map(String).reduce((m, s) => Math.max(m, s.length), 0))
      return { correcta: false, pista: `¡Casi! Te sobró una llevada: escríbela en las ${nombre}.` };
    if (reto.llevadas[i] === 1)
      return { correcta: false, pista: `Revisa las ${nombre}: ¿te llevabas una?` };
    return { correcta: false, pista: `¡Casi! Suma otra vez las ${nombre} con calma.` };
  }
  if (respuesta.columnas.slice(reto.columnas.length).some((c) => c !== null && c !== 0))
    return { correcta: false, pista: '¡Casi! Sobra alguna cifra a la izquierda.' };
  return { correcta: true };
}

export const sumaVertical: Mecanica<ParametrosSuma, RetoSuma, RespuestaSuma> = {
  id: 'suma-vertical',
  leerParametros,
  generar,
  evaluar,
};
