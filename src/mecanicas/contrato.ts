import type { Rng } from './azar';

export type ResultadoParametros<P> = { ok: true; parametros: P } | { ok: false; errores: string[] };

/** Resultado de evaluar la respuesta a un Reto. Los errores solo generan pistas del Cuervo Guía. */
export interface Evaluacion {
  correcta: boolean;
  /** Pista amable del Cuervo Guía cuando la respuesta no es correcta. */
  pista?: string;
  /** Paso bueno que aún no completa el Reto (p. ej. una palabra corregida de varias): ni acierto ni fallo. */
  parcial?: boolean;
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

/**
 * Lo que la Misión necesita de la vista de un Reto: recoger la respuesta (con el Teclado) y mostrar el resultado.
 * La vista nunca evalúa: eso lo hace la Mecánica.
 */
export interface VistaReto<A> {
  /** Cómo se responde: con el Teclado (por defecto) o tocando la propia vista, que emite EVENTO_RESPONDER. */
  readonly entrada?: 'teclado' | 'toque';
  cifra(n: number): void;
  borrar(): void;
  limpiar(): void;
  respuesta(): A;
  mostrarEvaluacion(evaluacion: Evaluacion): void;
  /** El Cuervo Guía enseña la solución y el Reto queda cerrado. */
  mostrarSolucion(): void;
}

/** Lo emite una vista de `entrada: 'toque'` cuando la niña ya ha respondido y hay que comprobar. */
export const EVENTO_RESPONDER = 'responder';

export interface RetoPresentado<V> {
  vista: V;
  /** Evalúa con la Mecánica la respuesta que recoge la vista y se la muestra. */
  comprobar(): Evaluacion;
}

/** Genera un Reto para los parámetros de un Grado, crea su vista y la conecta con la evaluación de la Mecánica. */
export function presentarReto<P, R, A, V extends VistaReto<A>>(
  mecanica: Mecanica<P, R, A>,
  parametros: Record<string, unknown>,
  rng: Rng,
  crearVista: (reto: R) => V,
): RetoPresentado<V> {
  const p = mecanica.leerParametros(parametros);
  if (!p.ok) throw new Error(p.errores.join('; '));
  const reto = mecanica.generar(p.parametros, rng);
  const vista = crearVista(reto);
  return {
    vista,
    comprobar() {
      const evaluacion = mecanica.evaluar(reto, vista.respuesta());
      vista.mostrarEvaluacion(evaluacion);
      return evaluacion;
    },
  };
}
