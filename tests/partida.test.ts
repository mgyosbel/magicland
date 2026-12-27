import { describe, expect, it } from 'vitest';
import type { Grimorio } from '../src/contenido';
import { crearPerfil, NOMBRE_PROVISIONAL } from '../src/domain/perfil';
import { cargarGrimorioBase, Partida, type DependenciasPartida } from '../src/partida';
import { AlmacenEnMemoria, AlmacenGrimoriosEnMemoria } from '../src/persistencia';

const base = cargarGrimorioBase();

function extra(id: string): Grimorio {
  return { id, nombre: `Extra ${id}`, version: 1, habilidades: [], islas: [], accesorios: [] } as unknown as Grimorio;
}

function deps(parcial: Partial<DependenciasPartida> = {}): DependenciasPartida {
  let n = 0;
  return {
    base,
    almacen: new AlmacenEnMemoria(),
    almacenGrimorios: new AlmacenGrimoriosEnMemoria(),
    nuevoId: () => `perfil-${++n}`,
    ahora: () => '2026-12-23T00:00:00.000Z',
    ...parcial,
  };
}

describe('Partida.abrir', () => {
  it('sin Perfiles crea uno por personalizar con el Juego Base activo y lo guarda', async () => {
    const d = deps();
    const partida = await Partida.abrir(d);
    expect(partida.perfil.id).toBe('perfil-1');
    expect(partida.perfil.aprendiz.porPersonalizar).toBe(true);
    expect(partida.perfil.grimoriosActivos).toEqual([base.id]);
    expect(await d.almacen.ultimoUsado()).toBe('perfil-1');
    expect((await d.almacen.listar()).map((p) => p.id)).toEqual(['perfil-1']);
  });

  it('da acceso directo al Aprendiz y a su Género', async () => {
    const partida = await Partida.abrir(deps());
    expect(partida.aprendiz).toBe(partida.perfil.aprendiz);
    expect(partida.genero).toBe(partida.perfil.aprendiz.apariencia.genero);
  });

  it('abre el último Perfil usado con todo su progreso', async () => {
    const d = deps();
    const otro = { ...crearPerfil('Leo', 'leo'), grimoriosActivos: [base.id] };
    const ainoa = { ...crearPerfil('Ainoa', 'ainoa'), grimoriosActivos: [base.id], tesoro: { xp: 300, azules: 7, rojas: 2, verdes: 0, doradas: 0, accesorios: [] } };
    await d.almacen.guardar(otro);
    await d.almacen.guardar(ainoa);
    await d.almacen.marcarUltimoUsado('ainoa');
    const partida = await Partida.abrir(d);
    expect(partida.perfil.id).toBe('ainoa');
    expect(partida.perfil.tesoro).toEqual(ainoa.tesoro);
  });

  it('ignora Grimorios guardados inválidos o que se hacen pasar por el Juego Base', async () => {
    const d = deps();
    await d.almacenGrimorios.guardar('roto', { id: 'roto' });
    await d.almacenGrimorios.guardar(base.id, { ...base, nombre: 'Impostor' });
    const partida = await Partida.abrir(d);
    expect(partida.grimoriosCargados().map((g) => g.grimorio.id)).toEqual([base.id]);
  });
});

describe('Partida: Grimorios', () => {
  it('el Juego Base no se puede desactivar', async () => {
    const partida = await Partida.abrir(deps());
    partida.activarGrimorio(base.id, false);
    expect(partida.grimoriosCargados()[0]).toMatchObject({ activo: true, base: true });
    expect(partida.catalogo.grimorios.map((g) => g.id)).toContain(base.id);
  });

  it('importar un Grimorio válido lo guarda y lo activa; uno inválido no cambia nada', async () => {
    const d = deps();
    const partida = await Partida.abrir(d);
    const malo = await partida.importarGrimorio('{no es json');
    expect(malo.ok).toBe(false);
    const r = await partida.importarGrimorio(JSON.stringify(extra('extra')));
    if (!r.ok) throw new Error(r.errores.join('\n'));
    expect(partida.perfil.grimoriosActivos).toEqual([base.id, 'extra']);
    expect(partida.catalogo.grimorios.map((g) => g.id)).toEqual([base.id, 'extra']);
    expect((await d.almacenGrimorios.listar()).length).toBe(1);
    expect((await d.almacen.cargar(partida.perfil.id))?.grimoriosActivos).toEqual([base.id, 'extra']);
  });
});

