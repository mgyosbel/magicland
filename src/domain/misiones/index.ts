import type { Habilidad } from '../../contenido/tipos';
import { elegir, type Rng } from '../../mecanicas/azar';
import { gradoActual, necesitaRefuerzo } from '../grados';
import type { ProgresoHabilidades } from '../habilidades';

export type TipoReto = 'calentamiento' | 'actual' | 'sonda' | 'repaso';

export interface PlanReto {
  habilidad: string;
  grado: number;
  tipo: TipoReto;
}

export interface PlanMision {
  habilidad: string;
  retos: PlanReto[];
}

/** Retos por Misión normal. */
export const RETOS_POR_MISION = 4;
export const MIN_RETOS_MISION = 3;
export const MAX_RETOS_MISION = 5;
/** Mínimo de Retos al Grado actual que un repaso debe respetar. */
export const MIN_RETOS_ACTUALES = 2;
/** Probabilidad de cambiar un Reto actual por uno de repaso. */
export const PROBABILIDAD_REPASO = 1 / 3;
/** Retos del combate contra un Jefe. */
export const RETOS_JEFE = 3;

export interface EntradaPlanificacion {
  habilidad: Habilidad;
  progreso: ProgresoHabilidades;
  /** Habilidades del Libro de Hechizos disponibles para repaso. */
  dominadasRepaso: readonly Habilidad[];
  rng: Rng;
}

const maximoGrado = (h: Habilidad) => Math.max(1, h.grados.length);

/**
 * Compone una Misión adaptativa: calentamiento(s) al Grado inferior (si existe), bloque actual
 * y sonda al final. Sin refuerzo, a veces hay un repaso: sustituye a un Reto actual si quedan al
 * menos MIN_RETOS_ACTUALES; si no, se añade como quinto Reto.
 */
export function planificarMision({ habilidad, progreso, dominadasRepaso, rng }: EntradaPlanificacion): PlanMision {
  const p = progreso[habilidad.id];
  const maximo = maximoGrado(habilidad);
  const grado = Math.min(gradoActual(p), maximo);
  const refuerzo = necesitaRefuerzo(p);
  const id = habilidad.id;
  const reto = (g: number, tipo: TipoReto): PlanReto => ({ habilidad: id, grado: g, tipo });

  const calentamientos = grado > 1 ? Array.from({ length: refuerzo ? 2 : 1 }, () => reto(grado - 1, 'calentamiento')) : [];
  const sonda = !refuerzo && grado < maximo ? [reto(grado + 1, 'sonda')] : [];
  const bloque: PlanReto[] = Array.from({ length: RETOS_POR_MISION - calentamientos.length - sonda.length }, () =>
    reto(grado, 'actual'),
  );

  const candidatas = dominadasRepaso.filter((h) => h.id !== id);
  const tiraRepaso = rng();
  if (candidatas.length > 0 && !refuerzo && tiraRepaso < PROBABILIDAD_REPASO) {
    const r = elegir(rng, candidatas);
    const repaso: PlanReto = { habilidad: r.id, grado: maximoGrado(r), tipo: 'repaso' };
    if (bloque.length > MIN_RETOS_ACTUALES) bloque[Math.floor(rng() * bloque.length)] = repaso;
    else bloque.splice(Math.floor(rng() * (bloque.length + 1)), 0, repaso);
  }
  return { habilidad: id, retos: [...calentamientos, ...bloque, ...sonda] };
}

/** Plan del combate contra un Jefe: Retos al Grado del Jefe. */
export function planificarJefe(habilidad: string, grado: number): PlanMision {
  return { habilidad, retos: Array.from({ length: RETOS_JEFE }, () => ({ habilidad, grado, tipo: 'actual' as const })) };
}
