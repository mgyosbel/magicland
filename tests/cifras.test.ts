import { describe, expect, it } from 'vitest';
import { cifrasDe, NOMBRES_COLUMNA, valorDeCifras } from '../src/mecanicas/cifras';

describe('cifras', () => {
  it('compone un número a partir de sus cifras desde las unidades', () => {
    expect(valorDeCifras([3, 0, 7])).toBe(703);
    expect(valorDeCifras([])).toBe(0);
  });

  it('descompone un número en columnas con ceros a la izquierda', () => {
    expect(cifrasDe(703, 3)).toEqual([3, 0, 7]);
    expect(cifrasDe(42, 3)).toEqual([2, 4, 0]);
  });

  it('cifrasDe y valorDeCifras son inversas', () => {
    for (const n of [0, 9, 100, 507, 999]) expect(valorDeCifras(cifrasDe(n, 3))).toBe(n);
  });

  it('nombra las columnas desde las unidades', () => {
    expect(NOMBRES_COLUMNA.slice(0, 3)).toEqual(['unidades', 'decenas', 'centenas']);
  });
});
