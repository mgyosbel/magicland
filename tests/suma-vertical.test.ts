import { describe, expect, it } from 'vitest';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import { crearRng } from '../src/mecanicas/azar';
import { MECANICAS_DISPONIBLES } from '../src/mecanicas/registro';
import { construir, sumaVertical } from '../src/mecanicas/suma-vertical/generador';
import { validarGrimorio } from '../src/contenido';

const escudo = grimorio0.habilidades.find((h) => h.id === 'mates.suma-3-cifras')!;

function contarLlevadas(a: number, b: number): number {
  let n = 0;
  let entra = 0;
  while (a > 0 || b > 0) {
    entra = (a % 10) + (b % 10) + entra >= 10 ? 1 : 0;
    n += entra;
    a = Math.floor(a / 10);
    b = Math.floor(b / 10);
  }
  return n;
}

const decenas = (n: number) => Math.floor(n / 10) % 10;

describe('suma-vertical: generador', () => {
  for (const grado of escudo.grados) {
    it(`Grado ${grado.numero} produce siempre el tipo de cuenta declarado`, () => {
      const r = sumaVertical.leerParametros(grado.parametros);
      if (!r.ok) throw new Error(r.errores.join());
      for (let semilla = 0; semilla < 500; semilla++) {
        const reto = sumaVertical.generar(r.parametros, crearRng(semilla));
        const [a, b] = reto.sumandos;
        expect(a).toBeGreaterThanOrEqual(100);
        expect(a).toBeLessThanOrEqual(999);
        expect(b).toBeGreaterThanOrEqual(100);
        expect(b).toBeLessThanOrEqual(999);
        expect(contarLlevadas(a, b)).toBe(r.parametros.llevadas);
        expect(reto.columnas.length).toBeLessThanOrEqual(4);
        expect(Number(reto.columnas.toReversed().join(''))).toBe(a + b);
        if (r.parametros.ceroIntermedio) expect(decenas(a) === 0 || decenas(b) === 0).toBe(true);
      }
    });
  }

  it('es determinista con la misma semilla', () => {
    const p = { cifras: 3, llevadas: 2, ceroIntermedio: true };
    expect(sumaVertical.generar(p, crearRng(7))).toEqual(sumaVertical.generar(p, crearRng(7)));
  });

  it('rechaza parámetros inválidos', () => {
    expect(sumaVertical.leerParametros({ cifras: 2, llevadas: 0 }).ok).toBe(false);
    expect(sumaVertical.leerParametros({ cifras: 3, llevadas: 5 }).ok).toBe(false);
    expect(sumaVertical.leerParametros({ cifras: 3, llevadas: 1, ceroIntermedio: 'si' }).ok).toBe(false);
  });
});

describe('suma-vertical: evaluación', () => {
  const reto = construir(258, 367); // 625, llevadas en decenas y centenas

  it('acepta la respuesta correcta', () => {
    expect(sumaVertical.evaluar(reto, { columnas: [5, 2, 6] })).toEqual({ correcta: true });
  });

  it('señala la columna con la llevada olvidada', () => {
    const e = sumaVertical.evaluar(reto, { columnas: [5, 1, 6] });
    expect(e.correcta).toBe(false);
    expect(e.pista).toContain('decenas');
    expect(e.pista).toContain('llevabas');
  });

  it('señala una columna sin llevada', () => {
    const e = sumaVertical.evaluar(reto, { columnas: [4, 2, 6] });
    expect(e.pista).toContain('unidades');
  });

  it('recuerda la cifra de las unidades de mil', () => {
    const e = sumaVertical.evaluar(construir(758, 367), { columnas: [5, 2, 1] });
    expect(e.correcta).toBe(false);
    expect(e.pista).toContain('unidades de mil');
  });
});

describe('registro', () => {
  it('solo incluye Mecánicas implementadas', () => {
    expect(MECANICAS_DISPONIBLES).toContain('suma-vertical');
    expect(new Set(MECANICAS_DISPONIBLES).size).toBe(MECANICAS_DISPONIBLES.length);
    expect(validarGrimorio(grimorio0, { mecanicas: MECANICAS_DISPONIBLES }).ok).toBe(true);
    const r = validarGrimorio(grimorio0, { mecanicas: ['suma-vertical'] });
    expect(r.ok).toBe(false); // las Mecánicas no registradas se notifican
  });
});
