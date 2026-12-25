/**
 * Arte provisional de Accesorios y Criaturas cuya ruta no declara el Grimorio.
 * Cada entrada (ruta relativa a public/arte/) se carga desde public/arte/provisional/.
 * Al integrar el arte definitivo, se borra la entrada y el archivo provisional.
 */
export const ARTE_PROVISIONAL: ReadonlySet<string> = new Set<string>([
  // #144 Accesorios del Bosque
  'accesorios/varita-luciernaga-chica.webp',
  'accesorios/varita-luciernaga-chico.webp',
]);

/** Ruta en public/ de un archivo de arte, en provisional/ si aún no hay arte definitivo. */
export const rutaArte = (relativa: string): string =>
  ARTE_PROVISIONAL.has(relativa) ? `arte/provisional/${relativa}` : `arte/${relativa}`;
