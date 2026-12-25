import type { Isla, PaginaCapitulo } from '../../contenido/tipos';
import type { Tesoro } from '../recompensas';

/** «nuevo»: desbloqueado (Jefe vencido) y aún sin escuchar. */
export type EstadoCapitulo = 'ninguno' | 'bloqueado' | 'nuevo' | 'escuchado';

const jefeVencido = (tesoro: Tesoro, isla: Isla): boolean => tesoro.accesorios.includes(isla.jefe.accesorio);
const escuchado = (tesoro: Tesoro, isla: Isla): boolean => (tesoro.capitulos ?? []).includes(isla.id);

export function estadoCapitulo(tesoro: Tesoro, isla: Isla): EstadoCapitulo {
  if (!isla.capitulo) return 'ninguno';
  if (!jefeVencido(tesoro, isla)) return 'bloqueado';
  return escuchado(tesoro, isla) ? 'escuchado' : 'nuevo';
}

/** Las páginas del Capítulo de la Isla, solo si ya está desbloqueado. */
export function paginasDelCapitulo(tesoro: Tesoro, isla: Isla): PaginaCapitulo[] | undefined {
  const estado = estadoCapitulo(tesoro, isla);
  return estado === 'nuevo' || estado === 'escuchado' ? isla.capitulo!.paginas : undefined;
}

/** Apunta el Capítulo de la Isla como escuchado; idempotente. */
export function escucharCapitulo(tesoro: Tesoro, isla: Isla): Tesoro {
  if (estadoCapitulo(tesoro, isla) !== 'nuevo') return tesoro;
  return { ...tesoro, capitulos: [...(tesoro.capitulos ?? []), isla.id] };
}

/**
 * Si el Capítulo se reproduce solo tras el combate: únicamente cuando el Jefe se acaba de vencer
 * por primera vez (`accesorioGanado` es su Accesorio) y el Capítulo sigue sin escuchar.
 */
export function capituloTrasJefe(tesoro: Tesoro, isla: Isla, accesorioGanado: string | undefined): boolean {
  return accesorioGanado === isla.jefe.accesorio && estadoCapitulo(tesoro, isla) === 'nuevo';
}

export type EntradaCapitulos =
  | { tipo: 'prologo' }
  | { tipo: 'isla'; isla: string; nombreIsla: string; titulo: string; estado: Exclude<EstadoCapitulo, 'ninguno'> };

/** La sección «Capítulos» del Libro de Hechizos: el Prólogo y luego un Capítulo por Isla que lo tenga. */
export function capitulosDelLibro(tesoro: Tesoro, islas: readonly Isla[]): EntradaCapitulos[] {
  const entradas: EntradaCapitulos[] = [{ tipo: 'prologo' }];
  for (const isla of islas) {
    const estado = estadoCapitulo(tesoro, isla);
    if (estado === 'ninguno') continue;
    entradas.push({ tipo: 'isla', isla: isla.id, nombreIsla: isla.nombre, titulo: isla.capitulo!.titulo, estado });
  }
  return entradas;
}
