import { UMBRALES_POR_DEFECTO, type Grimorio, type Habilidad, type Umbrales } from '../../contenido/tipos';
import type { ProgresoHabilidad, ProgresoHabilidades, ResultadoReto } from '../habilidades';

/** Máximo de resultados guardados por Habilidad. */
export const MAX_HISTORIAL = 20;
/** Temas a Reforzar: últimos resultados del Grado actual considerados. */
export const VENTANA_REFUERZO = 6;
/** Temas a Reforzar: Misiones distintas mínimas en esa ventana. */
export const MISIONES_MINIMAS_REFUERZO = 2;
/** Temas a Reforzar: precisión por debajo de la cual se sugiere reforzar. */
export const PRECISION_MINIMA_REFUERZO = 0.5;

export interface RegistroReto {
  habilidad: string;
  grado: number;
  correcta: boolean;
  misionId: string;
}

export type EventoGrado =
  | { tipo: 'ninguno' }
  | { tipo: 'subida'; de: number; a: number }
  | { tipo: 'dominada'; grado: number };

export interface ResultadoRegistro {
  progreso: ProgresoHabilidades;
  evento: EventoGrado;
}

export function umbralesDe(grimorio?: Pick<Grimorio, 'umbrales'>): Umbrales {
  return grimorio?.umbrales ?? UMBRALES_POR_DEFECTO;
}

export function gradoActual(p: ProgresoHabilidad | undefined): number {
  return p?.grado ?? 1;
}

function recientesDelGrado(p: ProgresoHabilidad | undefined, n: number): ResultadoReto[] {
  const g = gradoActual(p);
  return (p?.historial ?? []).filter((r) => r.grado === g).slice(-n);
}

/**
 * Registra el resultado de un Reto. Solo los resultados del Grado actual cuentan para subir.
 * Nunca baja el Grado; superar el Grado máximo marca la Habilidad como Dominada.
 */
export function registrarResultado(
  progreso: ProgresoHabilidades,
  habilidad: Habilidad,
  registro: RegistroReto,
  umbrales: Umbrales = UMBRALES_POR_DEFECTO,
): ResultadoRegistro {
  if (registro.habilidad !== habilidad.id) throw new Error(`Registro de "${registro.habilidad}" para "${habilidad.id}"`);
  const previo = progreso[habilidad.id];
  const resultado: ResultadoReto = { grado: registro.grado, correcta: registro.correcta, misionId: registro.misionId };
  const historial = [...(previo?.historial ?? []), resultado].slice(-MAX_HISTORIAL);
  let nuevo: ProgresoHabilidad = { ...previo, dominada: previo?.dominada ?? false, grado: gradoActual(previo), historial };
  let evento: EventoGrado = { tipo: 'ninguno' };

  if (!nuevo.dominada && registro.grado === nuevo.grado) {
    const ventana = recientesDelGrado(nuevo, umbrales.ventana);
    const aciertos = ventana.filter((r) => r.correcta).length;
    const misiones = new Set(ventana.map((r) => r.misionId)).size;
    if (aciertos >= umbrales.aciertos && misiones >= umbrales.misionesMinimas) {
      const de = nuevo.grado!;
      const maximo = Math.max(1, habilidad.grados.length);
      if (de >= maximo) {
        nuevo = { ...nuevo, dominada: true };
        evento = { tipo: 'dominada', grado: de };
      } else {
        nuevo = { ...nuevo, grado: de + 1 };
        evento = { tipo: 'subida', de, a: de + 1 };
      }
    }
  }
  return { progreso: { ...progreso, [habilidad.id]: nuevo }, evento };
}

/** ¿Baja precisión sostenida en el Grado actual? (No considera si la Habilidad está Sellada.) */
export function necesitaRefuerzo(p: ProgresoHabilidad | undefined): boolean {
  if (!p || p.dominada) return false;
  const ventana = recientesDelGrado(p, VENTANA_REFUERZO);
  if (new Set(ventana.map((r) => r.misionId)).size < MISIONES_MINIMAS_REFUERZO) return false;
  const aciertos = ventana.filter((r) => r.correcta).length;
  return aciertos / ventana.length < PRECISION_MINIMA_REFUERZO;
}

/** Temas a Reforzar: ids de Habilidades En Aprendizaje (no Dominadas) con baja precisión sostenida. */
export function temasAReforzar(progreso: ProgresoHabilidades, enAprendizaje?: Iterable<string>): string[] {
  const ids = enAprendizaje ? [...enAprendizaje] : Object.keys(progreso);
  return ids.filter((id) => necesitaRefuerzo(progreso[id]));
}
