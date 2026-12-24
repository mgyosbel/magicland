/**
 * Nombres en español de los números de 0 a 9999 y su descomposición en fragmentos de audio pregrabados.
 *
 * Los números de 0 a 99 se graban enteros. Centenas y millares se graban como piezas con dos
 * entonaciones: final (`n-300`, cierra el número) y de continuación (`n-300-sigue`, algo viene detrás).
 */

const MENORES_DE_CIEN = [
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve',
  'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete',
  'veintiocho', 'veintinueve',
];
const DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
for (let n = 30; n < 100; n++) {
  const d = DECENAS[Math.floor(n / 10)];
  MENORES_DE_CIEN.push(n % 10 === 0 ? d! : `${d} y ${MENORES_DE_CIEN[n % 10]}`);
}
const CENTENAS = [
  '', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos',
  'ochocientos', 'novecientos',
];

export type Entonacion = 'final' | 'sigue';

export interface Fragmento {
  id: string;
  texto: string;
  entonacion: Entonacion;
}

const fragmento = (n: number, texto: string, entonacion: Entonacion): Fragmento => ({
  id: entonacion === 'sigue' ? `n-${n}-sigue` : `n-${n}`,
  texto,
  entonacion,
});

/** Todos los fragmentos pregrabados necesarios para decir cualquier número de 0 a 9999. */
export const FRAGMENTOS: readonly Fragmento[] = [
  ...MENORES_DE_CIEN.map((texto, n) => fragmento(n, texto, 'final')),
  fragmento(100, 'cien', 'final'),
  fragmento(100, 'ciento', 'sigue'),
  ...CENTENAS.slice(2).flatMap((texto, i) => [fragmento((i + 2) * 100, texto, 'final'), fragmento((i + 2) * 100, texto, 'sigue')]),
  fragmento(1000, 'mil', 'final'),
  fragmento(1000, 'mil', 'sigue'),
  ...MENORES_DE_CIEN.slice(2, 10).map((texto, i) => fragmento(i + 2, texto, 'sigue')),
];

/** Palabras sueltas que el Eco del Mago encadena con los números (p. ej. "tres por siete, ¿cuántas son?"). */
export const PALABRAS: readonly Fragmento[] = [
  { id: 'p-por', texto: 'por', entonacion: 'sigue' },
  { id: 'p-cuantas-son', texto: '¿cuántas son?', entonacion: 'final' },
];

const TEXTOS = new Map([...FRAGMENTOS, ...PALABRAS].map((f) => [f.id, f.texto]));

export function textoDeFragmento(id: string): string | undefined {
  return TEXTOS.get(id);
}

function comprobar(n: number): void {
  if (!Number.isInteger(n) || n < 0 || n > 9999) throw new Error(`número fuera de rango (0–9999): ${n}`);
}

/** Ids de los fragmentos que, reproducidos en orden, dicen el número. */
export function fragmentosDe(n: number): string[] {
  comprobar(n);
  if (n < 100) return [`n-${n}`];
  const ids: string[] = [];
  const millares = Math.floor(n / 1000);
  const centenas = Math.floor((n % 1000) / 100);
  const resto = n % 100;
  if (millares > 1) ids.push(`n-${millares}-sigue`);
  if (millares > 0) ids.push(n % 1000 === 0 ? 'n-1000' : 'n-1000-sigue');
  if (centenas > 0) ids.push(resto === 0 ? `n-${centenas * 100}` : `n-${centenas * 100}-sigue`);
  if (resto > 0) ids.push(`n-${resto}`);
  return ids;
}

/** El número escrito en palabras (p. ej. 1987 → "mil novecientos ochenta y siete"). */
export function numeroATexto(n: number): string {
  return fragmentosDe(n)
    .map((id) => TEXTOS.get(id)!)
    .join(' ');
}
