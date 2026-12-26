import { describe, expect, it } from 'vitest';
import grimorio from '../src/contenido/grimorios/grimorio-0.json';

const EMOJI = /\p{Extended_Pictographic}/u;

/** Textos con emoji dentro de un valor del Grimorio, con su ruta. */
function conEmoji(valor: unknown, ruta: string): string[] {
  if (typeof valor === 'string') return EMOJI.test(valor) ? [ruta] : [];
  if (Array.isArray(valor)) return valor.flatMap((v, i) => conEmoji(v, `${ruta}[${i}]`));
  if (typeof valor === 'object' && valor !== null)
    return Object.entries(valor).flatMap(([k, v]) => (k === 'emoji' ? [`${ruta}.emoji`] : conEmoji(v, `${ruta}.${k}`)));
  return [];
}

describe('Observatorio sin emojis', () => {
  it('ningún Grado de ciencias lleva emojis: delatan la respuesta (#246)', () => {
    const ciencias = grimorio.habilidades.filter((h) => h.id.startsWith('ciencias.'));
    expect(ciencias.length).toBeGreaterThan(0);
    expect(ciencias.flatMap((h) => conEmoji(h.grados, h.id))).toEqual([]);
  });
});