describe('Partida: progreso', () => {
  it('guardar actualiza el Perfil y lo persiste', async () => {
    const d = deps();
    const partida = await Partida.abrir(d);
    partida.guardar({ ...partida.perfil, tesoro: { ...partida.perfil.tesoro, xp: 40 } });
    expect(partida.perfil.tesoro.xp).toBe(40);
    await Promise.resolve();
    expect((await d.almacen.cargar(partida.perfil.id))?.tesoro.xp).toBe(40);
  });

  it('un fallo al guardar no interrumpe el juego ni pierde el progreso en memoria', async () => {
    const almacen = new AlmacenEnMemoria();
    const partida = await Partida.abrir(deps({ almacen }));
    almacen.guardar = () => Promise.reject(new Error('disco lleno'));
    expect(() => partida.guardar({ ...partida.perfil, tesoro: { ...partida.perfil.tesoro, xp: 10 } })).not.toThrow();
    expect(partida.perfil.tesoro.xp).toBe(10);
  });

  it('marcar Dominada no se deshace y conserva lo ya Dominado', async () => {
    const partida = await Partida.abrir(deps());
    const [a, b] = base.habilidades.map((h) => h.id);
    partida.marcarDominada(a!);
    partida.marcarDominada(b!);
    partida.marcarDominada(a!);
    expect(partida.perfil.habilidades[a!]?.dominada).toBe(true);
    expect(partida.perfil.habilidades[b!]?.dominada).toBe(true);
  });
});

describe('Partida: Criaturas', () => {
  it('compra el Huevo, elige acompañante y lo guarda', async () => {
    const d = deps();
    const partida = await Partida.abrir(d);
    expect(partida.islas.map((i) => i.id)).toContain('isla-dinosaurios');
    expect(partida.comprarHuevo('isla-dinosaurios').ok).toBe(false);
    partida.guardar({ ...partida.perfil, tesoro: { ...partida.perfil.tesoro, azules: 40, criaturas: ['cria-rex'] } });
    expect(partida.estadoHuevo('isla-dinosaurios')).toEqual({ tipo: 'comprable', precio: 30, moneda: 'azules' });
    expect(partida.comprarHuevo('isla-dinosaurios').ok).toBe(true);
    expect(partida.perfil.tesoro).toMatchObject({ azules: 10, huevo: { isla: 'isla-dinosaurios', misiones: 0 } });
    partida.elegirAcompanante('cria-rex');
    expect(partida.acompanante?.nombre).toBe('Rexito');
    partida.elegirAcompanante(null);
    expect(partida.acompanante).toBeUndefined();
    await Promise.resolve();
    expect((await d.almacen.cargar(partida.perfil.id))?.tesoro.huevo).toEqual({ isla: 'isla-dinosaurios', misiones: 0 });
  });
});

describe('Partida: Llave Mágica', () => {
  it('solo está en la Tienda tras vencer al Jefe y al comprarla abre el Rincón y se guarda', async () => {
    const rincon = {
      id: 'rincon-x',
      nombre: 'Cueva',
      arte: { sellado: 's.webp', abierto: 'a.webp' },
      posicion: { x: 0.5, y: 0.5 },
      llave: { precio: { azules: 40 }, arte: 'l.webp' },
      estampas: [{ id: 'e1', arte: 'e.webp', frase: { texto: 'Hola.', idioma: 'es' as const } }],
    };
    const conRincon = { ...base, islas: base.islas.map((i, n) => (n === 0 ? { ...i, rincon } : i)) };
    const isla = conRincon.islas[0]!;
    const d = deps({ base: conRincon });
    const partida = await Partida.abrir(d);
    partida.guardar({ ...partida.perfil, tesoro: { ...partida.perfil.tesoro, azules: 50 } });
    expect(partida.llavesEnTienda).toEqual([]);
    expect(partida.comprarLlave(isla.id).ok).toBe(false);
    partida.guardar({ ...partida.perfil, tesoro: { ...partida.perfil.tesoro, accesorios: [isla.jefe.accesorio] } });
    expect(partida.llavesEnTienda.map((i) => i.id)).toEqual([isla.id]);
    expect(partida.estadoLlave(isla.id)).toEqual({ tipo: 'comprable', precio: 40, moneda: 'azules' });
    expect(partida.comprarLlave(isla.id).ok).toBe(true);
    expect(partida.estadoRincon(isla.id)).toBe('abierto');
    expect(partida.llavesEnTienda).toEqual([]);
    await Promise.resolve();
    expect((await d.almacen.cargar(partida.perfil.id))?.tesoro).toMatchObject({ azules: 10, llaves: ['rincon-x'] });
  });
});

