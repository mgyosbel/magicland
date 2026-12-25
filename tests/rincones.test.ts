import { describe, expect, it } from 'vitest';
import { validarGrimorio, type Grimorio, type Isla } from '../src/contenido';
import { locucionesDe } from '../src/contenido/locuciones';
import { crearPerfil, deserializar, serializar } from '../src/domain/perfil';
import { TESORO_INICIAL, type Tesoro } from '../src/domain/recompensas';
import {
  coleccionCompleta,
  coleccionDelRincon,
  comprarLlave,
  estadoLlaveEnTienda,
  estadoRincon,
  estampasGanadas,
  ganarEstampa,
  siguienteEstampa,
  albumDeRincones,
  historiaDelRincon,
} from '../src/domain/rincones';
import { cargarGrimorioBase } from '../src/partida';

const rincon = {
  id: 'rincon-a',
  nombre: 'Cueva',
  arte: { sellado: 'rincon-sellado.webp', abierto: 'rincon-abierto.webp' },
  posicion: { x: 0.2, y: 0.3 },
  llave: { precio: { azules: 40 }, arte: 'llave.webp' },
  estampas: [
    { id: 'e1', arte: 'e1.webp', frase: { texto: 'Uno.', idioma: 'es' as const } },
    { id: 'e2', arte: 'e2.webp', frase: { texto: 'Dos.', idioma: 'es' as const } },
  ],
};
const isla = { id: 'isla-a', jefe: { accesorio: 'trofeo' }, rincon } as unknown as Isla;
const sinRincon = { ...isla, rincon: undefined } as Isla;
const t = (x: Partial<Tesoro> = {}): Tesoro => ({ ...TESORO_INICIAL, ...x });
const vencido = (x: Partial<Tesoro> = {}): Tesoro => t({ accesorios: ['trofeo'], ...x });

describe('estadoRincon', () => {
  it('oculto antes de vencer al Jefe o sin Rincón', () => {
    expect(estadoRincon(t(), isla)).toBe('oculto');
    expect(estadoRincon(vencido(), sinRincon)).toBe('oculto');
  });
  it('sellado tras vencer al Jefe', () => expect(estadoRincon(vencido(), isla)).toBe('sellado'));
  it('abierto con la Llave', () => expect(estadoRincon(vencido({ llaves: ['rincon-a'] }), isla)).toBe('abierto'));
});

describe('Llave Mágica en la Tienda', () => {
  it('invisible antes de vencer al Jefe', () => {
    expect(estadoLlaveEnTienda(t({ azules: 99 }), isla)).toEqual({ tipo: 'oculta' });
    expect(comprarLlave(t({ azules: 99 }), isla).ok).toBe(false);
  });
  it('sin Rincón no hay Llave', () => expect(estadoLlaveEnTienda(vencido({ azules: 99 }), sinRincon)).toEqual({ tipo: 'oculta' }));
  it('tras el Jefe se puede comprar en la moneda de la Isla', () => {
    expect(estadoLlaveEnTienda(vencido({ azules: 40 }), isla)).toEqual({ tipo: 'comprable', precio: 40, moneda: 'azules' });
    expect(estadoLlaveEnTienda(vencido({ azules: 10 }), isla)).toEqual({ tipo: 'faltan', precio: 40, moneda: 'azules', faltan: 30 });
  });
  it('comprarla abre el Rincón y desaparece de la Tienda', () => {
    const r = comprarLlave(vencido({ azules: 45, rojas: 3 }), isla);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.tesoro).toMatchObject({ azules: 5, rojas: 3, llaves: ['rincon-a'] });
    expect(estadoRincon(r.tesoro, isla)).toBe('abierto');
    expect(estadoLlaveEnTienda(r.tesoro, isla)).toEqual({ tipo: 'tuya' });
    expect(comprarLlave(r.tesoro, isla).ok).toBe(false);
  });
  it('sin Estrellas suficientes no se compra', () => expect(comprarLlave(vencido({ azules: 39 }), isla).ok).toBe(false));
});

