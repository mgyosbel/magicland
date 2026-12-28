import { consigna, type CasoFrioCalor, type ModoFrioCalor } from '../mecanicas/frio-calor/generador';
import { IDIOMAS, type Trozos, type Grado, type Grimorio, type Habilidad, type Idioma, type Isla, type Locucion } from './tipos';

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

/** Los Trozos de un texto (una Locución sola es un único Trozo), en orden. */
export const listaDeTrozos = (frase: Trozos): Locucion[] => (Array.isArray(frase) ? frase : [frase]);

/** Cómo se muestra un texto por Trozos: en una sola línea, separados por un espacio. */
export const textoDeTrozos = (frase: Trozos): string => normalizarTexto(listaDeTrozos(frase).map((t) => t.texto).join(' '));

const esTexto = (t: unknown): t is string => typeof t === 'string' && t.trim() !== '';
const idiomaDe = (x: unknown): Idioma => {
  const idioma = (x as Record<string, unknown> | null)?.idioma;
  return IDIOMAS.includes(idioma as Idioma) ? (idioma as Idioma) : 'es';
};

/** El `campo` de cada elemento, en el idioma del elemento (por defecto `es`). */
const locuciones = (lista: unknown, campo: string): Locucion[] =>
  Array.isArray(lista)
    ? lista.flatMap((x) => {
        const texto = (x as Record<string, unknown> | null)?.[campo];
        return esTexto(texto) ? [{ texto, idioma: idiomaDe(x) }] : [];
      })
    : [];

/** El enunciado de cada pregunta de `elegir` (trozo a trozo si es mixto) seguido de sus opciones. */
const locucionesElegir = (preguntas: unknown): Locucion[] =>
  Array.isArray(preguntas)
    ? preguntas.flatMap((q) => {
        const enunciado = (q as Record<string, unknown> | null)?.enunciado;
        return [
          ...(Array.isArray(enunciado) ? locuciones(enunciado, 'texto') : locuciones([q], 'enunciado')),
          ...locuciones((q as Record<string, unknown> | null)?.opciones, 'texto'),
        ];
      })
    : [];

/** La consigna de cada caso de `frio-calor`. */
const locucionesFrioCalor = (modo: unknown, casos: unknown): Locucion[] =>
  (modo === 'convertir' || modo === 'predecir') && Array.isArray(casos)
    ? casos.map((c) => ({ texto: consigna(modo as ModoFrioCalor, c as CasoFrioCalor), idioma: 'es' }))
    : [];

/**
 * Lo que el Eco del Mago lee con el botón 🔊 en un Grado: cada palabra u oración de `clasificar`,
 * cada cartel de `corregir`, cada enunciado (trozo a trozo) y opción de `elegir` y cada consigna de `frio-calor`, tal como se muestran
 * y en su idioma (`es` si no lo dice). Nunca su clasificación ni su corrección.
 */
export function locucionesDeGrado(grado: Grado): Locucion[] {
  const p = grado.parametros;
  const lista =
    grado.mecanica === 'clasificar' ? locuciones(p.retos, 'texto')
    : grado.mecanica === 'corregir' ? locuciones(p.carteles, 'oracion').map((l) => ({ ...l, idioma: 'es' as const }))
    : grado.mecanica === 'elegir' ? locucionesElegir(p.preguntas)
    : grado.mecanica === 'frio-calor' ? locucionesFrioCalor(p.modo, p.casos)
    : [];
  return lista.map(({ texto, idioma }) => ({ texto: normalizarTexto(texto), idioma }));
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

/** Todas las Locuciones de un Grimorio, sin repetidas: la lista `audio`, los textos de sus Grados y los trozos de las frases de sus Estampas y de sus Capítulos. */
export function locucionesDe(grimorio: Grimorio): Locucion[] {
  return sinRepetidas([
    ...(grimorio.audio ?? []),
    ...grimorio.habilidades.flatMap((h) => h.grados.flatMap(locucionesDeGrado)),
    ...grimorio.islas.flatMap((i) => i.rincon?.estampas.flatMap((e) => listaDeTrozos(e.frase)) ?? []),
    ...grimorio.islas.flatMap((i) => i.capitulo?.paginas.flatMap((p) => listaDeTrozos(p.frase)) ?? []),
  ]);
}

/** Locuciones de los Grados de las Habilidades que se juegan en una Isla (sus Misiones y su Jefe). */
export function locucionesDeIsla(habilidades: readonly Habilidad[], isla: Isla): Locucion[] {
  const ids = new Set([...isla.misiones.map((m) => m.habilidad), ...isla.jefe.retos.map((r) => r.habilidad)]);
  return sinRepetidas(habilidades.filter((h) => ids.has(h.id)).flatMap((h) => h.grados.flatMap(locucionesDeGrado)));
}
