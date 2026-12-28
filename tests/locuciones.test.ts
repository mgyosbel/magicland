import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EcoDelMago, fragmentoDeLocucion } from '../src/audio/eco';
import { idLocucion, locucionesDe, textoDeTrozos, listaDeTrozos, locucionesDeGrado, locucionesDeIsla, normalizarTexto } from '../src/contenido/locuciones';
import type { Grado, Grimorio, Habilidad, Isla, Locucion } from '../src/contenido/tipos';
import { validarGrimorio } from '../src/contenido/validar';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import idsFixture from './fixtures/ids-locuciones.json';
import grimorioPrueba from './fixtures/grimorio-locuciones.json';

const RAIZ = join(import.meta.dirname, '..');

describe('idLocucion', () => {
  it('coincide con los ids que calcula el script de Python', () => {
    for (const { texto, idioma, id } of idsFixture) {
      expect(idLocucion({ texto, idioma: idioma as Locucion['idioma'] })).toBe(id);
    }
  });

  it('es estable ante espacios y formas Unicode, y distingue idioma y tildes', () => {
    const base = idLocucion({ texto: 'Café con leche', idioma: 'es' });
    expect(idLocucion({ texto: '  Cafe\u0301   con leche ', idioma: 'es' })).toBe(base);
    expect(idLocucion({ texto: 'Café con leche', idioma: 'en' })).not.toBe(base);
    expect(idLocucion({ texto: 'año', idioma: 'es' })).not.toBe(idLocucion({ texto: 'ano', idioma: 'es' }));
    expect(base).toMatch(/^es-cafe-con-leche-[0-9a-f]{8}$/);
  });

  it('normaliza el texto', () => expect(normalizarTexto(' a \n  b ')).toBe('a b'));
});

describe('Locuciones del Grimorio', () => {
  it('valida la lista opcional audio', () => {
    const r = validarGrimorio(grimorioPrueba);
    expect(r.ok).toBe(true);
    const sin = validarGrimorio({ ...grimorioPrueba, audio: undefined });
    expect(sin.ok && sin.grimorio.audio).toBeUndefined();
    const mal = validarGrimorio({ ...grimorioPrueba, audio: [{ texto: '', idioma: 'fr' }] });
    expect(mal.ok ? [] : mal.errores).toEqual([
      'audio[0].texto: falta o no es un texto',
      'audio[0].idioma: debe ser uno de: es, en',
    ]);
  });

  it('reúne las Locuciones sin repetidas', () => {
    const r = validarGrimorio(grimorioPrueba);
    if (!r.ok) throw new Error();
    expect(locucionesDe(r.grimorio)).toEqual([
      { texto: 'pertenecer', idioma: 'es' },
      { texto: 'Hello, how are you?', idioma: 'en' },
    ]);
    expect(locucionesDe({ ...r.grimorio, audio: undefined } as Grimorio)).toEqual([]);
  });

  const clasificar: Grado = {
    numero: 1, descripcion: '', mecanica: 'clasificar',
    parametros: { columnas: ['Aguda', 'Grave'], pista: 'tonica', retos: [{ texto: 'camión', columna: 'Aguda' }, { texto: ' árbol ', columna: 'Grave' }] },
  };
  const corregir: Grado = {
    numero: 1, descripcion: '', mecanica: 'corregir',
    parametros: { carteles: [{ oracion: 'El  Búho duerme.', corregir: ['Búho'] }] },
  };

  it('lee la palabra u oración de los Grados de Lengua, nunca su columna ni su corrección', () => {
    expect(locucionesDeGrado(clasificar)).toEqual([{ texto: 'camión', idioma: 'es' }, { texto: 'árbol', idioma: 'es' }]);
    expect(locucionesDeGrado(corregir)).toEqual([{ texto: 'El Búho duerme.', idioma: 'es' }]);
    expect(locucionesDeGrado({ numero: 1, descripcion: '', mecanica: 'suma-vertical', parametros: {} })).toEqual([]);
  });

  it('lee la consigna de cada caso de frio-calor', () => {
    const agua = { nombre: 'agua', articulo: 'el', emoji: '💧' };
    const hielo = { nombre: 'hielo', articulo: 'el', emoji: '🧊' };
    const grado = (modo: string): Grado => ({ numero: 1, descripcion: '', mecanica: 'frio-calor', parametros: { modo, casos: [{ desde: agua, hacia: hielo, accion: 'frio' }] } });
    expect(locucionesDeGrado(grado('convertir'))).toEqual([{ texto: 'Convierte el agua en hielo.', idioma: 'es' }]);
    expect(locucionesDeGrado(grado('predecir'))).toEqual([{ texto: '¿Qué pasa si enfrías el agua?', idioma: 'es' }]);
  });

  it('las Locuciones del Grimorio incluyen las de sus Grados de Lengua', () => {
    const r = validarGrimorio(grimorioPrueba);
    if (!r.ok) throw new Error();
    const habilidades: Habilidad[] = [{ id: 'agudas', nombre: '', materia: 'lengua', efecto: '', prerrequisitos: [], grados: [clasificar, corregir] }];
    expect(locucionesDe({ ...r.grimorio, audio: undefined, habilidades } as Grimorio).map((l) => l.texto)).toEqual(['camión', 'árbol', 'El Búho duerme.']);
    const isla = { misiones: [{ habilidad: 'agudas' }], jefe: { retos: [] } } as unknown as Isla;
    expect(locucionesDeIsla(habilidades, isla)).toHaveLength(3);
    expect(locucionesDeIsla(habilidades, { misiones: [], jefe: { retos: [] } } as unknown as Isla)).toEqual([]);
  });

  it('todas las palabras y oraciones de Lengua del Grimorio tienen Locución pregrabada', () => {
    const manifiesto = JSON.parse(readFileSync(join(RAIZ, 'public/audio/locuciones/manifest.json'), 'utf8'));
    const lengua = (grimorio0 as unknown as Grimorio).habilidades.flatMap((h) => h.grados.flatMap(locucionesDeGrado));
    for (const l of lengua) expect(manifiesto.locuciones, l.texto).toHaveProperty([idLocucion(l)]);
  });

  it('el manifiesto lista exactamente las Locuciones de los Grimorios del juego, con su clip', () => {
    const manifiesto = JSON.parse(readFileSync(join(RAIZ, 'public/audio/locuciones/manifest.json'), 'utf8'));
    const ids = locucionesDe(grimorio0 as unknown as Grimorio).map(idLocucion).sort();
    expect(Object.keys(manifiesto.locuciones).sort()).toEqual(ids);
    for (const id of ids) expect(existsSync(join(RAIZ, `public/audio/locuciones/${id}.mp3`))).toBe(true);
  });
});

