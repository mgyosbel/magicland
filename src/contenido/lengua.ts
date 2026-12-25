/**
 * Análisis ortográfico del español para validar las listas de Lengua de un Grimorio:
 * separación silábica, sílaba tónica, diptongos/hiatos y tiempos compuestos.
 * Cubre las palabras de un vocabulario infantil (sin prefijos tipo «sub-», «des-» ante vocal).
 */

const ABIERTAS = 'aeoáéó';
const CERRADAS_ATONAS = 'iuü';
const CERRADAS_TONICAS = 'íú';
const CON_TILDE = 'áéíóú';
const INSEPARABLES = new Set(['pl', 'pr', 'bl', 'br', 'fl', 'fr', 'cl', 'cr', 'gl', 'gr', 'dr', 'tr', 'kl', 'kr']);

type Tipo = 'abierta' | 'cerrada' | 'cerradaTonica' | 'consonante';
interface Letra {
  texto: string;
  tipo: Tipo;
}

const esVocalLetra = (c: string) => ABIERTAS.includes(c) || CERRADAS_ATONAS.includes(c) || CERRADAS_TONICAS.includes(c);

/** Parte la palabra en letras fonológicas: «ch», «ll», «rr», «qu»/«gu» ante e/i cuentan como una consonante. */
function letras(palabra: string): Letra[] {
  const p = palabra.toLowerCase();
  const out: Letra[] = [];
  for (let i = 0; i < p.length; i++) {
    const c = p[i]!;
    const dos = p.slice(i, i + 2);
    const sig = p[i + 2] ?? '';
    if (dos === 'ch' || dos === 'll' || dos === 'rr' || ((dos === 'qu' || dos === 'gu') && 'eéií'.includes(sig))) {
      out.push({ texto: p.slice(i, i + 2), tipo: 'consonante' });
      i++;
      continue;
    }
    if (c === 'y') {
      // «y» es vocal al final de palabra o entre consonantes (rey, muy); si no, consonante (yate, mayo).
      const siguiente = p[i + 1];
      const vocal = siguiente === undefined || !esVocalLetra(siguiente);
      out.push({ texto: c, tipo: vocal && i > 0 ? 'cerrada' : 'consonante' });
      continue;
    }
    if (ABIERTAS.includes(c)) out.push({ texto: c, tipo: 'abierta' });
    else if (CERRADAS_ATONAS.includes(c)) out.push({ texto: c, tipo: 'cerrada' });
    else if (CERRADAS_TONICAS.includes(c)) out.push({ texto: c, tipo: 'cerradaTonica' });
    else out.push({ texto: c, tipo: 'consonante' });
  }
  return out;
}

const esVocal = (l: Letra) => l.tipo !== 'consonante';
/** Dos vocales seguidas que se separan en sílabas distintas. */
const forman_hiato = (a: Letra, b: Letra) =>
  (a.tipo === 'abierta' && b.tipo === 'abierta') ||
  (a.tipo === 'cerradaTonica' && b.tipo === 'abierta') ||
  (a.tipo === 'abierta' && b.tipo === 'cerradaTonica') ||
  (a.texto === b.texto && a.tipo === 'cerrada');

