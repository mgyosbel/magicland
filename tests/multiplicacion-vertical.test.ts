import { describe, expect, it } from 'vitest';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import { validarGrimorio } from '../src/contenido';
import { crearRng } from '../src/mecanicas/azar';
import { MECANICAS_DISPONIBLES } from '../src/mecanicas/registro';
import { multiplicacionVertical, type ParametrosMultiplicacion } from '../src/mecanicas/multiplicacion-vertical/generador';

const leer = (p: Record<string, unknown>): ParametrosMultiplicacion => {
  const r = multiplicacionVertical.leerParametros(p);
  if (!r.ok) throw new Error(r.errores.join('; '));
  return r.parametros;
};

const retos = (p: Record<string, unknown>, n = 300) => {
  const params = leer(p);
  return Array.from({ length: n }, (_, s) => multiplicacionVertical.generar(params, crearRng(s)));
};

const habilidad = grimorio0.habilidades.find((h) => h.id === 'mates.multiplicacion-2x1')!;

describe('multiplicacion-vertical: parámetros', () => {
  it('acepta rango de multiplicador, llevada y cifras del resultado', () => {
    expect(leer({ multiplicadorMin: 2, multiplicadorMax: 5, llevada: true, cifrasResultado: 3 })).toEqual({
      multiplicadorMin: 2, multiplicadorMax: 5, llevada: true, cifrasResultado: 3,
    });
  });

  it.each([
    [{ multiplicadorMin: 1, multiplicadorMax: 5, llevada: true, cifrasResultado: 3 }, /multiplicador/],
    [{ multiplicadorMin: 6, multiplicadorMax: 5, llevada: true, cifrasResultado: 3 }, /multiplicadorMin/],
    [{ multiplicadorMin: 2, multiplicadorMax: 10, llevada: true, cifrasResultado: 3 }, /multiplicador/],
    [{ multiplicadorMin: 2, multiplicadorMax: 9, llevada: 'sí', cifrasResultado: 3 }, /llevada/],
    [{ multiplicadorMin: 2, multiplicadorMax: 9, llevada: true, cifrasResultado: 4 }, /cifrasResultado/],
    [{ multiplicadorMin: 2, multiplicadorMax: 9, llevada: false, cifrasResultado: 3 }, /sin llevada/],
  ])('rechaza %j', (p, error) => {
    const r = multiplicacionVertical.leerParametros(p);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.join(' ')).toMatch(error);
  });
});

describe('multiplicacion-vertical: Grados del Grimorio 0', () => {
  const [g1, g2, g3, g4] = habilidad.grados.map((g) => g.parametros);

  it('G1: 2 cifras × 1 cifra sin llevada', () => {
    for (const r of retos(g1!)) {
      expect(r.multiplicando).toBeGreaterThanOrEqual(10);
      expect(r.multiplicando).toBeLessThanOrEqual(99);
      expect((r.multiplicando % 10) * r.multiplicador).toBeLessThan(10);
      expect(r.llevada).toBe(0);
      expect(r.producto).toBeLessThan(100);
    }
  });

  it('G2: con llevada y resultado de 2 cifras', () => {
    for (const r of retos(g2!)) {
      expect(r.llevada).toBeGreaterThan(0);
      expect(r.producto).toBeLessThan(100);
    }
  });

  it('G3: con llevada, resultado de 3 cifras, multiplicador ×2–×5', () => {
    for (const r of retos(g3!)) {
      expect(r.llevada).toBeGreaterThan(0);
      expect(r.producto).toBeGreaterThanOrEqual(100);
      expect(r.multiplicador).toBeGreaterThanOrEqual(2);
      expect(r.multiplicador).toBeLessThanOrEqual(5);
    }
  });

  it('G4: con llevada, resultado de 3 cifras, multiplicador ×6–×9', () => {
    const vistos = new Set<number>();
    for (const r of retos(g4!)) {
      expect(r.llevada).toBeGreaterThan(0);
      expect(r.producto).toBeGreaterThanOrEqual(100);
      vistos.add(r.multiplicador);
    }
    expect(vistos).toEqual(new Set([6, 7, 8, 9]));
  });

  it('el Reto es coherente: producto, cifras por columna y llevada de las unidades', () => {
    for (const r of retos(g4!, 50)) {
      expect(r.producto).toBe(r.multiplicando * r.multiplicador);
      expect(r.columnas).toEqual([r.producto % 10, Math.floor(r.producto / 10) % 10, Math.floor(r.producto / 100)]);
      expect(r.llevada).toBe(Math.floor(((r.multiplicando % 10) * r.multiplicador) / 10));
    }
  });

  it('es determinista con la misma semilla', () => {
    const p = leer(g3!);
    expect(multiplicacionVertical.generar(p, crearRng(5))).toEqual(multiplicacionVertical.generar(p, crearRng(5)));
  });
});

