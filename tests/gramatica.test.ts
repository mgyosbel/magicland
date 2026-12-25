import { describe, expect, it } from 'vitest';
import { a, de } from '../src/domain/gramatica';

describe('contracciones', () => {
  it('«de El …» → «del …»', () => expect(de('El Bosque de las Luciérnagas')).toBe('del Bosque de las Luciérnagas'));
  it('«a el …» → «al …»', () => expect(a('el Volcán')).toBe('al Volcán'));
  it('sin artículo «el» no contrae', () => {
    expect(de('La Isla de los Dinosaurios Numéricos')).toBe('de La Isla de los Dinosaurios Numéricos');
    expect(de('Elfolandia')).toBe('de Elfolandia');
    expect(a('Los Picos')).toBe('a Los Picos');
  });
});