describe('Estampas', () => {
  const abierto = vencido({ llaves: ['rincon-a'] });
  it('se ganan en orden sin repetir', () => {
    expect(siguienteEstampa(abierto, isla)?.id).toBe('e1');
    const a = ganarEstampa(abierto, isla);
    expect(a.estampa?.id).toBe('e1');
    expect(estampasGanadas(a.tesoro, isla).map((e) => e.id)).toEqual(['e1']);
    const b = ganarEstampa(a.tesoro, isla);
    expect(b.estampa?.id).toBe('e2');
    expect(b.tesoro.estampas).toEqual({ 'rincon-a': ['e1', 'e2'] });
    expect(coleccionCompleta(b.tesoro, isla)).toBe(true);
    const c = ganarEstampa(b.tesoro, isla);
    expect(c.estampa).toBeUndefined();
    expect(c.tesoro).toBe(b.tesoro);
  });
  it('no se ganan con el Rincón sin abrir', () => {
    expect(ganarEstampa(vencido(), isla).estampa).toBeUndefined();
    expect(coleccionCompleta(vencido(), isla)).toBe(false);
  });
  it('ignora ids de Estampas que el Grimorio ya no declara', () => {
    const tesoro = { ...abierto, estampas: { 'rincon-a': ['vieja'] } };
    expect(siguienteEstampa(tesoro, isla)?.id).toBe('e1');
    expect(ganarEstampa(tesoro, isla).tesoro.estampas).toEqual({ 'rincon-a': ['vieja', 'e1'] });
  });
});

describe('coleccionDelRincon', () => {
  it('todas las Estampas en orden, marcando las ganadas', () => {
    const tesoro = vencido({ llaves: ['rincon-a'], estampas: { 'rincon-a': ['e2', 'vieja'] } });
    expect(coleccionDelRincon(tesoro, isla)).toEqual({
      estampas: [
        { estampa: rincon.estampas[0], ganada: false },
        { estampa: rincon.estampas[1], ganada: true },
      ],
      ganadas: 1,
      completa: false,
    });
  });
  it('completa cuando están todas', () => {
    const tesoro = vencido({ llaves: ['rincon-a'], estampas: { 'rincon-a': ['e1', 'e2'] } });
    expect(coleccionDelRincon(tesoro, isla)).toMatchObject({ ganadas: 2, completa: true });
  });
  it('vacía sin Rincón', () => {
    expect(coleccionDelRincon(t(), sinRincon)).toEqual({ estampas: [], ganadas: 0, completa: false });
  });
});

describe('Perfil con Rincones', () => {
  it('un guardado antiguo (sin llaves ni estampas) se carga sin perder nada', () => {
    const viejo = { ...crearPerfil('Ana', 'p1'), version: 3, tesoro: { xp: 120, azules: 9, rojas: 4, accesorios: ['x'] } };
    const r = deserializar(JSON.stringify(viejo));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.perfil.tesoro).toMatchObject({ xp: 120, azules: 9, rojas: 4, accesorios: ['x'] });
    expect(estadoRincon(r.perfil.tesoro, isla)).toBe('oculto');
  });
  it('conserva Llaves y Estampas al guardar y cargar', () => {
    const p = { ...crearPerfil('Ana', 'p1'), tesoro: vencido({ llaves: ['rincon-a'], estampas: { 'rincon-a': ['e1'] } }) };
    const r = deserializar(serializar(p));
    expect(r.ok && r.perfil.tesoro).toMatchObject({ llaves: ['rincon-a'], estampas: { 'rincon-a': ['e1'] } });
  });
  it('rechaza Llaves o Estampas mal formadas', () => {
    const p = crearPerfil('Ana', 'p1');
    expect(deserializar(JSON.stringify({ ...p, tesoro: { ...p.tesoro, llaves: 'x' } })).ok).toBe(false);
    expect(deserializar(JSON.stringify({ ...p, tesoro: { ...p.tesoro, estampas: { a: [1] } } })).ok).toBe(false);
  });
});

