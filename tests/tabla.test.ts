import { describe, expect, it } from 'vitest';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import { validarGrimorio } from '../src/contenido';
import { fragmentosDe, numeroATexto, textoDeFragmento } from '../src/audio/numeros';
import { crearRng } from '../src/mecanicas/azar';
import { MECANICAS_DISPONIBLES } from '../src/mecanicas/registro';
import { tabla, type ParametrosTabla } from '../src/mecanicas/tabla/generador';

const leer = (p: Record<string, unknown>): ParametrosTabla => {
  const r = tabla.leerParametros(p);
  if (!r.ok) throw new Error(r.errores.join('; '));
  return r.parametros;
};

const muchos = (p: Record<string, unknown>, n = 400) => {
  const params = leer(p);
  const rng = crearRng(42);
  return Array.from({ length: n }, () => tabla.generar(params, rng));
};

describe('tabla: parámetros', () => {
  it('acepta tablas del 2 al 12 y el factor desconocido opcional', () => {
    expect(leer({ tablas: [2, 3, 4, 5] })).toEqual({ tablas: [2, 3, 4, 5], factorDesconocido: false });
    expect(leer({ tablas: [7], factorDesconocido: true }).factorDesconocido).toBe(true);
  });

  it.each([
    [{}, /tablas/],
    [{ tablas: [] }, /tablas/],
    [{ tablas: [1] }, /tablas/],
    [{ tablas: [13] }, /tablas/],
    [{ tablas: [2.5] }, /tablas/],
    [{ tablas: [2], factorDesconocido: 'sí' }, /factorDesconocido/],
  ])('rechaza %j', (p, error) => {
    const r = tabla.leerParametros(p);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.join(' ')).toMatch(error);
  });
});

describe('tabla: generar', () => {
  it('usa solo las tablas del Grado y un factor del 1 al 10', () => {
    for (const r of muchos({ tablas: [6, 7, 8, 9, 10, 11, 12] })) {
      expect([6, 7, 8, 9, 10, 11, 12]).toContain(r.tabla);
      expect(r.factor).toBeGreaterThanOrEqual(1);
      expect(r.factor).toBeLessThanOrEqual(10);
      expect(r.producto).toBe(r.tabla * r.factor);
      expect(r.incognita).toBe('producto');
    }
  });

  it('acaba usando todas las tablas y todos los factores', () => {
    const retos = muchos({ tablas: [2, 3, 4, 5] });
    expect(new Set(retos.map((r) => r.tabla))).toEqual(new Set([2, 3, 4, 5]));
    expect(new Set(retos.map((r) => r.factor)).size).toBe(10);
  });

  it('con factor desconocido pregunta el factor', () => {
    for (const r of muchos({ tablas: [3], factorDesconocido: true }, 50)) expect(r.incognita).toBe('factor');
  });

  it('es determinista con la misma semilla', () => {
    const p = leer({ tablas: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] });
    expect(tabla.generar(p, crearRng(9))).toEqual(tabla.generar(p, crearRng(9)));
  });
});

describe('tabla: Eco del Mago', () => {
  it('lee el producto desconocido: "tres por siete, ¿cuántas son?"', () => {
    for (const r of muchos({ tablas: [3, 12] })) {
      expect(r.fragmentos).toEqual([...fragmentosDe(r.tabla), 'p-por', ...fragmentosDe(r.factor), 'p-cuantas-son']);
      expect(r.texto).toBe(`${numeroATexto(r.tabla)} por ${numeroATexto(r.factor)}, ¿cuántas son?`);
    }
  });

  it('lee el factor desconocido: "tres por ¿cuántas son? veintiuno"', () => {
    for (const r of muchos({ tablas: [3, 12], factorDesconocido: true })) {
      expect(r.fragmentos).toEqual([...fragmentosDe(r.tabla), 'p-por', 'p-cuantas-son', ...fragmentosDe(r.producto)]);
      expect(r.texto).toBe(`${numeroATexto(r.tabla)} por ¿cuántas son? ${numeroATexto(r.producto)}`);
    }
  });

  it('solo usa fragmentos pregrabados conocidos', () => {
    for (const r of muchos({ tablas: [2, 7, 12], factorDesconocido: true })) {
      r.fragmentos.forEach((id) => expect(textoDeFragmento(id)).toBeDefined());
    }
  });
});

describe('tabla: evaluar', () => {
  const reto = { tabla: 7, factor: 3, producto: 21, incognita: 'producto', texto: '', fragmentos: [] as string[] } as const;
  const hueco = { tabla: 7, factor: 3, producto: 21, incognita: 'factor', texto: '', fragmentos: [] as string[] } as const;

  it('acierta con el número que falta', () => {
    expect(tabla.evaluar(reto, { numero: 21 })).toEqual({ correcta: true });
    expect(tabla.evaluar(hueco, { numero: 3 })).toEqual({ correcta: true });
  });

  it('sin respuesta invita a escribir un número', () => {
    const e = tabla.evaluar(reto, { numero: null });
    expect(e.correcta).toBe(false);
    expect(e.pista).toMatch(/escribe/i);
  });

  it('al fallar el producto ayuda con la tabla, sin dar la solución', () => {
    const e = tabla.evaluar(reto, { numero: 24 });
    expect(e.correcta).toBe(false);
    expect(e.pista).toMatch(/7/);
    expect(e.pista).not.toMatch(/21/);
  });

  it('al fallar el factor pregunta cuántas veces cabe', () => {
    const e = tabla.evaluar(hueco, { numero: 4 });
    expect(e.correcta).toBe(false);
    expect(e.pista).toMatch(/veces/);
    expect(e.pista).not.toMatch(/\b3\b/);
  });
});

describe('Tablas Mágicas en el Grimorio 0', () => {
  const habilidad = grimorio0.habilidades.find((h) => h.id === 'mates.tablas')!;

  it('está registrada y el Grimorio 0 sigue siendo válido', () => {
    expect(MECANICAS_DISPONIBLES).toContain('tabla');
    expect(validarGrimorio(grimorio0, { mecanicas: MECANICAS_DISPONIBLES }).ok).toBe(true);
  });

  it('tiene 4 Grados: ×2–×5, ×6–×12, todas, factor desconocido', () => {
    expect(habilidad.nombre).toBe('Tablas Mágicas');
    expect(habilidad.materia).toBe('mates');
    expect(habilidad.prerrequisitos).toEqual([]);
    const params = habilidad.grados.map((g) => leer(g.parametros));
    expect(habilidad.grados.every((g) => g.mecanica === 'tabla')).toBe(true);
    expect(params.map((p) => p.tablas)).toEqual([
      [2, 3, 4, 5],
      [6, 7, 8, 9, 10, 11, 12],
      [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    ]);
    expect(params.map((p) => p.factorDesconocido)).toEqual([false, false, false, true]);
  });

  it('tiene su parada nido en la Isla de los Dinosaurios', () => {
    const mision = grimorio0.islas[0]!.misiones.find((m) => m.habilidad === 'mates.tablas');
    expect(mision?.parada).toBe('nido');
  });
});
