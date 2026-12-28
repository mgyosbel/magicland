import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import { validarGrimorio, type Grimorio } from '../src/contenido';
import { idLocucion, locucionesDeGrado } from '../src/contenido/locuciones';
import { MECANICAS_DISPONIBLES as MECANICAS } from '../src/mecanicas/registro';

const RAIZ = join(import.meta.dirname, '..');
const INGLES = ['ingles.greetings', 'ingles.everyday-things', 'ingles.winter-words', 'ingles.friends-feelings'];

function grimorio(): Grimorio {
  const r = validarGrimorio(grimorio0, { mecanicas: MECANICAS });
  if (!r.ok) throw new Error(r.errores.join('\n'));
  return r.grimorio;
}

const habilidades = () => grimorio().habilidades.filter((h) => h.materia === 'ingles');

describe('Habilidades de Inglés del Grimorio 0', () => {
  it('son las cuatro de la Torre del Portal Inglés, sin prerrequisitos', () => {
    expect(habilidades().map((h) => h.id)).toEqual(INGLES);
    for (const h of habilidades()) expect(h.prerrequisitos).toEqual([]);
  });

  it('cada una tiene 3 Grados', () => {
    for (const h of habilidades()) expect(h.grados.map((g) => g.numero)).toEqual([1, 2, 3]);
  });

  it('tienen todos los Retos de la propuesta', () => {
    const cuenta = (id: string) =>
      habilidades()
        .find((h) => h.id === id)!
        .grados.map((g) => {
          const p = g.parametros as { preguntas?: unknown[]; retos?: unknown[] };
          return (p.preguntas ?? p.retos)!.length;
        });
    expect(cuenta('ingles.greetings')).toEqual([7, 6, 4]);
    expect(cuenta('ingles.everyday-things')).toEqual([6, 5, 12]);
    expect(cuenta('ingles.winter-words')).toEqual([6, 5, 12]);
    expect(cuenta('ingles.friends-feelings')).toEqual([6, 5, 4]);
  });

  it('ningún texto de Reto contiene emoji', () => {
    for (const h of habilidades()) {
      for (const g of h.grados) expect(JSON.stringify(g.parametros)).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it('los enunciados de G1 mezclan Trozos en español e inglés', () => {
    const g1 = habilidades()[0]!.grados[0]!.parametros as { preguntas: { enunciado: unknown }[] };
    expect(g1.preguntas[0]!.enunciado).toEqual([
      { texto: '¿Qué significa', idioma: 'es' },
      { texto: 'Hello?', idioma: 'en' },
    ]);
  });

  it('toda Locución en inglés tiene su clip pregrabado', () => {
    const manifest = JSON.parse(readFileSync(join(RAIZ, 'public/audio/locuciones/manifest.json'), 'utf8')) as Record<string, unknown>;
    const ingles = habilidades().flatMap((h) => h.grados.flatMap(locucionesDeGrado)).filter((l) => l.idioma === 'en');
    expect(ingles.length).toBeGreaterThan(100);
    for (const l of ingles) {
      const id = idLocucion(l);
      expect(Object.keys((manifest as { locuciones: object }).locuciones), l.texto).toContain(id);
      expect(existsSync(join(RAIZ, `public/audio/locuciones/${id}.mp3`)), l.texto).toBe(true);
    }
  });
});