describe('validación del Rincón en el Grimorio', () => {
  const base = cargarGrimorioBase();
  const con = (r: unknown): Grimorio => {
    const g = structuredClone(base) as unknown as { islas: Record<string, unknown>[] };
    g.islas[0]!.rincon = r;
    return g as unknown as Grimorio;
  };
  it('acepta un Rincón completo y sus frases son Locuciones', () => {
    const v = validarGrimorio(con(rincon));
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.grimorio.islas[0]!.rincon).toEqual(rincon);
    expect(locucionesDe(v.grimorio)).toEqual(expect.arrayContaining([{ texto: 'Uno.', idioma: 'es' }, { texto: 'Dos.', idioma: 'es' }]));
  });
  it('exige al menos una Estampa', () => {
    const v = validarGrimorio(con({ ...rincon, estampas: [] }));
    expect(!v.ok && v.errores.join()).toMatch(/estampas/);
  });
  it('rechaza ids de Estampa repetidos', () => {
    const v = validarGrimorio(con({ ...rincon, estampas: [rincon.estampas[0], rincon.estampas[0]] }));
    expect(!v.ok && v.errores.join()).toMatch(/"e1" está repetid/);
  });
  it('rechaza ids de Rincón repetidos entre Islas', () => {
    const g = con(rincon) as unknown as { islas: Record<string, unknown>[] };
    g.islas[1]!.rincon = rincon;
    const v = validarGrimorio(g);
    expect(!v.ok && v.errores.join()).toMatch(/"rincon-a" está repetid/);
  });
  it('rechaza Llave sin precio en una moneda, frase sin idioma y posición fuera del fondo', () => {
    const v = validarGrimorio(
      con({ ...rincon, posicion: { x: 2, y: 0 }, llave: { precio: {}, arte: 'l.webp' }, estampas: [{ id: 'e', arte: 'e.webp', frase: { texto: 'Hola' } }] }),
    );
    const errores = !v.ok ? v.errores.join('\n') : '';
    expect(errores).toMatch(/llave\.precio/);
    expect(errores).toMatch(/frase\.idioma/);
    expect(errores).toMatch(/posicion\.x/);
  });
});

describe('albumDeRincones', () => {
  const otra = { ...isla, id: 'isla-b', rincon: { ...rincon, id: 'rincon-b' } } as Isla;
  it('una entrada por Isla con Rincón, con sus Estampas, huecos y Llave', () => {
    const album = albumDeRincones(vencido({ llaves: ['rincon-a'], estampas: { 'rincon-a': ['e1'] } }), [isla, sinRincon, otra]);
    expect(album.map((a) => a.rincon.id)).toEqual(['rincon-a', 'rincon-b']);
    expect(album[0]).toMatchObject({ llave: true, ganadas: 1, completa: false });
    expect(album[0]!.estampas.map((e) => e.ganada)).toEqual([true, false]);
    expect(album[1]).toMatchObject({ llave: false, ganadas: 0, completa: false });
  });
});

describe('historiaDelRincon', () => {
  it('solo con la colección completa, frases en orden del Grimorio', () => {
    expect(historiaDelRincon(vencido({ llaves: ['rincon-a'], estampas: { 'rincon-a': ['e1'] } }), isla)).toBeUndefined();
    const h = historiaDelRincon(vencido({ llaves: ['rincon-a'], estampas: { 'rincon-a': ['e2', 'e1'] } }), isla);
    expect(h?.map((e) => e.id)).toEqual(['e1', 'e2']);
  });
  it('sin Rincón, ninguna', () => expect(historiaDelRincon(t(), sinRincon)).toBeUndefined());
});
