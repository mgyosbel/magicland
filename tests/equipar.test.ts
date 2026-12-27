import { describe, expect, it } from 'vitest';
import type { Accesorio } from '../src/contenido';
import { comprarYEquipar, crearPerfil, equipadosVigentes, equipar, quitar, type Perfil } from '../src/domain/perfil';
import { cargarGrimorioBase, Partida } from '../src/partida';
import { AlmacenEnMemoria, AlmacenGrimoriosEnMemoria } from '../src/persistencia';

const capaA: Accesorio = { id: 'capa-a', nombre: 'Capa A', ranura: 'capa', precio: { azules: 10 } };
const capaB: Accesorio = { id: 'capa-b', nombre: 'Capa B', ranura: 'capa', precio: { azules: 20 } };
const varita: Accesorio = { id: 'varita', nombre: 'Varita', ranura: 'varita', precio: { azules: 5 } };
const deJefe: Accesorio = { id: 'corona', nombre: 'Corona', ranura: 'sombrero' };

function perfil(accesorios: string[] = [], azules = 0, equipados: Record<string, string> = {}): Perfil {
  const p = crearPerfil('Ainoa', 'ainoa');
  return {
    ...p,
    aprendiz: { ...p.aprendiz, accesoriosEquipados: equipados },
    tesoro: { xp: 120, azules, rojas: 3, verdes: 0, doradas: 0, accesorios },
  };
}

describe('equipar', () => {
  it('equipa un Accesorio propio en su ranura', () => {
    const r = equipar(perfil(['capa-a']), capaA);
    expect(r.ok && r.perfil.aprendiz.accesoriosEquipados).toEqual({ capa: 'capa-a' });
  });

  it('rechaza un Accesorio que no es del tesoro', () => {
    const p = perfil();
    const r = equipar(p, capaA);
    expect(r.ok === false && r.motivo).toBe('no-lo-tiene');
  });

  it('sustituye lo que hubiera en la misma ranura y respeta las demás', () => {
    const r = equipar(perfil(['capa-a', 'capa-b', 'varita'], 0, { capa: 'capa-a', varita: 'varita' }), capaB);
    expect(r.ok && r.perfil.aprendiz.accesoriosEquipados).toEqual({ capa: 'capa-b', varita: 'varita' });
  });

  it('no toca el tesoro', () => {
    const p = perfil(['capa-a'], 7);
    const r = equipar(p, capaA);
    expect(r.ok && r.perfil.tesoro).toEqual(p.tesoro);
  });
});

describe('quitar', () => {
  it('vacía la ranura y conserva el Accesorio en el tesoro', () => {
    const p = quitar(perfil(['capa-a', 'varita'], 0, { capa: 'capa-a', varita: 'varita' }), 'capa');
    expect(p.aprendiz.accesoriosEquipados).toEqual({ varita: 'varita' });
    expect(p.tesoro.accesorios).toEqual(['capa-a', 'varita']);
  });

  it('una ranura ya vacía no cambia nada', () => {
    const p = perfil();
    expect(quitar(p, 'sombrero')).toBe(p);
  });
});

describe('comprarYEquipar', () => {
  it('compra y Equipa a la vez sin tocar la XP', () => {
    const r = comprarYEquipar(perfil(['capa-a'], 25, { capa: 'capa-a' }), capaB);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.perfil.tesoro).toEqual({ xp: 120, azules: 5, rojas: 3, verdes: 0, doradas: 0, accesorios: ['capa-a', 'capa-b'] });
    expect(r.perfil.aprendiz.accesoriosEquipados).toEqual({ capa: 'capa-b' });
  });

  it('con Estrellas insuficientes no cambia nada', () => {
    const r = comprarYEquipar(perfil([], 9), capaA);
    expect(r.ok === false && r.motivo).toBe('saldo-insuficiente');
  });

  it('el Accesorio del Jefe no se compra', () => {
    const r = comprarYEquipar(perfil([], 99), deJefe);
    expect(r.ok === false && r.motivo).toBe('de-jefe');
  });
});

describe('equipadosVigentes', () => {
  it('ignora Equipados que no están en el catálogo, no son del tesoro o están en otra ranura', () => {
    const p = perfil(['capa-a', 'varita', 'perdido'], 0, {
      capa: 'capa-a',
      varita: 'capa-b',
      sombrero: 'perdido',
      bicicleta: 'varita',
    });
    expect(equipadosVigentes(p, [capaA, capaB, varita])).toEqual({ capa: 'capa-a' });
    expect(p.aprendiz.accesoriosEquipados.sombrero).toBe('perdido');
    expect(p.tesoro.accesorios).toContain('perdido');
  });
});

describe('Partida: Equipar', () => {
  const base = cargarGrimorioBase();
  const enVenta = base.accesorios.find((a) => a.precio?.azules)!;
  const jefe = base.accesorios.find((a) => !a.precio)!;

  async function abrir(p: Perfil) {
    const almacen = new AlmacenEnMemoria();
    await almacen.guardar({ ...p, grimoriosActivos: [base.id] });
    await almacen.marcarUltimoUsado(p.id);
    const partida = await Partida.abrir({
      base,
      almacen,
      almacenGrimorios: new AlmacenGrimoriosEnMemoria(),
      nuevoId: () => 'x',
      ahora: () => '2026-12-24T00:00:00.000Z',
    });
    return { partida, almacen };
  }

  it('comprar descuenta, Equipa y guarda', async () => {
    const { partida, almacen } = await abrir(perfil([], 99));
    const r = partida.comprar(enVenta.id);
    expect(r.ok).toBe(true);
    expect(partida.accesoriosEquipados[enVenta.ranura]).toBe(enVenta.id);
    expect(partida.perfil.tesoro.azules).toBe(99 - enVenta.precio!.azules!);
    expect((await almacen.cargar('ainoa'))?.aprendiz.accesoriosEquipados[enVenta.ranura]).toBe(enVenta.id);
  });

  it('equipa el Accesorio del Jefe ganado y lo quita', async () => {
    const { partida } = await abrir(perfil([jefe.id]));
    expect(partida.accesoriosEquipados).toEqual({});
    expect(partida.equipar(jefe.id).ok).toBe(true);
    expect(partida.accesoriosEquipados[jefe.ranura]).toBe(jefe.id);
    partida.quitar(jefe.ranura);
    expect(partida.accesoriosEquipados).toEqual({});
    expect(partida.perfil.tesoro.accesorios).toEqual([jefe.id]);
  });

  it('ignora Equipados huérfanos de partidas antiguas', async () => {
    const { partida } = await abrir(perfil(['ya-no-existe'], 0, { capa: 'ya-no-existe' }));
    expect(partida.accesoriosEquipados).toEqual({});
    expect(partida.perfil.tesoro.accesorios).toEqual(['ya-no-existe']);
  });
});
