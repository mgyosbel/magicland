import { describe, expect, it } from 'vitest';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import type { Grimorio, Habilidad } from '../src/contenido';
import {
  calcularEstados,
  crearArbol,
  estadoDe,
  libroDeHechizos,
  marcarDominada,
  type ProgresoHabilidades,
} from '../src/domain/habilidades';

const g0 = grimorio0 as Grimorio;

// Copia del Grimorio 0 donde el Rayo de Resta exige el Escudo de Suma, para probar las Habilidades Selladas.
const encadenado = {
  ...g0,
  habilidades: g0.habilidades.map((h) => (h.id === 'mates.resta-3-cifras' ? { ...h, prerrequisitos: ['mates.suma-3-cifras'] } : h)),
} as Grimorio;

function hab(id: string, prerrequisitos: string[] = []): Habilidad {
  return { id, nombre: id, materia: 'mates', efecto: '', prerrequisitos, grados: [] };
}

function grimorio(id: string, habilidades: Habilidad[]): Grimorio {
  return { id, nombre: id, version: 1, habilidades, islas: [], accesorios: [] };
}

describe('Árbol de Habilidades con el Grimorio 0', () => {
  it('el Escudo de Suma y el Rayo de Resta se entrenan en paralelo', () => {
    const estados = calcularEstados(crearArbol([g0]), {});
    expect(estados.get('mates.resta-3-cifras')).toEqual({ estado: 'en-aprendizaje' });
  });
});

describe('Árbol de Habilidades con prerrequisitos encadenados', () => {
  const arbol = crearArbol([encadenado]);

  it('sin progreso: raíces En Aprendizaje, la resta Sellada', () => {
    const estados = calcularEstados(arbol, {});
    expect(estados.get('mates.suma-3-cifras')).toEqual({ estado: 'en-aprendizaje' });
    expect(estados.get('mates.dictado-numeros')).toEqual({ estado: 'en-aprendizaje' });
    expect(estados.get('mates.resta-3-cifras')).toEqual({
      estado: 'sellada',
      motivo: { pendientes: ['mates.suma-3-cifras'], ausentes: [] },
    });
    expect(arbol.ciclos).toEqual([]);
  });

  it('dominar la suma desbloquea la resta', () => {
    const p = marcarDominada(arbol, {}, 'mates.suma-3-cifras');
    expect(estadoDe(arbol, p, 'mates.suma-3-cifras')).toEqual({ estado: 'dominada' });
    expect(estadoDe(arbol, p, 'mates.resta-3-cifras')).toEqual({ estado: 'en-aprendizaje' });
  });

  it('marcar la resta propaga a la suma', () => {
    const p = marcarDominada(arbol, {}, 'mates.resta-3-cifras');
    expect(libroDeHechizos(arbol, p).sort()).toEqual(['mates.resta-3-cifras', 'mates.suma-3-cifras']);
  });
});

describe('grafo global entre Grimorios', () => {
  const a = grimorio('a', [hab('a.1'), hab('a.2', ['a.1'])]);
  const b = grimorio('b', [hab('b.1', ['a.2', 'c.1'])]);

  it('Prerrequisito ausente deja la Habilidad Sellada con motivo', () => {
    const arbol = crearArbol([a, b]);
    const p = marcarDominada(arbol, {}, 'a.2');
    expect(estadoDe(arbol, p, 'b.1')).toEqual({ estado: 'sellada', motivo: { pendientes: [], ausentes: ['c.1'] } });
  });

  it('se desbloquea al cargar el Grimorio que faltaba y dominarlo', () => {
    const arbol = crearArbol([a, b, grimorio('c', [hab('c.1')])]);
    const p = marcarDominada(arbol, marcarDominada(arbol, {}, 'a.2'), 'c.1');
    expect(estadoDe(arbol, p, 'b.1')).toEqual({ estado: 'en-aprendizaje' });
  });

  it('marcar propaga transitivamente a través de Grimorios e ignora ausentes', () => {
    const arbol = crearArbol([a, b]);
    const p = marcarDominada(arbol, {}, 'b.1');
    expect(Object.keys(p).sort()).toEqual(['a.1', 'a.2', 'b.1']);
  });
});

describe('Dominada es irreversible e inmutable', () => {
  const arbol = crearArbol([g0]);

  it('no muta el progreso de entrada', () => {
    const original: ProgresoHabilidades = {};
    marcarDominada(arbol, original, 'mates.resta-3-cifras');
    expect(original).toEqual({});
  });

  it('sigue Dominada aunque sus Prerrequisitos no lo estén y conserva otros campos', () => {
    const p = { 'mates.resta-3-cifras': { dominada: true } };
    expect(estadoDe(arbol, p, 'mates.resta-3-cifras')).toEqual({ estado: 'dominada' });
    const extra = { 'mates.suma-3-cifras': { dominada: false, grado: 2 } } as ProgresoHabilidades;
    expect(marcarDominada(arbol, extra, 'mates.suma-3-cifras')['mates.suma-3-cifras']).toEqual({ dominada: true, grado: 2 });
  });

  it('rechaza Habilidades desconocidas', () => {
    expect(() => marcarDominada(arbol, {}, 'x')).toThrow();
    expect(() => estadoDe(arbol, {}, 'x')).toThrow();
  });
});

describe('detección de ciclos', () => {
  it('informa los ciclos y marcar no entra en bucle', () => {
    const arbol = crearArbol([grimorio('z', [hab('x', ['y']), hab('y', ['z']), hab('z', ['x']), hab('w', ['w'])])]);
    expect(arbol.ciclos.map((c) => [...c].sort())).toEqual([['x', 'y', 'z'], ['w']]);
    expect(Object.keys(marcarDominada(arbol, {}, 'x')).sort()).toEqual(['x', 'y', 'z']);
  });
});