describe('multiplicacion-vertical: evaluar', () => {
  // 68 × 3 = 204: unidades 8×3=24 (escribe 4, lleva 2); decenas 6×3+2=20.
  const reto = { multiplicando: 68, multiplicador: 3, producto: 204, columnas: [4, 0, 2], llevada: 2 };

  it('acierta con el producto por columnas', () => {
    expect(multiplicacionVertical.evaluar(reto, { columnas: [4, 0, 2] })).toEqual({ correcta: true });
  });

  it('error en las unidades: pide multiplicarlas, sin dar el resultado', () => {
    const e = multiplicacionVertical.evaluar(reto, { columnas: [3, 0, 2] });
    expect(e.correcta).toBe(false);
    expect(e.pista).toMatch(/unidades/);
    expect(e.pista).toMatch(/8 × 3/);
    expect(e.pista).not.toMatch(/24/);
  });

  it('error en las decenas con llevada: recuerda sumar la llevada', () => {
    const e = multiplicacionVertical.evaluar(reto, { columnas: [4, 8, 1] });
    expect(e.pista).toMatch(/decenas/);
    expect(e.pista).toMatch(/llevada/);
  });

  it('error en las centenas: lo que sobra de las decenas va a las centenas', () => {
    const e = multiplicacionVertical.evaluar(reto, { columnas: [4, 0, null] });
    expect(e.pista).toMatch(/centenas/);
  });

  it('sin llevada, el error en las decenas no habla de llevadas', () => {
    const sin = { multiplicando: 23, multiplicador: 3, producto: 69, columnas: [9, 6, 0], llevada: 0 };
    const e = multiplicacionVertical.evaluar(sin, { columnas: [9, 5, null] });
    expect(e.pista).toMatch(/decenas/);
    expect(e.pista).not.toMatch(/llevada/);
    expect(multiplicacionVertical.evaluar(sin, { columnas: [9, 6, null] })).toEqual({ correcta: true });
  });

  it('una cifra de más a la izquierda no es correcta', () => {
    const sin = { multiplicando: 23, multiplicador: 3, producto: 69, columnas: [9, 6, 0], llevada: 0 };
    expect(multiplicacionVertical.evaluar(sin, { columnas: [9, 6, 1] }).correcta).toBe(false);
  });
});

describe('Multiplicación Mágica en el Grimorio 0', () => {
  it('está registrada y el Grimorio 0 sigue siendo válido', () => {
    expect(MECANICAS_DISPONIBLES).toContain('multiplicacion-vertical');
    expect(validarGrimorio(grimorio0, { mecanicas: MECANICAS_DISPONIBLES }).ok).toBe(true);
  });

  it('necesita Tablas Mágicas y tiene 4 Grados', () => {
    expect(habilidad.nombre).toBe('Multiplicación Mágica');
    expect(habilidad.prerrequisitos).toEqual(['mates.tablas']);
    expect(habilidad.grados).toHaveLength(4);
  });

  it('tiene su parada volcán, la más cercana al Jefe', () => {
    const isla = grimorio0.islas[0]!;
    const distancia = (p: { x: number; y: number }) => Math.hypot(p.x - isla.jefe.posicion.x, p.y - isla.jefe.posicion.y);
    const volcan = isla.misiones.find((m) => m.habilidad === 'mates.multiplicacion-2x1')!;
    expect(volcan.parada).toBe('volcan');
    for (const m of isla.misiones) if (m !== volcan) expect(distancia(volcan.posicion!)).toBeLessThan(distancia(m.posicion!));
  });
});
