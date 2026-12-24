import { elegir, entero, type Rng } from '../azar';
import type { Evaluacion, Mecanica, ResultadoParametros } from '../contrato';

export interface ParametrosTabla {
  /** Tablas que entran en el Grado (del 2 al 12). */
  tablas: number[];
  /** Se pregunta el factor (`3 × ? = 21`) en lugar del producto. */
  factorDesconocido: boolean;
}

export interface RetoTabla {
  tabla: number;
  /** Del 1 al 10. */
  factor: number;
  producto: number;
  incognita: 'producto' | 'factor';
}

export interface RespuestaTabla {
  numero: number | null;
}

const TABLA_MIN = 2;
const TABLA_MAX = 12;
const FACTOR_MAX = 10;
const VECES = ['', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];

function leerParametros(p: Record<string, unknown>): ResultadoParametros<ParametrosTabla> {
  const errores: string[] = [];
  const { tablas, factorDesconocido } = p;
  const valida = (t: unknown) => typeof t === 'number' && Number.isInteger(t) && t >= TABLA_MIN && t <= TABLA_MAX;
  if (!Array.isArray(tablas) || tablas.length === 0 || !tablas.every(valida))
    errores.push(`tablas: debe ser una lista de enteros del ${TABLA_MIN} al ${TABLA_MAX}`);
  if (factorDesconocido !== undefined && typeof factorDesconocido !== 'boolean')
    errores.push('factorDesconocido: debe ser true o false');
  if (errores.length) return { ok: false, errores };
  return { ok: true, parametros: { tablas: [...(tablas as number[])], factorDesconocido: factorDesconocido === true } };
}

function generar(p: ParametrosTabla, rng: Rng): RetoTabla {
  const tabla = elegir(rng, p.tablas);
  const factor = entero(rng, 1, FACTOR_MAX);
  return { tabla, factor, producto: tabla * factor, incognita: p.factorDesconocido ? 'factor' : 'producto' };
}

function evaluar(reto: RetoTabla, respuesta: RespuestaTabla): Evaluacion {
  const esperado = reto.incognita === 'producto' ? reto.producto : reto.factor;
  if (respuesta.numero === esperado) return { correcta: true };
  if (respuesta.numero === null) return { correcta: false, pista: 'Escribe con el teclado el número que falta.' };
  if (reto.incognita === 'factor')
    return { correcta: false, pista: `¡Casi! ¿Cuántas veces tienes que juntar el ${reto.tabla} para llegar a ${reto.producto}?` };
  return { correcta: false, pista: `¡Casi! Repasa la tabla del ${reto.tabla}: es juntar el ${reto.tabla} ${VECES[reto.factor]} ${reto.factor === 1 ? 'vez' : 'veces'}.` };
}

export const tabla: Mecanica<ParametrosTabla, RetoTabla, RespuestaTabla> = {
  id: 'tabla',
  leerParametros,
  generar,
  evaluar,
};
