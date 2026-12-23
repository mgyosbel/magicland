/** Nombre de cada columna de una operación, empezando por las unidades. */
export const NOMBRES_COLUMNA = ['unidades', 'decenas', 'centenas', 'unidades de mil'] as const;

/** Valor de un número a partir de sus cifras, empezando por las unidades. */
export function valorDeCifras(cifras: readonly number[]): number {
  return cifras.reduceRight((acc, c) => acc * 10 + c, 0);
}

/** Cifras de un número por columna, empezando por las unidades (con ceros a la izquierda hasta `columnas`). */
export function cifrasDe(n: number, columnas: number): number[] {
  return Array.from({ length: columnas }, (_, i) => Math.floor(n / 10 ** i) % 10);
}
