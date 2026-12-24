import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import { FRAGMENTOS, PALABRAS, fragmentosDe, numeroATexto, textoDeFragmento } from '../src/audio/numeros';
import { EcoDelMago, SOLAPE } from '../src/audio/eco';
import { crearRng } from '../src/mecanicas/azar';
import { construir, dictado } from '../src/mecanicas/dictado/generador';
import { MECANICAS_DISPONIBLES } from '../src/mecanicas/registro';

const oido = grimorio0.habilidades.find((h) => h.id === 'mates.dictado-numeros')!;

describe('numeroATexto', () => {
  it.each([
    [0, 'cero'], [7, 'siete'], [16, 'dieciséis'], [21, 'veintiuno'], [22, 'veintidós'], [30, 'treinta'],
    [45, 'cuarenta y cinco'], [100, 'cien'], [101, 'ciento uno'], [205, 'doscientos cinco'],
    [500, 'quinientos'], [777, 'setecientos setenta y siete'], [999, 'novecientos noventa y nueve'],
    [1000, 'mil'], [1047, 'mil cuarenta y siete'], [1987, 'mil novecientos ochenta y siete'],
    [2000, 'dos mil'], [2100, 'dos mil cien'], [9999, 'nueve mil novecientos noventa y nueve'],
  ])('%i → %s', (n, texto) => expect(numeroATexto(n)).toBe(texto));

  it('rechaza números fuera de rango', () => {
    expect(() => numeroATexto(10000)).toThrow();
    expect(() => numeroATexto(-1)).toThrow();
  });
});

describe('fragmentosDe', () => {
  it('ensambla todos los números de 0 a 9999 con fragmentos conocidos', () => {
    const usados = new Set<string>();
    for (let n = 0; n <= 9999; n++) {
      const ids = fragmentosDe(n);
      ids.forEach((id) => usados.add(id));
      expect(ids.map((id) => textoDeFragmento(id)).join(' ')).toBe(numeroATexto(n));
    }
    expect([...usados].sort()).toEqual(FRAGMENTOS.map((f) => f.id).sort());
  });

  it.each([
    [7, ['n-7']], [35, ['n-35']], [99, ['n-99']], [100, ['n-100']], [101, ['n-100-sigue', 'n-1']],
    [235, ['n-200-sigue', 'n-35']], [900, ['n-900']], [999, ['n-900-sigue', 'n-99']], [1000, ['n-1000']],
    [1987, ['n-1000-sigue', 'n-900-sigue', 'n-87']], [2000, ['n-2-sigue', 'n-1000']],
    [2024, ['n-2-sigue', 'n-1000-sigue', 'n-24']], [5300, ['n-5-sigue', 'n-1000-sigue', 'n-300']],
    [9999, ['n-9-sigue', 'n-1000-sigue', 'n-900-sigue', 'n-99']],
  ])('%i → %j', (n, ids) => expect(fragmentosDe(n)).toEqual(ids));

  it('solo usa entonación de continuación cuando algo viene detrás', () => {
    for (let n = 0; n <= 9999; n++) {
      const ids = fragmentosDe(n);
      expect(ids.at(-1)).not.toMatch(/-sigue$/);
      ids.slice(0, -1).forEach((id) => expect(id).toMatch(/-sigue$/));
    }
  });

  it('usa un conjunto acotado de fragmentos: 0–99 enteros más centenas y millares', () => {
    expect(FRAGMENTOS.length).toBe(128);
    expect(new Set(FRAGMENTOS.map((f) => f.id)).size).toBe(FRAGMENTOS.length);
  });

  it('tiene un archivo MP3 pregrabado por cada fragmento del Eco del Mago', () => {
    const dir = join(import.meta.dirname, '..', 'public', 'audio', 'eco');
    const archivos = readdirSync(dir).filter((f) => f.endsWith('.mp3')).sort();
    expect(archivos).toEqual([...FRAGMENTOS, ...PALABRAS].map((f) => `${f.id}.mp3`).sort());
    for (const archivo of archivos) {
      expect(statSync(join(dir, archivo)).size).toBeGreaterThan(1000);
    }
  });
});

