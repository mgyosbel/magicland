import type { Rng } from './azar';

export type ResultadoParametros<P> = { ok: true; parametros: P } | { ok: false; errores: string[] };

/** Resultado de evaluar la respuesta a un Reto. Los errores solo generan pistas del Cuervo Guía. */
export interface Evaluacion {
  correcta: boolean;
  /** Pista amable del Cuervo Guía cuando la respuesta no es correcta. */
  pista?: string;
}

/**
 * Contrato común de toda Mecánica: interpretar los parámetros de un Grado,
 * generar un Reto (determinista dado el RNG) y evaluar la respuesta.
 */
export interface Mecanica<P, R, A> {
  readonly id: string;
  leerParametros(parametros: Record<string, unknown>): ResultadoParametros<P>;
  generar(parametros: P, rng: Rng): R;
  evaluar(reto: R, respuesta: A): Evaluacion;
}
