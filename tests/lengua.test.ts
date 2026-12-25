import { describe, expect, it } from 'vitest';
import { acentuacion, encuentrosVocalicos, silabaTonica, silabear, tieneTiempoCompuesto } from '../src/contenido/lengua';

describe('silabear', () => {
  it.each([
    ['luna', 'lu-na'],
    ['mariposa', 'ma-ri-po-sa'],
    ['dinosaurio', 'di-no-sau-rio'],
    ['huevo', 'hue-vo'],
    ['cuento', 'cuen-to'],
    ['árbol', 'ár-bol'],
    ['búho', 'bú-ho'],
    ['murciélago', 'mur-cié-la-go'],
    ['koala', 'ko-a-la'],
    ['leer', 'le-er'],
    ['día', 'dí-a'],
    ['baúl', 'ba-úl'],
    ['pingüino', 'pin-güi-no'],
    ['queso', 'que-so'],
    ['guitarra', 'gui-ta-rra'],
    ['estrella', 'es-tre-lla'],
    ['hombre', 'hom-bre'],
    ['instante', 'ins-tan-te'],
    ['rey', 'rey'],
    ['mayo', 'ma-yo'],
    ['Lucecita', 'Lu-ce-ci-ta'],
    ['ciudad', 'ciu-dad'],
    ['construir', 'cons-truir'],
  ])('%s → %s', (palabra, esperado) => {
    expect(silabear(palabra).join('-')).toBe(esperado);
  });
});

describe('sílaba tónica y acentuación', () => {
  it.each([
    ['camión', 1, 'aguda'],
    ['reloj', 1, 'aguda'],
    ['árbol', 0, 'grave'],
    ['casa', 0, 'grave'],
    ['lápiz', 0, 'grave'],
    ['murciélago', 1, 'esdrujula'],
    ['pájaro', 0, 'esdrujula'],
    ['ratón', 1, 'aguda'],
    ['búho', 0, 'grave'],
  ] as const)('%s', (palabra, tonica, tipo) => {
    expect(silabaTonica(palabra)).toBe(tonica);
    expect(acentuacion(palabra)).toBe(tipo);
  });
});

describe('encuentrosVocalicos', () => {
  it.each([
    ['luna', 0, 0],
    ['huevo', 1, 0],
    ['dinosaurio', 2, 0],
    ['koala', 0, 1],
    ['leer', 0, 1],
    ['río', 0, 1],
    ['búho', 0, 1],
    ['queso', 0, 0],
    ['buey', 1, 0],
  ])('%s: %i diptongos, %i hiatos', (palabra, diptongos, hiatos) => {
    expect(encuentrosVocalicos(palabra)).toEqual({ diptongos, hiatos });
  });
});

describe('tieneTiempoCompuesto', () => {
  it('detecta haber + participio', () => {
    expect(tieneTiempoCompuesto('Ya he comido.')).toBe(true);
    expect(tieneTiempoCompuesto('El búho había volado.')).toBe(true);
    expect(tieneTiempoCompuesto('Mañana habrá dicho que sí.')).toBe(true);
  });
  it('acepta tiempos simples y voy a + infinitivo', () => {
    expect(tieneTiempoCompuesto('Ayer comí moras.')).toBe(false);
    expect(tieneTiempoCompuesto('Voy a cantar.')).toBe(false);
    expect(tieneTiempoCompuesto('Hay una seta.')).toBe(false);
  });
});
