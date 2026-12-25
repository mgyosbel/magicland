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

/** Retos de una Exploración en un Rincón Secreto. */
export const MIN_RETOS_EXPLORACION = 3;
export const MAX_RETOS_EXPLORACION = 5;

/**
 * Exploración: de 3 a 5 Retos que mezclan las Habilidades dadas (las Dominadas de la Isla) en su Grado máximo.
 * Cada Habilidad sale al menos una vez si caben.
 */
export function planificarExploracion(habilidades: readonly Habilidad[], rng: Rng): PlanMision {
  if (habilidades.length === 0) throw new Error('Una Exploración necesita alguna Habilidad Dominada');
  const cantidad = MIN_RETOS_EXPLORACION + Math.floor(rng() * (MAX_RETOS_EXPLORACION - MIN_RETOS_EXPLORACION + 1));
  const elegidas = Array.from({ length: cantidad }, (_, i) => (i < habilidades.length ? habilidades[i]! : elegir(rng, habilidades)));
  for (let i = elegidas.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [elegidas[i], elegidas[j]] = [elegidas[j]!, elegidas[i]!];
  }
  const retos = elegidas.map((h): PlanReto => ({ habilidad: h.id, grado: maximoGrado(h), tipo: 'repaso' }));
  return { habilidad: retos[retos.length - 1]!.habilidad, retos };
}

/** Plan del combate contra un Jefe: Retos al Grado del Jefe. */
export interface RetosDeJefe {
  habilidad: string;
  cantidad: number;
  grado: number;
}

/**
 * Combate contra un Jefe: alterna las Habilidades sin repetir la misma dos veces seguidas
 * y termina con la última declarada. Empieza por la que más Retos aporta (a igualdad, la más avanzada).
 */
export function planificarJefe(entradas: readonly RetosDeJefe[]): PlanMision {
  const ultima = entradas[entradas.length - 1]!;
  const quedan = entradas.map((e) => e.cantidad);
  quedan[entradas.length - 1]! -= 1;
  const total = quedan.reduce((a, b) => a + b, 0);
  const orden: number[] = [];
  for (let paso = 0; paso < total; paso++) {
    const previa = orden[orden.length - 1];
    let elegida = -1;
    quedan.forEach((q, i) => {
      if (q === 0 || i === previa) return;
      if (paso === total - 1 && i === entradas.length - 1) return;
      if (elegida === -1 || q >= quedan[elegida]!) elegida = i;
    });
    if (elegida === -1) throw new Error('No se pueden alternar los Retos del Jefe');
    quedan[elegida]! -= 1;
    orden.push(elegida);
  }
  orden.push(entradas.length - 1);
  return {
    habilidad: ultima.habilidad,
    retos: orden.map((i) => ({ habilidad: entradas[i]!.habilidad, grado: entradas[i]!.grado, tipo: 'actual' as const })),
  };
}