describe('dictado', () => {
  it('está registrado', () => expect(MECANICAS_DISPONIBLES).toContain('dictado'));

  it('lee los parámetros de todos los Grados de Oído de Mago', () => {
    for (const g of oido.grados) expect(dictado.leerParametros(g.parametros).ok).toBe(true);
  });

  it('rechaza parámetros inválidos', () => {
    expect(dictado.leerParametros({ cifrasMin: 3, cifrasMax: 2 }).ok).toBe(false);
    expect(dictado.leerParametros({ cifrasMin: 0, cifrasMax: 5 }).ok).toBe(false);
    expect(dictado.leerParametros({ cifrasMin: 1, cifrasMax: 2, conCeros: true }).ok).toBe(false);
  });

  it('genera números con las cifras pedidas y, si se pide, ceros intermedios', () => {
    for (const g of oido.grados) {
      const r = dictado.leerParametros(g.parametros);
      if (!r.ok) throw new Error();
      const p = r.parametros;
      const rng = crearRng(g.numero);
      for (let i = 0; i < 300; i++) {
        const reto = dictado.generar(p, rng);
        const s = String(reto.numero);
        expect(s.length).toBeGreaterThanOrEqual(p.cifrasMin);
        expect(s.length).toBeLessThanOrEqual(p.cifrasMax);
        expect(reto.numero).toBeGreaterThan(0);
        if (p.conCeros) expect(s.slice(1, -1)).toContain('0');
        expect(reto.texto).toBe(numeroATexto(reto.numero));
        expect(reto.fragmentos).toEqual(fragmentosDe(reto.numero));
      }
    }
  });

  it('es determinista con la misma semilla', () => {
    const p = { cifrasMin: 4, cifrasMax: 4, conCeros: false };
    expect(dictado.generar(p, crearRng(9))).toEqual(dictado.generar(p, crearRng(9)));
  });

  it('evalúa y da pistas del Cuervo Guía', () => {
    const reto = construir(1047);
    expect(dictado.evaluar(reto, { numero: 1047 })).toEqual({ correcta: true });
    expect(dictado.evaluar(reto, { numero: 147 }).pista).toMatch(/4 cifras.*cero/);
    expect(dictado.evaluar(reto, { numero: 10047 }).pista).toMatch(/Sobra/);
    expect(dictado.evaluar(reto, { numero: 1147 }).pista).toMatch(/las centenas/);
    expect(dictado.evaluar(reto, { numero: 1048 }).pista).toMatch(/las unidades\./);
    expect(dictado.evaluar(reto, { numero: null }).correcta).toBe(false);
  });
});

interface FuenteFalsa {
  buffer: { id: string; duration: number } | null;
  onended: () => void;
  inicio?: number;
  parada: boolean;
}

/** AudioContext falso: registra cuándo se programa cada fuente; `terminar()` dispara el final de la última. */
function contextoFalso(currentTime = 10) {
  const fuentes: FuenteFalsa[] = [];
  const contexto = {
    currentTime,
    destination: {},
    createBufferSource() {
      const f: FuenteFalsa & Record<string, unknown> = {
        buffer: null,
        onended: () => {},
        parada: false,
        connect() {},
        start(cuando: number) { f.inicio = cuando; },
        stop() { if (!f.parada) { f.parada = true; f.onended(); } },
      };
      fuentes.push(f);
      return f;
    },
  } as unknown as AudioContext;
  const terminar = () => fuentes.at(-1)?.onended();
  return { contexto, fuentes, terminar };
}

const clip = (id: string, duration = 0.5) => ({ id, duration }) as unknown as AudioBuffer;

describe('EcoDelMago', () => {
  it('programa los fragmentos seguidos, cada uno solapado un poco con el anterior', async () => {
    const { contexto, fuentes, terminar } = contextoFalso(10);
    const duraciones: Record<string, number> = { 'n-2-sigue': 0.3, 'n-1000-sigue': 0.25, 'n-24': 0.8 };
    const eco = new EcoDelMago(contexto, (id) => clip(id, duraciones[id]), undefined);
    const promesa = eco.decir({ texto: 'dos mil veinticuatro', fragmentos: fragmentosDe(2024) });
    await Promise.resolve();
    await Promise.resolve();
    expect(fuentes.map((f) => f.buffer?.id)).toEqual(['n-2-sigue', 'n-1000-sigue', 'n-24']);
    expect(fuentes[0]!.inicio).toBeCloseTo(10);
    expect(fuentes[1]!.inicio).toBeCloseTo(10 + 0.3 - SOLAPE);
    expect(fuentes[2]!.inicio).toBeCloseTo(10 + 0.3 + 0.25 - 2 * SOLAPE);
    terminar();
    expect(await promesa).toBe('pregrabada');
  });

  it('usa la voz sintética si falta un fragmento', async () => {
    const dichos: string[] = [];
    (globalThis as Record<string, unknown>).SpeechSynthesisUtterance ??= class {
      lang = ''; voice: unknown; onend = () => {}; onerror = () => {};
      constructor(public text: string) {}
    };
    const voz = {
      getVoices: () => [],
      speak: (u: { text: string; onend: () => void }) => { dichos.push(u.text); u.onend(); },
    } as unknown as SpeechSynthesis;
    const eco = new EcoDelMago({} as AudioContext, () => undefined, voz);
    expect(await eco.decir({ texto: 'cien', fragmentos: ['n-100'] })).toBe('sintetica');
    expect(dichos).toEqual(['cien']);
  });

  it('callar detiene todos los fragmentos programados', async () => {
    const { contexto, fuentes } = contextoFalso();
    const eco = new EcoDelMago(contexto, (id) => clip(id), undefined);
    const promesa = eco.decir({ texto: 'mil uno', fragmentos: ['n-1000-sigue', 'n-1'] });
    await Promise.resolve();
    await Promise.resolve();
    expect(fuentes).toHaveLength(2);
    eco.callar();
    await promesa;
    expect(fuentes.every((f) => f.parada)).toBe(true);
  });
});
