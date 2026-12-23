import { describe, expect, it } from 'vitest';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import { crearRng } from '../src/mecanicas/azar';
import { construir, restaVertical } from '../src/mecanicas/resta-vertical/generador';

const rayo = grimorio0.habilidades.find((h) => h.id === 'mates.resta-3-cifras')!;

function contarLlevadas(a: number, b: number): number {
  let n = 0;
  let entra = 0;
  while (a > 0 || b > 0) {
    entra = a % 10 < (b % 10) + entra ? 1 : 0;
    n += entra;
    a = Math.floor(a / 10);
    b = Math.floor(b / 10);
  }
  return n;
}

const decenas = (n: number) => Math.floor(n / 10) % 10;

describe('resta-vertical: generador', () => {
  for (const grado of rayo.grados) {
    it(`Grado ${grado.numero} produce siempre el tipo de cuenta declarado`, () => {
      const r = restaVertical.leerParametros(grado.parametros);
      if (!r.ok) throw new Error(r.errores.join());
      for (let semilla = 0; semilla < 500; semilla++) {
        const { minuendo: a, sustraendo: b, columnas } = restaVertical.generar(r.parametros, crearRng(semilla));
        expect(a).toBeGreaterThanOrEqual(100);
        expect(a).toBeLessThanOrEqual(999);
        expect(b).toBeGreaterThanOrEqual(100);
        expect(a).toBeGreaterThan(b);
        expect(contarLlevadas(a, b)).toBe(r.parametros.llevadas);
        expect(columnas.length).toBe(3);
        expect(Number(columnas.toReversed().join(''))).toBe(a - b);
        if (r.parametros.ceroIntermedio) expect(decenas(a)).toBe(0);
      }
    });
  }

  it('es determinista con la misma semilla', () => {
    const p = { cifras: 3, llevadas: 2, ceroIntermedio: true };
    expect(restaVertical.generar(p, crearRng(7))).toEqual(restaVertical.generar(p, crearRng(7)));
  });

  it('rechaza parámetros inválidos', () => {
    expect(restaVertical.leerParametros({ cifras: 2, llevadas: 0 }).ok).toBe(false);
    expect(restaVertical.leerParametros({ cifras: 3, llevadas: 3 }).ok).toBe(false);
    expect(restaVertical.leerParametros({ cifras: 3, llevadas: 1, ceroIntermedio: 'si' }).ok).toBe(false);
  });
});

describe('resta-vertical: evaluación', () => {
  const reto = construir(523, 278); // 245, llevadas en decenas y centenas

  it('calcula columnas y llevadas', () => {
    expect(reto.columnas).toEqual([5, 4, 2]);
    expect(reto.llevadas).toEqual([0, 1, 1]);
  });

  it('acepta la respuesta correcta', () => {
    expect(restaVertical.evaluar(reto, { columnas: [5, 4, 2] })).toEqual({ correcta: true });
  });

  it('acepta ceros a la izquierda como null o 0', () => {
    const r = construir(512, 498); // 14
    expect(restaVertical.evaluar(r, { columnas: [4, 1, null] }).correcta).toBe(true);
    expect(restaVertical.evaluar(r, { columnas: [4, 1, 0] }).correcta).toBe(true);
    expect(restaVertical.evaluar(r, { columnas: [4, 1] }).correcta).toBe(true);
  });

  it('anota el método del tachado', () => {
    expect(reto.anotaciones).toEqual([null, 1, 4]);
    expect(reto.reciben).toEqual([true, true, false]);
  });

  it('un 0 que presta se convierte en 9', () => {
    const r = construir(304, 128); // 176
    expect(r.columnas).toEqual([6, 7, 1]);
    expect(r.anotaciones).toEqual([null, 9, 2]);
    expect(r.reciben).toEqual([true, false, false]);
    const e = restaVertical.evaluar(r, { columnas: [4, 7, 1] });
    expect(e.pista).toContain('no puede prestar');
    expect(e.pista).toContain('tacha el 3 de las centenas y escribe 2');
    expect(restaVertical.evaluar(r, { columnas: [6, 8, 1] }).pista).toContain('el 0 se convirtió en 10');
  });

  it('recuerda la cifra tachada', () => {
    const e = restaVertical.evaluar(reto, { columnas: [5, 4, 3] });
    expect(e.pista).toBe('Recuerda: en las centenas tachaste el 5, ahora vale 4.');
  });

  it('explica qué tachar cuando arriba hay menos', () => {
    const e = restaVertical.evaluar(reto, { columnas: [3, 4, 2] });
    expect(e.pista).toBe('Arriba hay 3, que es menos que 8: tacha el 2 de las decenas y escribe 1. Así tienes 13 − 8.');
  });

  it('combina tachado y préstamo en la misma columna', () => {
    const e = restaVertical.evaluar(reto, { columnas: [5, 5, 2] });
    expect(e.pista).toBe(
      'Recuerda: en las decenas tachaste el 2, ahora vale 1. Arriba hay 1, que es menos que 7: tacha el 5 de las centenas y escribe 4. Así tienes 11 − 7.',
    );
  });

  it('señala una columna sin llevadas', () => {
    const e = restaVertical.evaluar(construir(987, 123), { columnas: [3, 6, 8] });
    expect(e.pista).toContain('unidades');
  });
});
