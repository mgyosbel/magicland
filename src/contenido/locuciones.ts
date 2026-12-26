import { consigna, type CasoFrioCalor, type ModoFrioCalor } from '../mecanicas/frio-calor/generador';
import type { Grado, Grimorio, Habilidad, Isla, Locucion } from './tipos';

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

const textos = (lista: unknown, campo: string): string[] =>
  Array.isArray(lista)
    ? lista.map((x) => (x as Record<string, unknown> | null)?.[campo]).filter((t): t is string => typeof t === 'string' && t.trim() !== '')
    : [];

/** El enunciado de cada pregunta de `elegir` seguido de sus opciones. */
const textosElegir = (preguntas: unknown): string[] =>
  Array.isArray(preguntas)
    ? preguntas.flatMap((q) => [...textos([q], 'enunciado'), ...textos((q as Record<string, unknown> | null)?.opciones, 'texto')])
    : [];

/** La consigna de cada caso de `frio-calor`. */
const textosFrioCalor = (modo: unknown, casos: unknown): string[] =>
  (modo === 'convertir' || modo === 'predecir') && Array.isArray(casos)
    ? casos.map((c) => consigna(modo as ModoFrioCalor, c as CasoFrioCalor))
    : [];

/**
 * Lo que el Eco del Mago lee con el botón 🔊 en un Grado: cada palabra u oración de `clasificar`,
 * cada cartel de `corregir` y cada enunciado y opción de `elegir` y cada consigna de `frio-calor`, tal como se muestran. Nunca su clasificación ni su corrección.
 */
export function locucionesDeGrado(grado: Grado): Locucion[] {
  const p = grado.parametros;
  const lista =
    grado.mecanica === 'clasificar' ? textos(p.retos, 'texto')
    : grado.mecanica === 'corregir' ? textos(p.carteles, 'oracion')
    : grado.mecanica === 'elegir' ? textosElegir(p.preguntas)
    : grado.mecanica === 'frio-calor' ? textosFrioCalor(p.modo, p.casos)
    : [];
  return lista.map((texto) => ({ texto: normalizarTexto(texto), idioma: 'es' }));
}

function sinRepetidas(locuciones: Iterable<Locucion>): Locucion[] {
  const vistas = new Map<string, Locucion>();
  for (const l of locuciones) {
    const locucion = { texto: normalizarTexto(l.texto), idioma: l.idioma };
    const id = idLocucion(locucion);
    if (!vistas.has(id)) vistas.set(id, locucion);
  }
  return [...vistas.values()];
}

/** Todas las Locuciones de un Grimorio, sin repetidas: la lista `audio`, los textos de sus Grados de Lengua las frases de sus Estampas y de sus Capítulos. */
export function locucionesDe(grimorio: Grimorio): Locucion[] {
  return sinRepetidas([
    ...(grimorio.audio ?? []),
    ...grimorio.habilidades.flatMap((h) => h.grados.flatMap(locucionesDeGrado)),
    ...grimorio.islas.flatMap((i) => i.rincon?.estampas.map((e) => e.frase) ?? []),
    ...grimorio.islas.flatMap((i) => i.capitulo?.paginas.map((p) => p.frase) ?? []),
  ]);
}

/** Locuciones de los Grados de las Habilidades que se juegan en una Isla (sus Misiones y su Jefe). */
export function locucionesDeIsla(habilidades: readonly Habilidad[], isla: Isla): Locucion[] {
  const ids = new Set([...isla.misiones.map((m) => m.habilidad), ...isla.jefe.retos.map((r) => r.habilidad)]);
  return sinRepetidas(habilidades.filter((h) => ids.has(h.id)).flatMap((h) => h.grados.flatMap(locucionesDeGrado)));
}