/** Separa en sílabas: «dinosaurio» → ['di', 'no', 'sau', 'rio']. */
export function silabear(palabra: string): string[] {
  const ls = letras(palabra);
  // Núcleos: grupos de vocales, partidos donde hay hiato. La «h» entre vocales no impide el diptongo (pro-hi-bir no aparece; «búho» sí es hiato).
  const silabas: Letra[][] = [];
  let actual: Letra[] = [];
  let i = 0;
  while (i < ls.length) {
    // Consonantes de ataque
    while (i < ls.length && !esVocal(ls[i]!)) actual.push(ls[i++]!);
    if (i >= ls.length) break;
    // Núcleo
    actual.push(ls[i++]!);
    while (i < ls.length && esVocal(ls[i]!) && !forman_hiato(ls[i - 1]!, ls[i]!)) actual.push(ls[i++]!);
    if (i < ls.length && esVocal(ls[i]!)) {
      silabas.push(actual);
      actual = [];
      continue;
    }
    // Consonantes hasta el siguiente núcleo
    const inicio = i;
    while (i < ls.length && !esVocal(ls[i]!)) i++;
    const grupo = ls.slice(inicio, i);
    if (i >= ls.length) {
      actual.push(...grupo);
      break;
    }
    let quedan: number;
    const ultimas = grupo.slice(-2).map((l) => l.texto).join('');
    if (grupo.length <= 1) quedan = 0;
    else if (grupo.length === 2) quedan = INSEPARABLES.has(ultimas) ? 0 : 1;
    else if (grupo.length === 3) quedan = INSEPARABLES.has(ultimas) ? 1 : 2;
    else quedan = 2;
    actual.push(...grupo.slice(0, quedan));
    silabas.push(actual);
    actual = grupo.slice(quedan);
    i = inicio + grupo.length;
  }
  if (actual.length) {
    if (actual.some(esVocal) || silabas.length === 0) silabas.push(actual);
    else silabas[silabas.length - 1]!.push(...actual);
  }
  // Recupera las mayúsculas del original.
  let pos = 0;
  return silabas.map((s) => {
    const largo = s.reduce((n, l) => n + l.texto.length, 0);
    const trozo = palabra.slice(pos, pos + largo);
    pos += largo;
    return trozo;
  });
}

/** Índice (desde 0) de la sílaba tónica. */
export function silabaTonica(palabra: string): number {
  const s = silabear(palabra);
  const conTilde = s.findIndex((x) => [...x.toLowerCase()].some((c) => CON_TILDE.includes(c)));
  if (conTilde >= 0) return conTilde;
  const ultima = palabra.toLowerCase().at(-1) ?? '';
  return 'aeiouns'.includes(ultima) ? Math.max(0, s.length - 2) : s.length - 1;
}

export type Acentuacion = 'aguda' | 'grave' | 'esdrujula' | 'sobresdrujula';

export function acentuacion(palabra: string): Acentuacion {
  const desdeElFinal = silabear(palabra).length - 1 - silabaTonica(palabra);
  return (['aguda', 'grave', 'esdrujula'] as const)[desdeElFinal] ?? 'sobresdrujula';
}

export const tieneTilde = (palabra: string) => [...palabra.toLowerCase()].some((c) => CON_TILDE.includes(c));

export interface EncuentrosVocalicos {
  diptongos: number;
  hiatos: number;
}

/** Cuenta los diptongos (o triptongos) y los hiatos de la palabra. */
export function encuentrosVocalicos(palabra: string): EncuentrosVocalicos {
  const ls = letras(palabra).filter((l) => l.texto !== 'h');
  let diptongos = 0;
  let hiatos = 0;
  for (let i = 1; i < ls.length; i++) {
    const a = ls[i - 1]!;
    const b = ls[i]!;
    if (!esVocal(a) || !esVocal(b)) continue;
    if (forman_hiato(a, b)) hiatos++;
    else if (i < 2 || !esVocal(ls[i - 2]!) || forman_hiato(ls[i - 2]!, a)) diptongos++;
  }
  return { diptongos, hiatos };
}

const FORMAS_HABER = [
  'he', 'has', 'ha', 'hemos', 'habéis', 'han',
  'había', 'habías', 'habíamos', 'habíais', 'habían',
  'hube', 'hubiste', 'hubo', 'hubimos', 'hubisteis', 'hubieron',
  'habré', 'habrás', 'habrá', 'habremos', 'habréis', 'habrán',
  'habría', 'habrías', 'habríamos', 'habríais', 'habrían',
  'haya', 'hayas', 'hayamos', 'hayáis', 'hayan',
  'hubiera', 'hubieras', 'hubiéramos', 'hubierais', 'hubieran',
];

/** ¿Usa haber + participio? («Ya he comido», «había llegado»). */
export function tieneTiempoCompuesto(oracion: string): boolean {
  const palabras = oracion.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  return palabras.some((p, i) => FORMAS_HABER.includes(p) && /(ado|ido|to|so|cho)$/.test(palabras[i + 1] ?? ''));
}
