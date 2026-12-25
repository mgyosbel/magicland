/** Reparte una lista en páginas de `porPagina` elementos; siempre devuelve al menos una página. */
export function paginar<T>(lista: readonly T[], porPagina: number): T[][] {
  if (porPagina < 1) throw new Error('porPagina debe ser al menos 1');
  const paginas: T[][] = [];
  for (let i = 0; i < lista.length; i += porPagina) paginas.push(lista.slice(i, i + porPagina));
  return paginas.length > 0 ? paginas : [[]];
}

/** Ajusta un índice de página para que quede dentro de [0, total - 1]. */
export function acotarPagina(pagina: number, total: number): number {
  return Math.min(Math.max(0, Math.trunc(pagina) || 0), Math.max(0, total - 1));
}

/** La página (de `porPagina` elementos) donde está el primer elemento que cumple `es`; 0 si ninguno. */
export function paginaDe<T>(lista: readonly T[], porPagina: number, es: (x: T) => boolean): number {
  const i = lista.findIndex(es);
  return i < 0 ? 0 : Math.floor(i / porPagina);
}
