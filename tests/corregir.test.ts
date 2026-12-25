import { describe, expect, it } from 'vitest';
import { crearRng } from '../src/mecanicas/azar';
import { construir, corregir, type ParametrosCorregir } from '../src/mecanicas/corregir/generador';
import { GRADOS_MUESTRA } from '../src/mecanicas/corregir/muestra';
import { MECANICAS_DISPONIBLES } from '../src/mecanicas/registro';

function leer(p: Record<string, unknown>): ParametrosCorregir {
  const r = corregir.leerParametros(p);
  if (!r.ok) throw new Error(r.errores.join('; '));
  return r.parametros;
}

describe('corregir', () => {
  it('está registrada', () => expect(MECANICAS_DISPONIBLES).toContain('corregir'));

  it('acepta los Grados de muestra', () => {
    for (const g of GRADOS_MUESTRA) expect(corregir.leerParametros(g.parametros).ok).toBe(true);
  });

  it.each([
    ['sin carteles', { carteles: [] }, /carteles/],
    ['oración vacía', { carteles: [{ oracion: ' ', corregir: ['Perro'] }] }, /oracion/],
    ['sin palabras a corregir', { carteles: [{ oracion: 'El Perro come.', corregir: [] }] }, /corregir/],
    ['palabra inexistente en la oración', { carteles: [{ oracion: 'El Perro come.', corregir: ['Gato'] }] }, /no está en la oración/],
    ['palabra ya en minúscula', { carteles: [{ oracion: 'El Perro come.', corregir: ['come'] }] }, /mayúscula/],
    ['la primera palabra de la oración', { carteles: [{ oracion: 'El Perro come.', corregir: ['El'] }] }, /primera/],
    ['palabra repetida en corregir', { carteles: [{ oracion: 'El Perro come.', corregir: ['Perro', 'Perro'] }] }, /repetir/],
    ['palabra que aparece dos veces', { carteles: [{ oracion: 'El Perro y el Perro.', corregir: ['Perro'] }] }, /más de una vez/],
  ])('rechaza %s', (_, p, error) => {
    const r = corregir.leerParametros(p);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.join(' ')).toMatch(error);
  });

  it('separa la oración en palabras y marca las que hay que corregir con su forma correcta', () => {
    const reto = construir({ oracion: 'Ana ve un Búho en el Árbol.', corregir: ['Búho', 'Árbol'] });
    expect(reto.palabras).toEqual(['Ana', 've', 'un', 'Búho', 'en', 'el', 'Árbol.']);
    expect(reto.corregir).toEqual([3, 6]);
    expect(reto.correccion).toEqual(['Ana', 've', 'un', 'búho', 'en', 'el', 'árbol.']);
  });

  it('no repite carteles dentro de la Misión hasta agotar la lista', () => {
    const p = leer(GRADOS_MUESTRA[1]!.parametros);
    const rng = crearRng(4);
    const n = p.carteles.length;
    const oraciones = Array.from({ length: n }, () => corregir.generar(p, rng).palabras.join(' '));
    expect(new Set(oraciones).size).toBe(n);
  });

  it('es determinista con la misma semilla', () => {
    const p = leer(GRADOS_MUESTRA[0]!.parametros);
    expect(corregir.generar(p, crearRng(9))).toEqual(corregir.generar(p, crearRng(9)));
  });

  describe('evaluar', () => {
    const reto = construir({ oracion: 'Mi Gato come Pescado.', corregir: ['Gato', 'Pescado'] });

    it('corregir una palabra mal es un paso, no un fallo', () => {
      expect(corregir.evaluar(reto, { tocada: 1, corregidas: [], fallos: 0 })).toEqual({ correcta: false, parcial: true });
    });

    it('se acierta al corregir la última', () => {
      expect(corregir.evaluar(reto, { tocada: 3, corregidas: [1], fallos: 0 })).toEqual({ correcta: true });
    });

    it('tocar una palabra bien es un fallo: primero recuerda la regla y luego señala la palabra que brilla', () => {
      const primero = corregir.evaluar(reto, { tocada: 2, corregidas: [], fallos: 0 });
      expect(primero.correcta).toBe(false);
      expect(primero.parcial).toBeUndefined();
      expect(primero.pista).toMatch(/minúscula/);
      expect(corregir.evaluar(reto, { tocada: 0, corregidas: [1], fallos: 1 }).pista).toMatch(/brilla/);
    });

    it('sin tocar nada no hay acierto', () => {
      expect(corregir.evaluar(reto, { tocada: null, corregidas: [], fallos: 0 }).correcta).toBe(false);
    });
  });
});
