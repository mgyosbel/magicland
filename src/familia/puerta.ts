import { entero, type Rng } from '../mecanicas/azar';

export interface PreguntaPuerta {
  texto: string;
  respuesta: number;
}

/** Multiplicación que un adulto resuelve al momento y una niña de 7 años todavía no. */
export function preguntaPuerta(rng: Rng): PreguntaPuerta {
  const a = entero(rng, 6, 9);
  const b = entero(rng, 6, 9);
  return { texto: `${a} × ${b}`, respuesta: a * b };
}

export function respuestaCorrecta(p: PreguntaPuerta, texto: string): boolean {
  return texto.trim() !== '' && Number(texto.trim()) === p.respuesta;
}
