import type { Grimorio, Locucion } from './tipos';

/**
 * Identificadores estables de las Locuciones. scripts/audio/generar_locuciones.py calcula
 * exactamente lo mismo en Python; tests/fixtures/ids-locuciones.json comprueba que coinciden.
 */

/** Texto canónico: Unicode NFC y espacios colapsados. Mayúsculas y puntuación se conservan (cambian la entonación). */
export function normalizarTexto(texto: string): string {
  return texto.normalize('NFC').replace(/\s+/g, ' ').trim();
}

/** FNV-1a de 32 bits sobre los bytes UTF-8, en 8 cifras hexadecimales. */
function fnv1a(texto: string): string {
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(texto)) {
    h ^= byte;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

function slug(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, 24)
    .replace(/-+$/, '');
}

/** Id del clip de una Locución, p. ej. `es-pertenecer-1b2c3d4e`. Sirve como nombre de archivo. */
export function idLocucion({ texto, idioma }: Locucion): string {
  const normal = normalizarTexto(texto);
  const legible = slug(normal);
  const hash = fnv1a(`${idioma}:${normal}`);
  return legible ? `${idioma}-${legible}-${hash}` : `${idioma}-${hash}`;
}

/** Todas las Locuciones de un Grimorio, sin repetidas. Hoy solo la lista `audio`; futuras Mecánicas añadirán más fuentes. */
export function locucionesDe(grimorio: Grimorio): Locucion[] {
  const vistas = new Map<string, Locucion>();
  for (const l of grimorio.audio ?? []) {
    const locucion = { texto: normalizarTexto(l.texto), idioma: l.idioma };
    const id = idLocucion(locucion);
    if (!vistas.has(id)) vistas.set(id, locucion);
  }
  return [...vistas.values()];
}
