import { describe, expect, it } from 'vitest';
import { validarGrimorio, type Grimorio, type Isla } from '../src/contenido';
import { locucionesDe } from '../src/contenido/locuciones';
import { crearPerfil, deserializar, serializar } from '../src/domain/perfil';
import { TESORO_INICIAL, type Tesoro } from '../src/domain/recompensas';
import { capitulosDelLibro, capituloTrasJefe, escucharCapitulo, estadoCapitulo, paginasDelCapitulo } from '../src/domain/capitulos';
import { cargarGrimorioBase } from '../src/partida';

const capitulo = {
  titulo: 'La luz vuelve',
  paginas: [
    { arte: 'c1.webp', frase: { texto: 'Primera página.', idioma: 'es' as const } },
    { arte: 'c2.webp', frase: { texto: 'Segunda página.', idioma: 'es' as const } },
  ],
};
const isla = { id: 'isla-a', jefe: { accesorio: 'trofeo' }, capitulo } as unknown as Isla;
const sinCapitulo = { ...isla, capitulo: undefined } as Isla;
const t = (x: Partial<Tesoro> = {}): Tesoro => ({ ...TESORO_INICIAL, ...x });
const vencido = (x: Partial<Tesoro> = {}): Tesoro => t({ accesorios: ['trofeo'], ...x });

describe('estadoCapitulo', () => {
  it('sin Capítulo en el Grimorio', () => expect(estadoCapitulo(vencido(), sinCapitulo)).toBe('ninguno'));
  it('bloqueado antes de vencer al Jefe', () => expect(estadoCapitulo(t(), isla)).toBe('bloqueado'));
  it('nuevo al vencer al Jefe (también en guardados antiguos con el Jefe ya vencido)', () =>
    expect(estadoCapitulo(vencido(), isla)).toBe('nuevo'));
  it('escuchado después de oírlo', () => expect(estadoCapitulo(escucharCapitulo(vencido(), isla), isla)).toBe('escuchado'));
});

describe('escucharCapitulo', () => {
  it('lo apunta una sola vez', () => {
    const a = escucharCapitulo(vencido(), isla);
    expect(a.capitulos).toEqual(['isla-a']);
    expect(escucharCapitulo(a, isla)).toBe(a);
  });
  it('no apunta Capítulos bloqueados ni inexistentes', () => {
    const tesoro = t();
    expect(escucharCapitulo(tesoro, isla)).toBe(tesoro);
    expect(escucharCapitulo(vencido(), sinCapitulo).capitulos).toBeUndefined();
  });
});

describe('capituloTrasJefe', () => {
  it('se reproduce solo la primera vez que se vence al Jefe', () => {
    expect(capituloTrasJefe(vencido(), isla, 'trofeo')).toBe(true);
  });
  it('no en las revanchas (sin Accesorio nuevo)', () => expect(capituloTrasJefe(vencido(), isla, undefined)).toBe(false));
  it('no si ya se escuchó o la Isla no tiene Capítulo', () => {
    expect(capituloTrasJefe(vencido({ capitulos: ['isla-a'] }), isla, 'trofeo')).toBe(false);
    expect(capituloTrasJefe(vencido(), sinCapitulo, 'trofeo')).toBe(false);
  });
});

describe('paginasDelCapitulo', () => {
  it('las páginas solo si está desbloqueado', () => {
    expect(paginasDelCapitulo(t(), isla)).toBeUndefined();
    expect(paginasDelCapitulo(vencido(), isla)).toEqual(capitulo.paginas);
    expect(paginasDelCapitulo(vencido(), sinCapitulo)).toBeUndefined();
  });
});

describe('Perfil con Capítulos escuchados', () => {
  it('se guarda y se lee; los guardados antiguos siguen valiendo', () => {
    const p = crearPerfil('Ana', 'p1');
    expect(deserializar(serializar(p)).ok).toBe(true);
    const con = { ...p, tesoro: { ...p.tesoro, capitulos: ['isla-a'] } };
    const r = deserializar(serializar(con));
    expect(r.ok && r.perfil.tesoro.capitulos).toEqual(['isla-a']);
    expect(deserializar(serializar({ ...p, tesoro: { ...p.tesoro, capitulos: 'x' } } as never)).ok).toBe(false);
  });
});

describe('Capítulo en el Grimorio', () => {
  const conCapitulo = (c: unknown): unknown => {
    const g = structuredClone(cargarGrimorioBase()) as unknown as { islas: Record<string, unknown>[] };
    g.islas[0]!.capitulo = c;
    return g;
  };
  it('es opcional y se valida', () => {
    const r = validarGrimorio(conCapitulo(capitulo));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.grimorio.islas[0]!.capitulo).toEqual(capitulo);
    expect(locucionesDe(r.grimorio as Grimorio).map((l) => l.texto)).toEqual(expect.arrayContaining(['Primera página.', 'Segunda página.']));
  });
  it('necesita título y al menos una página', () => {
    expect(validarGrimorio(conCapitulo({ titulo: 'x', paginas: [] })).ok).toBe(false);
    expect(validarGrimorio(conCapitulo({ paginas: capitulo.paginas })).ok).toBe(false);
    expect(validarGrimorio(conCapitulo({ titulo: 'x', paginas: [{ arte: 'a.webp' }] })).ok).toBe(false);
  });
});

describe('capitulosDelLibro', () => {
  const otra = { ...isla, id: 'isla-b', nombre: 'Isla B', jefe: { accesorio: 'corona' } } as unknown as Isla;
  const conNombre = { ...isla, nombre: 'Isla A' } as Isla;
  it('el Prólogo va primero y siempre está disponible', () =>
    expect(capitulosDelLibro(t(), [])).toEqual([{ tipo: 'prologo' }]));
  it('una entrada por Isla con Capítulo, en orden; las Islas sin Capítulo no aparecen', () => {
    const lista = capitulosDelLibro(vencido(), [conNombre, { ...sinCapitulo, id: 'x' } as Isla, otra]);
    expect(lista).toEqual([
      { tipo: 'prologo' },
      { tipo: 'isla', isla: 'isla-a', nombreIsla: 'Isla A', titulo: 'La luz vuelve', estado: 'nuevo' },
      { tipo: 'isla', isla: 'isla-b', nombreIsla: 'Isla B', titulo: 'La luz vuelve', estado: 'bloqueado' },
    ]);
  });
  it('tras escucharlo deja de ser nuevo', () =>
    expect(capitulosDelLibro(escucharCapitulo(vencido(), conNombre), [conNombre])[1]).toMatchObject({ estado: 'escuchado' }));
});
