import { numeroATexto, fragmentosDe } from '../../audio/numeros';
import { entero, type Rng } from '../azar';
import type { Evaluacion, Mecanica, ResultadoParametros } from '../contrato';

export interface ParametrosDictado {
  cifrasMin: number;
  cifrasMax: number;
  /** El número tiene al menos un 0 en una posición intermedia (p. ej. 205, 1047). */
  conCeros: boolean;
}

export interface RetoDictado {
  numero: number;
  /** El número en palabras, tal como lo dice el Eco del Mago. */
  texto: string;
  /** Ids de los fragmentos de audio que se reproducen en orden. */
  fragmentos: string[];
}

export interface RespuestaDictado {
  numero: number | null;
}

const NOMBRES = ['unidades', 'decenas', 'centenas', 'unidades de mil'];

function leerParametros(p: Record<string, unknown>): ResultadoParametros<ParametrosDictado> {
  const errores: string[] = [];
  const { cifrasMin, cifrasMax, conCeros } = p;
  const esCifras = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= 4;
  if (!esCifras(cifrasMin)) errores.push('cifrasMin: debe ser un entero entre 1 y 4');
  if (!esCifras(cifrasMax)) errores.push('cifrasMax: debe ser un entero entre 1 y 4');
  if (esCifras(cifrasMin) && esCifras(cifrasMax) && cifrasMin > cifrasMax)
    errores.push('cifrasMin: no puede ser mayor que cifrasMax');
  if (conCeros !== undefined && typeof conCeros !== 'boolean') errores.push('conCeros: debe ser true o false');
  if (conCeros === true && esCifras(cifrasMin) && cifrasMin < 3)
    errores.push('conCeros: necesita números de al menos 3 cifras');
  if (errores.length) return { ok: false, errores };
  return {
    ok: true,
    parametros: { cifrasMin: cifrasMin as number, cifrasMax: cifrasMax as number, conCeros: conCeros === true },
  };
}

function generar(p: ParametrosDictado, rng: Rng): RetoDictado {
  const cifras = entero(rng, p.cifrasMin, p.cifrasMax);
  const digitos = Array.from({ length: cifras }, (_, i) => entero(rng, i === 0 ? 1 : 0, 9));
  if (p.conCeros) digitos[entero(rng, 1, cifras - 2)] = 0;
  return construir(Number(digitos.join('')));
}

export function construir(numero: number): RetoDictado {
  return { numero, texto: numeroATexto(numero), fragmentos: fragmentosDe(numero) };
}

function evaluar(reto: RetoDictado, respuesta: RespuestaDictado): Evaluacion {
  if (respuesta.numero === reto.numero) return { correcta: true };
  if (respuesta.numero === null || !Number.isInteger(respuesta.numero) || respuesta.numero < 0)
    return { correcta: false, pista: 'Escucha otra vez al Eco del Mago y escribe el número que oigas.' };
  const esperado = String(reto.numero);
  const escrito = String(respuesta.numero);
  if (escrito.length > esperado.length)
    return { correcta: false, pista: `¡Casi! El número tiene ${esperado.length} cifras y tú escribiste más. ¿Sobra algún cero?` };
  if (escrito.length < esperado.length)
    return { correcta: false, pista: `¡Casi! El número tiene ${esperado.length} cifras. ¿Falta algún cero?` };
  for (let i = 0; i < esperado.length; i++)
    if (escrito[i] !== esperado[i])
      return { correcta: false, pista: `¡Casi! Escucha otra vez las ${NOMBRES[esperado.length - 1 - i]}.` };
  return { correcta: false };
}

export const dictado: Mecanica<ParametrosDictado, RetoDictado, RespuestaDictado> = {
  id: 'dictado',
  leerParametros,
  generar,
  evaluar,
};
