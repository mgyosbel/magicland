/** Nombres en español de los números de 0 a 9999 y su descomposición en fragmentos de audio pregrabados. */

const UNIDADES = [
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve',
  'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete',
  'veintiocho', 'veintinueve',
];
const DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const CENTENAS = [
  '', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos',
  'ochocientos', 'novecientos',
];

export interface Fragmento {
  id: string;
  texto: string;
}

/** Todos los fragmentos pregrabados necesarios para decir cualquier número de 0 a 9999. */
export const FRAGMENTOS: readonly Fragmento[] = [
  ...UNIDADES.map((texto, n) => ({ id: `n-${n}`, texto })),
  ...DECENAS.slice(3).map((texto, i) => ({ id: `n-${(i + 3) * 10}`, texto })),
  { id: 'y', texto: 'y' },
  { id: 'n-100', texto: 'cien' },
  { id: 'n-ciento', texto: 'ciento' },
  ...CENTENAS.slice(2).map((texto, i) => ({ id: `n-${(i + 2) * 100}`, texto })),
  { id: 'mil', texto: 'mil' },
];

const TEXTOS = new Map(FRAGMENTOS.map((f) => [f.id, f.texto]));

export function textoDeFragmento(id: string): string | undefined {
  return TEXTOS.get(id);
}

function comprobar(n: number): void {
  if (!Number.isInteger(n) || n < 0 || n > 9999) throw new Error(`número fuera de rango (0–9999): ${n}`);
}

function menorQueMil(n: number): string[] {
  const ids: string[] = [];
  const c = Math.floor(n / 100);
  const r = n % 100;
  if (c === 1) ids.push(r === 0 ? 'n-100' : 'n-ciento');
  else if (c > 1) ids.push(`n-${c * 100}`);
  if (r === 0) return ids;
  if (r < 30) ids.push(`n-${r}`);
  else {
    ids.push(`n-${Math.floor(r / 10) * 10}`);
    if (r % 10) ids.push('y', `n-${r % 10}`);
  }
  return ids;
}

/** Ids de los fragmentos que, reproducidos en orden, dicen el número. */
export function fragmentosDe(n: number): string[] {
  comprobar(n);
  if (n === 0) return ['n-0'];
  const m = Math.floor(n / 1000);
  const ids = m === 0 ? [] : m === 1 ? ['mil'] : [`n-${m}`, 'mil'];
  return [...ids, ...menorQueMil(n % 1000)];
}

/** El número escrito en palabras (p. ej. 1987 → "mil novecientos ochenta y siete"). */
export function numeroATexto(n: number): string {
  return fragmentosDe(n)
    .map((id) => TEXTOS.get(id)!)
    .join(' ');
}
