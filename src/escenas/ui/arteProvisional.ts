/**
 * Arte provisional de Accesorios y Criaturas cuya ruta no declara el Grimorio.
 * Cada entrada (ruta relativa a public/arte/) se carga desde public/arte/provisional/.
 * Al integrar el arte definitivo, se borra la entrada y el archivo provisional.
 */
export const ARTE_PROVISIONAL: ReadonlySet<string> = new Set<string>([
  'accesorios/capa-reloj-helado-chica.webp',
  'accesorios/capa-reloj-helado-chico.webp',
  'accesorios/varita-telescopio-chica.webp',
  'accesorios/varita-telescopio-chico.webp',
  'accesorios/sombrero-astronomo-chica.webp',
  'accesorios/sombrero-astronomo-chico.webp',
  'accesorios/sombrero-astronomo-ala-chica.webp',
  'accesorios/sombrero-astronomo-ala-chico.webp',
  'accesorios/capa-planetas-chica.webp',
  'accesorios/capa-planetas-chico.webp',
  'accesorios/cometa-bicicleta.webp',
  'criaturas/cria-pinguino.webp',
  'criaturas/cria-oso-polar.webp',
  'criaturas/cria-escorpion.webp',
  'criaturas/cria-marciano.webp',
  'criaturas/huevo-observatorio.webp',
  'criaturas/huevo-observatorio-agrietado.webp',
]);

/** Ruta en public/ de un archivo de arte, en provisional/ si aún no hay arte definitivo. */
export const rutaArte = (relativa: string): string =>
  ARTE_PROVISIONAL.has(relativa) ? `arte/provisional/${relativa}` : `arte/${relativa}`;
