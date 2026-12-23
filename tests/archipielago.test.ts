import { describe, expect, it } from 'vitest';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import { validarGrimorio, type Grimorio } from '../src/contenido';
import { HUECOS, islasDelArchipielago, puntoDeVuelo } from '../src/domain/archipielago';

const r = validarGrimorio(grimorio0);
if (!r.ok) throw new Error(r.errores.join('\n'));
const base = r.grimorio as Grimorio;
const otro = (id: string, islas: string[]): Grimorio => ({
  ...base,
  id,
  islas: islas.map((i) => ({ ...base.islas[0]!, id: i, nombre: i })),
});

describe('Archipiélago', () => {
  it('lista las Islas de los Grimorios recibidos, en orden y en los huecos del mapa', () => {
    const mapa = islasDelArchipielago([base, otro('g1', ['a', 'b'])]);
    expect(mapa.map((m) => m.isla.id)).toEqual([...base.islas.map((i) => i.id), 'a', 'b']);
    expect(mapa[0]!.posicion).toEqual(HUECOS[0]);
  });

  it('las Islas que sobran van a posiciones distintas dentro del mapa', () => {
    const mapa = islasDelArchipielago([otro('g', ['a', 'b', 'c', 'd', 'e', 'f'])]);
    const posiciones = mapa.map((m) => `${m.posicion.x},${m.posicion.y}`);
    expect(new Set(posiciones).size).toBe(6);
    for (const m of mapa) {
      expect(m.posicion.x).toBeGreaterThan(0);
      expect(m.posicion.x).toBeLessThan(1);
    }
  });

  it('sin Grimorios no hay Islas', () => {
    expect(islasDelArchipielago([])).toEqual([]);
  });

  it('el vuelo empieza y acaba en los extremos y sube en el centro', () => {
    const o = { x: 0, y: 100 };
    const d = { x: 200, y: 100 };
    expect(puntoDeVuelo(o, d, 0, 50)).toEqual(o);
    expect(puntoDeVuelo(o, d, 1, 50).x).toBeCloseTo(200);
    expect(puntoDeVuelo(o, d, 1, 50).y).toBeCloseTo(100);
    expect(puntoDeVuelo(o, d, 0.5, 50)).toEqual({ x: 100, y: 50 });
    expect(puntoDeVuelo(o, d, 2, 50).x).toBeCloseTo(200);
  });
});
