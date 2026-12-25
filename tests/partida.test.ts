import { describe, expect, it } from 'vitest';
import type { Grimorio } from '../src/contenido';
import { crearPerfil } from '../src/domain/perfil';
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
    const ainoa = { ...crearPerfil('Ainoa', 'ainoa'), grimoriosActivos: [base.id], tesoro: { xp: 300, azules: 7, rojas: 2, accesorios: [] } };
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

  it('reemplazar el Perfil por una copia siempre deja activo el Juego Base y lo marca como último usado', async () => {
    const d = deps();
    const partida = await Partida.abrir(d);
    const copia = { ...crearPerfil('Ainoa', 'copia'), grimoriosActivos: [] };
    await partida.reemplazarPerfil(copia);
    expect(partida.perfil.grimoriosActivos).toEqual([base.id]);
    expect(await d.almacen.ultimoUsado()).toBe('copia');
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
