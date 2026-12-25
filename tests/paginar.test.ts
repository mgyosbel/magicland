import { describe, expect, it } from 'vitest';
import { acotarPagina, paginaDe, paginar } from '../src/escenas/ui/paginar';

describe('paginar', () => {
  it('reparte la lista en páginas del tamaño pedido', () => {
    expect(paginar([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([[1, 2, 3], [4, 5, 6], [7]]);
  });

  it('una lista que cabe ocupa una sola página', () => {
    expect(paginar([1, 2, 3], 3)).toEqual([[1, 2, 3]]);
  });

  it('una lista vacía da una página vacía', () => {
    expect(paginar([], 3)).toEqual([[]]);
  });

  it('rechaza tamaños de página no válidos', () => {
    expect(() => paginar([1], 0)).toThrow();
  });
});

describe('acotarPagina', () => {
  it('mantiene el índice dentro de las páginas disponibles', () => {
    expect(acotarPagina(-1, 3)).toBe(0);
    expect(acotarPagina(1, 3)).toBe(1);
    expect(acotarPagina(5, 3)).toBe(2);
    expect(acotarPagina(2, 0)).toBe(0);
    expect(acotarPagina(Number.NaN, 3)).toBe(0);
  });
});

describe('paginaDe', () => {
  it('da la página que contiene el primer elemento que cumple la condición', () => {
    expect(paginaDe(['a', 'b', 'c', 'd', 'e'], 3, (x) => x === 'e')).toBe(1);
    expect(paginaDe(['a', 'b', 'c', 'd', 'e'], 3, (x) => x === 'c')).toBe(0);
  });

  it('sin ningún elemento que la cumpla, empieza en la primera página', () => {
    expect(paginaDe(['a', 'b', 'c', 'd'], 3, () => false)).toBe(0);
  });
});