describe('Textos por Trozos', () => {
  const trozos: Locucion[] = [{ texto: 'Miss Bell dijo:', idioma: 'es' }, { texto: 'Welcome!', idioma: 'en' }];
  const conTrozos = (frase: unknown) => {
    const g = structuredClone(grimorio0) as unknown as Grimorio;
    const isla = g.islas.find((i) => i.rincon && i.capitulo)!;
    (isla.rincon!.estampas[0] as { frase: unknown }).frase = frase;
    (isla.capitulo!.paginas[0] as { frase: unknown }).frase = frase;
    return { g, isla: isla.id };
  };

  it('un texto es una Locución o una secuencia de Trozos; se muestra en una sola línea', () => {
    expect(listaDeTrozos({ texto: 'Hola', idioma: 'es' })).toEqual([{ texto: 'Hola', idioma: 'es' }]);
    expect(listaDeTrozos(trozos)).toBe(trozos);
    expect(textoDeTrozos(trozos)).toBe('Miss Bell dijo: Welcome!');
    expect(textoDeTrozos({ texto: ' Hola  ', idioma: 'es' })).toBe('Hola');
  });

  it('las Estampas y páginas de Capítulo aceptan frases por trozos y se recogen trozo a trozo', () => {
    const { g, isla } = conTrozos(trozos);
    const r = validarGrimorio(g);
    if (!r.ok) throw new Error(r.errores.join('; '));
    const i = r.grimorio.islas.find((x) => x.id === isla)!;
    expect(i.rincon!.estampas[0]!.frase).toEqual(trozos);
    expect(i.capitulo!.paginas[0]!.frase).toEqual(trozos);
    const ids = locucionesDe(r.grimorio).map(idLocucion);
    for (const t of trozos) expect(ids).toContain(idLocucion(t));
  });

  it.each([
    ['sin trozos', [], /frase: debe tener al menos un trozo/],
    ['un trozo sin idioma', [{ texto: 'Hi' }], /frase\[0\]\.idioma/],
  ])('rechaza una frase %s', (_, frase, error) => {
    const r = validarGrimorio(conTrozos(frase).g);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.join(' ')).toMatch(error);
  });
});