describe('Partida: Capítulo', () => {
  it('se desbloquea al vencer al Jefe y queda escuchado y guardado', async () => {
    const capitulo = { titulo: 'Luz', paginas: [{ arte: 'c.webp', frase: { texto: 'Hola.', idioma: 'es' as const } }] };
    const conCapitulo = { ...base, islas: base.islas.map((i, n) => (n === 0 ? { ...i, capitulo } : i)) };
    const isla = conCapitulo.islas[0]!;
    const d = deps({ base: conCapitulo });
    const partida = await Partida.abrir(d);
    expect(partida.estadoCapitulo(isla.id)).toBe('bloqueado');
    expect(partida.estadoCapitulo('no-existe')).toBe('ninguno');
    partida.guardar({ ...partida.perfil, tesoro: { ...partida.perfil.tesoro, accesorios: [isla.jefe.accesorio] } });
    expect(partida.estadoCapitulo(isla.id)).toBe('nuevo');
    partida.escucharCapitulo(isla.id);
    expect(partida.estadoCapitulo(isla.id)).toBe('escuchado');
    await Promise.resolve();
    expect((await d.almacen.cargar(partida.perfil.id))?.tesoro.capitulos).toEqual([isla.id]);
  });
});

describe('Partida: varios Perfiles', () => {
  async function conPerfiles(...ids: string[]) {
    const d = deps();
    for (const id of ids) await d.almacen.guardar({ ...crearPerfil(id, id, '2026-01-01T00:00:00.000Z'), grimoriosActivos: [base.id] });
    await d.almacen.marcarUltimoUsado(ids[0]!);
    return { d, partida: await Partida.abrir(d) };
  }

  it('lista los Perfiles con lo necesario para el retrato', async () => {
    const { partida } = await conPerfiles('ainoa', 'leo');
    const lista = await partida.listarPerfiles();
    expect(lista.map((p) => p.id).sort()).toEqual(['ainoa', 'leo']);
    expect(lista.find((p) => p.id === 'leo')).toMatchObject({ nombre: 'leo', apariencia: expect.any(Object) });
  });

  it('elegir cambia el Perfil activo, recarga el catálogo y lo marca como último usado', async () => {
    const { d, partida } = await conPerfiles('ainoa', 'leo');
    await partida.importarGrimorio(JSON.stringify(extra('extra')));
    expect(partida.catalogo.grimorios.map((g) => g.id)).toEqual([base.id, 'extra']);
    expect(await partida.elegirPerfil('leo')).toBe(true);
    expect(partida.perfil.id).toBe('leo');
    expect(partida.catalogo.grimorios.map((g) => g.id)).toEqual([base.id]);
    expect(await d.almacen.ultimoUsado()).toBe('leo');
    expect(await partida.elegirPerfil('nadie')).toBe(false);
    expect(partida.perfil.id).toBe('leo');
  });

  it('elegir no pierde el progreso del Perfil que se deja', async () => {
    const { d, partida } = await conPerfiles('ainoa', 'leo');
    partida.guardar({ ...partida.perfil, tesoro: { ...partida.perfil.tesoro, xp: 50 } });
    await partida.elegirPerfil('leo');
    await partida.elegirPerfil('ainoa');
    expect(partida.perfil.tesoro.xp).toBe(50);
    expect((await d.almacen.cargar('ainoa'))?.tesoro.xp).toBe(50);
  });

  it('crear añade un Perfil por personalizar y lo deja activo; nunca más de 4', async () => {
    const { d, partida } = await conPerfiles('a', 'b', 'c');
    const r = await partida.crearPerfil();
    if (!r.ok) throw new Error(r.mensaje);
    expect(r.perfil).toMatchObject({ id: 'perfil-1', porPersonalizar: true });
    expect(partida.perfil.id).toBe('perfil-1');
    expect(partida.perfil.grimoriosActivos).toEqual([base.id]);
    expect(await d.almacen.ultimoUsado()).toBe('perfil-1');
    const lleno = await partida.crearPerfil();
    expect(lleno).toMatchObject({ ok: false, motivo: 'maximo' });
    expect(partida.perfil.id).toBe('perfil-1');
    expect((await d.almacen.listar()).length).toBe(4);
  });

  it('nombrar cambia el nombre de cualquier Perfil; vacío lo deja sin nombre', async () => {
    const { d, partida } = await conPerfiles('ainoa', 'leo');
    await partida.nombrarPerfil('ainoa', ' Ainoa ');
    expect(partida.perfil.aprendiz.nombre).toBe('Ainoa');
    await partida.nombrarPerfil('leo', '');
    expect((await d.almacen.cargar('leo'))?.aprendiz.nombre).toBe(NOMBRE_PROVISIONAL);
    expect(partida.perfil.id).toBe('ainoa');
  });

  it('borrar otro Perfil no toca el activo', async () => {
    const { d, partida } = await conPerfiles('ainoa', 'leo');
    await partida.borrarPerfil('leo');
    expect(partida.perfil.id).toBe('ainoa');
    expect((await d.almacen.listar()).map((p) => p.id)).toEqual(['ainoa']);
  });

  it('borrar el activo pasa a otro; si no queda ninguno, crea uno nuevo como en el primer arranque', async () => {
    const { d, partida } = await conPerfiles('ainoa', 'leo');
    await partida.borrarPerfil('ainoa');
    expect(partida.perfil.id).toBe('leo');
    expect(await d.almacen.ultimoUsado()).toBe('leo');
    await partida.borrarPerfil('leo');
    expect(partida.perfil).toMatchObject({ id: 'perfil-1', grimoriosActivos: [base.id] });
    expect(partida.perfil.aprendiz.porPersonalizar).toBe(true);
    expect((await d.almacen.listar()).map((p) => p.id)).toEqual(['perfil-1']);
  });

  it('importar una copia la añade con el Juego Base activo, sin cambiar el Perfil activo', async () => {
    const { d, partida } = await conPerfiles('ainoa');
    const r = await partida.importarPerfil({ ...crearPerfil('Leo', 'leo'), grimoriosActivos: [] });
    expect(r).toMatchObject({ ok: true, perfil: { id: 'leo', nombre: 'Leo' } });
    expect((await d.almacen.cargar('leo'))?.grimoriosActivos).toEqual([base.id]);
    expect(partida.perfil.id).toBe('ainoa');
  });

  it('importar una copia de un Perfil que ya existe avisa y solo lo reemplaza si se pide', async () => {
    const { d, partida } = await conPerfiles('ainoa', 'leo');
    const copia = { ...crearPerfil('Ainoa', 'ainoa'), grimoriosActivos: [base.id], tesoro: { xp: 999, azules: 0, rojas: 0, verdes: 0, doradas: 0, accesorios: [] } };
    const r = await partida.importarPerfil(copia);
    expect(r).toMatchObject({ ok: false, motivo: 'existe', existente: { id: 'ainoa' } });
    expect(partida.perfil.tesoro.xp).toBe(0);
    const ok = await partida.importarPerfil(copia, { reemplazar: true });
    expect(ok.ok).toBe(true);
    expect(partida.perfil.tesoro.xp).toBe(999);
    expect((await d.almacen.cargar('ainoa'))?.tesoro.xp).toBe(999);
    expect((await d.almacen.cargar('leo'))?.aprendiz.nombre).toBe('leo');
  });

  it('importar respeta el máximo de Perfiles', async () => {
    const { d, partida } = await conPerfiles('a', 'b', 'c', 'd');
    const r = await partida.importarPerfil(crearPerfil('Leo', 'leo'));
    expect(r).toMatchObject({ ok: false, motivo: 'maximo' });
    expect((await d.almacen.listar()).length).toBe(4);
    expect((await partida.importarPerfil(crearPerfil('A', 'a'), { reemplazar: true })).ok).toBe(true);
  });
});
