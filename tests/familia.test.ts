import 'fake-indexeddb/auto';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import { describe, expect, it } from 'vitest';
import type { Grimorio } from '../src/contenido';
import { prepararImportacion } from '../src/familia/grimorios';
import { preguntaPuerta, respuestaCorrecta } from '../src/familia/puerta';
import { resumirProgreso } from '../src/familia/resumen';
import { crearRng } from '../src/mecanicas/azar';
import { MECANICAS_DISPONIBLES } from '../src/mecanicas/registro';
import { AlmacenGrimoriosEnMemoria, AlmacenGrimoriosIndexedDB, type AlmacenGrimorios } from '../src/persistencia';

const g0 = grimorio0 as Grimorio;

// Copia del Grimorio 0 donde el Rayo de Resta exige el Escudo de Suma, para probar las Habilidades Selladas.
const encadenado = {
  ...g0,
  habilidades: g0.habilidades.map((h) => (h.id === 'mates.resta-3-cifras' ? { ...h, prerrequisitos: ['mates.suma-3-cifras'] } : h)),
} as Grimorio;
const fallos = (mision: string, n: number) => Array.from({ length: n }, () => ({ grado: 1, correcta: false, misionId: mision }));

function nuevoGrimorio(id = 'mates-extra', prerrequisitos = ['mates.resta-3-cifras']): Grimorio {
  const base = g0.habilidades[0]!;
  return { id, nombre: 'Extra', version: 1, habilidades: [{ ...base, id: `${id}.h`, nombre: 'Hechizo Extra', prerrequisitos }], islas: [], accesorios: [] };
}

describe('Modo Familia: resumen de progreso', () => {
  it('muestra estado, Grado y precisión de cada Habilidad', () => {
    const r = resumirProgreso([encadenado], {
      'mates.suma-3-cifras': { dominada: false, grado: 2, historial: [{ grado: 2, correcta: true, misionId: 'a' }, { grado: 2, correcta: false, misionId: 'b' }] },
    });
    const suma = r.find((h) => h.id === 'mates.suma-3-cifras')!;
    expect(suma).toMatchObject({ estado: 'En Aprendizaje', grado: 2, aciertos: 1, intentos: 2, reforzar: false });
    expect(suma.totalGrados).toBe(g0.habilidades.find((h) => h.id === suma.id)!.grados.length);
    expect(suma.descripcionGrado).toBe(g0.habilidades.find((h) => h.id === suma.id)!.grados[1]!.descripcion);
    const resta = r.find((h) => h.id === 'mates.resta-3-cifras')!;
    expect(resta.estado).toBe('Sellada');
    expect(resta.faltan).toContain('Escudo de Suma');
  });

  it('sugiere Temas a Reforzar solo con baja precisión sostenida', () => {
    const r = resumirProgreso([g0], {
      'mates.suma-3-cifras': { dominada: false, grado: 1, historial: [...fallos('a', 3), ...fallos('b', 3)] },
    });
    expect(r.filter((h) => h.reforzar).map((h) => h.id)).toEqual(['mates.suma-3-cifras']);
  });

  it('una Habilidad Dominada aparece como tal', () => {
    const r = resumirProgreso([g0], { 'mates.suma-3-cifras': { dominada: true } });
    expect(r.find((h) => h.id === 'mates.suma-3-cifras')!.estado).toBe('Dominada');
  });
});

describe('Modo Familia: puerta para adultos', () => {
  it('genera multiplicaciones de dos números entre 6 y 9', () => {
    const rng = crearRng(7);
    for (let i = 0; i < 50; i++) {
      const p = preguntaPuerta(rng);
      const [a, b] = p.texto.split(' × ').map(Number);
      expect(a).toBeGreaterThanOrEqual(6);
      expect(b).toBeLessThanOrEqual(9);
      expect(p.respuesta).toBe(a! * b!);
    }
  });

  it('comprueba la respuesta', () => {
    const p = { texto: '7 × 8', respuesta: 56 };
    expect(respuestaCorrecta(p, ' 56 ')).toBe(true);
    expect(respuestaCorrecta(p, '54')).toBe(false);
    expect(respuestaCorrecta(p, '')).toBe(false);
  });
});

