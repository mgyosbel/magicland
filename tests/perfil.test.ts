import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { VERSION_PERFIL, crearPerfil, deserializar, serializar, type Perfil } from '../src/domain/perfil';
import { AlmacenEnMemoria, AlmacenIndexedDB, exportar, importar, type AlmacenPerfiles } from '../src/persistencia';

const conProgreso = (): Perfil => ({
  ...crearPerfil('Luna', 'p1'),
  habilidades: { 'mates.suma': { dominada: true }, 'desconocida.x': { dominada: false, grado: 3, extra: [1] } as never },
  tesoro: { xp: 40, azules: 3, rojas: 1, verdes: 0, doradas: 2, accesorios: ['capa'] },
  grimoriosActivos: ['mates-2'],
});

describe('Perfil', () => {
  it('crea un Perfil vacío en la versión actual', () => {
    const p = crearPerfil('Luna', 'p1');
    expect(p.version).toBe(VERSION_PERFIL);
    expect(p.aprendiz.nombre).toBe('Luna');
    expect(p.tesoro.xp).toBe(0);
  });

  it('ida y vuelta conserva todo, incluidas Habilidades desconocidas y campos extra', () => {
    const p = conProgreso();
    const r = deserializar(serializar(p));
    expect(r).toEqual({ ok: true, perfil: p });
  });

  it('rechaza JSON inválido, versiones futuras y campos mal formados', () => {
    expect(deserializar('{')).toMatchObject({ ok: false });
    const futuro = deserializar(JSON.stringify({ ...conProgreso(), version: 99 }));
    expect(futuro.ok).toBe(false);
    const malo = deserializar(JSON.stringify({ ...conProgreso(), tesoro: { xp: -1, azules: 0, rojas: 0, accesorios: [] } }));
    expect(malo.ok ? [] : malo.errores).toContain('tesoro.xp: debe ser un número ≥ 0');
  });
});

describe.each<[string, () => AlmacenPerfiles]>([
  ['memoria', () => new AlmacenEnMemoria()],
  ['IndexedDB', () => new AlmacenIndexedDB(`test-${Math.random()}`)],
])('Almacén en %s', (_, crear) => {
  it('guarda, lista, carga y borra varios Perfiles', async () => {
    const a = crear();
    await a.guardar(conProgreso());
    await a.guardar(crearPerfil('Sol', 'p2'));
    expect((await a.listar()).map((p) => p.id).sort()).toEqual(['p1', 'p2']);
    expect(await a.cargar('p1')).toEqual(conProgreso());
    await a.marcarUltimoUsado('p2');
    expect(await a.ultimoUsado()).toBe('p2');
    await a.borrar('p2');
    expect(await a.cargar('p2')).toBeUndefined();
    expect(await a.ultimoUsado()).toBeUndefined();
  });
});

it('exportar/importar', () => {
  expect(importar(exportar(conProgreso()))).toEqual({ ok: true, perfil: conProgreso() });
});

describe('Estrellas Verdes', () => {
  it('un Perfil antiguo (v3, sin Verdes) se carga con 0 Verdes sin perder nada', () => {
    const viejo = { ...crearPerfil('Ana', 'p1'), version: 3, tesoro: { xp: 70, azules: 5, rojas: 2, accesorios: ['x'] } };
    const r = deserializar(JSON.stringify(viejo));
    expect(r.ok && r.perfil.tesoro).toEqual({ xp: 70, azules: 5, rojas: 2, verdes: 0, doradas: 0, accesorios: ['x'] });
  });
  it('conserva las Verdes al guardar y cargar, y rechaza Verdes negativas', () => {
    const p = { ...crearPerfil('Ana', 'p1'), tesoro: { xp: 1, azules: 0, rojas: 0, verdes: 8, doradas: 0, accesorios: [] } };
    const r = deserializar(serializar(p));
    expect(r.ok && r.perfil.tesoro.verdes).toBe(8);
    expect(deserializar(JSON.stringify({ ...p, tesoro: { ...p.tesoro, verdes: -1 } })).ok).toBe(false);
  });
  it('un Perfil nuevo empieza con 0 Verdes', () => {
    expect(crearPerfil('Ana', 'p1').tesoro.verdes).toBe(0);
  });
});

describe('Estrellas Doradas', () => {
  it('un Perfil guardado sin Doradas (v4) se carga con 0 Doradas sin perder nada', () => {
    const viejo = { ...crearPerfil('Ana', 'p1'), version: 4, tesoro: { xp: 70, azules: 5, rojas: 2, verdes: 3, accesorios: ['x'] } };
    const r = deserializar(JSON.stringify(viejo));
    expect(r.ok && r.perfil.tesoro).toEqual({ xp: 70, azules: 5, rojas: 2, verdes: 3, doradas: 0, accesorios: ['x'] });
  });
  it('conserva las Doradas al exportar e importar, y rechaza Doradas negativas', () => {
    const p = { ...crearPerfil('Ana', 'p1'), tesoro: { xp: 1, azules: 0, rojas: 0, verdes: 0, doradas: 9, accesorios: [] } };
    const r = importar(exportar(p));
    expect(r.ok && r.perfil.tesoro.doradas).toBe(9);
    expect(deserializar(JSON.stringify({ ...p, tesoro: { ...p.tesoro, doradas: -1 } })).ok).toBe(false);
  });
  it('un Perfil nuevo empieza con 0 Doradas', () => {
    expect(crearPerfil('Ana', 'p1').tesoro.doradas).toBe(0);
  });
});
