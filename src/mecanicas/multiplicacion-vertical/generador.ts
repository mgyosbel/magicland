import { elegir, type Rng } from '../azar';
import { cifrasDe, NOMBRES_COLUMNA as NOMBRES } from '../cifras';
import type { Evaluacion, Mecanica, ResultadoParametros } from '../contrato';

export interface ParametrosMultiplicacion {
  multiplicadorMin: number;
  multiplicadorMax: number;
  /** Las unidades se llevan algo a las decenas. */
  llevada: boolean;
  cifrasResultado: 2 | 3;
}

/** Multiplicación de 2 cifras por 1 cifra en formato vertical. */
export interface RetoMultiplicacion {
  multiplicando: number;
  multiplicador: number;
  producto: number;
  /** Cifras del producto por columna, empezando por las unidades (siempre 3). */
  columnas: number[];
  /** Lo que las unidades se llevan a las decenas (0 si nada). */
  llevada: number;
}

export interface RespuestaMultiplicacion {
  columnas: (number | null)[];
}

const COLUMNAS = 3;

function leerParametros(p: Record<string, unknown>): ResultadoParametros<ParametrosMultiplicacion> {
  const errores: string[] = [];
  const { multiplicadorMin, multiplicadorMax, llevada, cifrasResultado } = p;
  const esMult = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 2 && x <= 9;
  if (!esMult(multiplicadorMin)) errores.push('multiplicadorMin: debe ser un entero del 2 al 9');
  if (!esMult(multiplicadorMax)) errores.push('multiplicadorMax: debe ser un entero del 2 al 9');
  if (esMult(multiplicadorMin) && esMult(multiplicadorMax) && multiplicadorMin > multiplicadorMax)
    errores.push('multiplicadorMin: no puede ser mayor que multiplicadorMax');
  if (typeof llevada !== 'boolean') errores.push('llevada: debe ser true o false');
  if (cifrasResultado !== 2 && cifrasResultado !== 3) errores.push('cifrasResultado: debe ser 2 o 3');
  if (llevada === false && cifrasResultado === 3) errores.push('cifrasResultado: un resultado de 3 cifras no puede ser sin llevada');
  if (errores.length) return { ok: false, errores };
  return {
    ok: true,
    parametros: {
      multiplicadorMin: multiplicadorMin as number,
      multiplicadorMax: multiplicadorMax as number,
      llevada: llevada as boolean,
      cifrasResultado: cifrasResultado as 2 | 3,
    },
  };
}

export function construir(multiplicando: number, multiplicador: number): RetoMultiplicacion {
  const producto = multiplicando * multiplicador;
  return {
    multiplicando,
    multiplicador,
    producto,
    columnas: cifrasDe(producto, COLUMNAS),
    llevada: Math.floor(((multiplicando % 10) * multiplicador) / 10),
  };
}

function generar(p: ParametrosMultiplicacion, rng: Rng): RetoMultiplicacion {
  const candidatos: RetoMultiplicacion[] = [];
  for (let m = p.multiplicadorMin; m <= p.multiplicadorMax; m++)
    for (let a = 10; a <= 99; a++) {
      const r = construir(a, m);
      if (r.llevada > 0 === p.llevada && String(r.producto).length === p.cifrasResultado) candidatos.push(r);
    }
  return elegir(rng, candidatos);
}

function evaluar(reto: RetoMultiplicacion, respuesta: RespuestaMultiplicacion): Evaluacion {
  const significativas = String(reto.producto).length;
  const unidades = reto.multiplicando % 10;
  const decenas = Math.floor(reto.multiplicando / 10);
  for (let i = 0; i < significativas; i++) {
    if (respuesta.columnas[i] === reto.columnas[i]) continue;
    if (i === 0) return { correcta: false, pista: `Empieza por las unidades: ¿cuánto es ${unidades} × ${reto.multiplicador}? Escribe solo la última cifra.` };
    if (i === 1)
      return {
        correcta: false,
        pista: reto.llevada
          ? `Revisa las decenas: ${decenas} × ${reto.multiplicador} y súmale la llevada que te trajeron las unidades.`
          : `Revisa las decenas: multiplica ${decenas} × ${reto.multiplicador}.`,
      };
    return { correcta: false, pista: `¡Casi! Lo que sobra de las decenas va entero a las ${NOMBRES[2]}.` };
  }
  if (respuesta.columnas.slice(significativas).some((c) => c !== null && c !== 0))
    return { correcta: false, pista: '¡Casi! Sobra alguna cifra a la izquierda.' };
  return { correcta: true };
}

export const multiplicacionVertical: Mecanica<ParametrosMultiplicacion, RetoMultiplicacion, RespuestaMultiplicacion> = {
  id: 'multiplicacion-vertical',
  leerParametros,
  generar,
  evaluar,
};