describe('Modo Familia: importar Grimorio', () => {
  const importar = (g: unknown, cargados: Grimorio[] = [g0]) =>
    prepararImportacion(typeof g === 'string' ? g : JSON.stringify(g), cargados, MECANICAS_DISPONIBLES, g0.id);

  it('acepta un Grimorio válido', () => {
    const r = importar(nuevoGrimorio());
    expect(r).toMatchObject({ ok: true, avisos: [] });
  });

  it('rechaza JSON roto, Grimorios inválidos y el Juego Base', () => {
    expect(importar('{roto')).toMatchObject({ ok: false });
    expect(importar({ id: 'x' })).toMatchObject({ ok: false });
    expect(importar(g0)).toMatchObject({ ok: false });
  });

  it('rechaza Habilidades duplicadas entre Grimorios', () => {
    const dup = { ...nuevoGrimorio(), habilidades: [{ ...g0.habilidades[0]! }] };
    const r = importar(dup);
    expect(r.ok).toBe(false);
  });

  it('avisa de Prerrequisitos ausentes: la Habilidad quedará Sellada', () => {
    const r = importar(nuevoGrimorio('mates-extra', ['otro.grimorio']));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.avisos.join()).toMatch(/quedará Sellada/);
  });

  it('avisa al reemplazar un Grimorio ya cargado', () => {
    const r = importar(nuevoGrimorio(), [g0, nuevoGrimorio()]);
    expect(r.ok && r.avisos[0]).toMatch(/reemplazará/);
  });
});

describe.each<[string, () => AlmacenGrimorios]>([
  ['en memoria', () => new AlmacenGrimoriosEnMemoria()],
  ['IndexedDB', () => new AlmacenGrimoriosIndexedDB(`prueba-${Math.random()}`)],
])('AlmacenGrimorios %s', (_, crear) => {
  it('guarda, reemplaza por id y lista', async () => {
    const a = crear();
    expect(await a.listar()).toEqual([]);
    await a.guardar('x', nuevoGrimorio('x'));
    await a.guardar('y', nuevoGrimorio('y'));
    await a.guardar('x', { ...nuevoGrimorio('x'), version: 2 });
    const todos = (await a.listar()) as Grimorio[];
    expect(todos.map((g) => `${g.id}@${g.version}`).sort()).toEqual(['x@2', 'y@1']);
  });
});

describe('Modo Familia: Perfil activo al cerrar', () => {
  const abrirPartida = async () => {
    const { Partida, cargarGrimorioBase } = await import('../src/partida');
    const { AlmacenEnMemoria } = await import('../src/persistencia');
    let n = 0;
    return Partida.abrir({
      base: cargarGrimorioBase(),
      almacen: new AlmacenEnMemoria(),
      almacenGrimorios: new AlmacenGrimoriosEnMemoria(),
      nuevoId: () => `p${++n}`,
      ahora: () => `2026-12-26T00:00:0${n}Z`,
    });
  };

  it('vuelve al Perfil que se jugaba aunque el panel haya elegido otro', async () => {
    const { recordarPerfilActivo } = await import('../src/familia/perfiles');
    const partida = await abrirPartida();
    await partida.crearPerfil();
    await partida.elegirPerfil('p1');
    const restaurar = recordarPerfilActivo(partida);
    await partida.elegirPerfil('p2');
    expect(await restaurar()).toBe(false);
    expect(partida.perfil.id).toBe('p1');
  });

  it('si el Perfil que se jugaba se borró, se queda en el que eligió la Partida', async () => {
    const { recordarPerfilActivo } = await import('../src/familia/perfiles');
    const partida = await abrirPartida();
    await partida.crearPerfil();
    await partida.elegirPerfil('p1');
    const restaurar = recordarPerfilActivo(partida);
    await partida.borrarPerfil('p1');
    expect(await restaurar()).toBe(true);
    expect(partida.perfil.id).toBe('p2');
  });
});