describe('EcoDelMago con Locuciones', () => {
  (globalThis as Record<string, unknown>).SpeechSynthesisUtterance ??= class {
    lang = ''; voice: unknown; onend = () => {}; onerror = () => {};
    constructor(public text: string) {}
  };
  const hello: Locucion = { texto: 'Hello, how are you?', idioma: 'en' };
  type Trozos = { text: string; lang: string; voice?: { lang: string }; onend: () => void };
  const vozCon = (voces: { lang: string; name: string }[], dichas: Trozos[]) =>
    ({ getVoices: () => voces, speak: (u: Trozos) => { dichas.push(u); u.onend(); }, cancel() {} }) as unknown as SpeechSynthesis;

  it('reproduce el clip pregrabado de la Locución si está cargado', async () => {
    const pedidos: string[] = [];
    const contexto = {
      currentTime: 0,
      destination: {},
      createBufferSource: () => {
        const f = { buffer: null, onended: () => {}, connect() {}, start: () => queueMicrotask(() => f.onended()) };
        return f;
      },
    } as unknown as AudioContext;
    const eco = new EcoDelMago(contexto, (id) => { pedidos.push(id); return { duration: 1 } as AudioBuffer; }, undefined);
    expect(await eco.decir(hello)).toBe('pregrabada');
    expect(pedidos).toEqual([fragmentoDeLocucion(hello)]);
    expect(fragmentoDeLocucion(hello)).toBe('locucion:en-hello-how-are-you-dad7f83c');
  });

  it('sin clip, habla con una voz del navegador del idioma de la Locución', async () => {
    const dichas: Trozos[] = [];
    const voz = vozCon([{ lang: 'es-ES', name: 'Jorge' }, { lang: 'en-GB', name: 'Daniel' }, { lang: 'en-US', name: 'Samantha' }], dichas);
    const eco = new EcoDelMago({} as AudioContext, () => undefined, voz);
    expect(await eco.decir(hello)).toBe('sintetica');
    expect(dichas[0]).toMatchObject({ text: 'Hello, how are you?', lang: 'en-US', voice: { lang: 'en-US' } });
  });

  it('si no hay voz de ese idioma no habla con otra: el llamador puede mostrar el texto', async () => {
    const dichas: Trozos[] = [];
    const eco = new EcoDelMago({} as AudioContext, () => undefined, vozCon([{ lang: 'es-ES', name: 'Jorge' }], dichas));
    expect(await eco.decir(hello)).toBe('sin-voz');
    expect(dichas).toEqual([]);
    expect(await new EcoDelMago({} as AudioContext, () => undefined, undefined).decir(hello)).toBe('sin-voz');
  });

  it('dice un texto por Trozos encadenando el clip de cada Trozo', async () => {
    const pedidos: string[] = [];
    const contexto = {
      currentTime: 0,
      destination: {},
      createBufferSource: () => {
        const f = { buffer: null, onended: () => {}, connect() {}, start: () => queueMicrotask(() => f.onended()) };
        return f;
      },
    } as unknown as AudioContext;
    const eco = new EcoDelMago(contexto, (id) => { pedidos.push(id); return { duration: 1 } as AudioBuffer; }, undefined);
    const trozos: Locucion[] = [{ texto: '¿Qué significa', idioma: 'es' }, hello];
    expect(await eco.decir(trozos)).toBe('pregrabada');
    expect(pedidos).toEqual(trozos.map(fragmentoDeLocucion));
  });

  it('sin clips, dice cada trozo seguido con la voz de su idioma', async () => {
    const dichas: Trozos[] = [];
    const voz = vozCon([{ lang: 'es-ES', name: 'Jorge' }, { lang: 'en-US', name: 'Samantha' }], dichas);
    const eco = new EcoDelMago({} as AudioContext, () => undefined, voz);
    expect(await eco.decir([{ texto: '¿Qué significa', idioma: 'es' }, hello])).toBe('sintetica');
    expect(dichas.map((d) => [d.text, d.lang])).toEqual([['¿Qué significa', 'es-ES'], ['Hello, how are you?', 'en-US']]);
  });
});
