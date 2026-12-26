import type { Grimorio, Habilidad } from '../../contenido/tipos';

/** Resultado de un Reto registrado en el progreso de una Habilidad. */
export interface ResultadoReto {
  readonly grado: number;
  readonly correcta: boolean;
  readonly misionId: string;
}

/** Progreso de una Habilidad. `grado` (por defecto 1) e `historial` son opcionales por compatibilidad. */
export interface ProgresoHabilidad {
  readonly dominada: boolean;
  /** Grado actual (empieza en 1; nunca baja). */
  readonly grado?: number;
  /** Últimos resultados de Retos, del más antiguo al más reciente (acotado). */
  readonly historial?: readonly ResultadoReto[];
  /**
   * ids de las Misiones Dominadas de esta Habilidad: donde se Dominó y las completadas después.
   * Sin él (Perfiles antiguos, Modo Familia) cuentan todas sus Misiones.
   */
  readonly dominadaEn?: readonly string[];
}

/** Progreso por id de Habilidad. Una Habilidad sin entrada no está Dominada. */
export type ProgresoHabilidades = Readonly<Record<string, ProgresoHabilidad>>;

export interface MotivoSellada {
  /** Prerrequisitos cargados que aún no están Dominados. */
  pendientes: string[];
  /** Prerrequisitos cuyo Grimorio no está cargado. */
  ausentes: string[];
}

export type EstadoHabilidad =
  | { estado: 'dominada' }
  | { estado: 'en-aprendizaje' }
  | { estado: 'sellada'; motivo: MotivoSellada };

export interface ArbolHabilidades {
  readonly habilidades: ReadonlyMap<string, Habilidad>;
  /** Ciclos de Prerrequisitos encontrados; cada uno es la lista de ids que lo forman. */
  readonly ciclos: readonly string[][];
}

/** Construye el Árbol de Habilidades global a partir de los Grimorios cargados. */
export function crearArbol(grimorios: readonly Grimorio[]): ArbolHabilidades {
  const habilidades = new Map<string, Habilidad>();
  for (const g of grimorios) for (const h of g.habilidades) if (!habilidades.has(h.id)) habilidades.set(h.id, h);
  return { habilidades, ciclos: detectarCiclos(habilidades) };
}

/** Devuelve los ciclos de Prerrequisitos (ignorando Prerrequisitos ausentes). */
export function detectarCiclos(habilidades: ReadonlyMap<string, Habilidad>): string[][] {
  const ciclos: string[][] = [];
  const color = new Map<string, 'gris' | 'negro'>();
  const pila: string[] = [];
  const visitar = (id: string): void => {
    color.set(id, 'gris');
    pila.push(id);
    for (const p of habilidades.get(id)!.prerrequisitos) {
      if (!habilidades.has(p)) continue;
      const c = color.get(p);
      if (c === 'gris') ciclos.push(pila.slice(pila.indexOf(p)));
      else if (!c) visitar(p);
    }
    pila.pop();
    color.set(id, 'negro');
  };
  for (const id of habilidades.keys()) if (!color.has(id)) visitar(id);
  return ciclos;
}

export function estaDominada(progreso: ProgresoHabilidades, id: string): boolean {
  return progreso[id]?.dominada === true;
}

export function estadoDe(arbol: ArbolHabilidades, progreso: ProgresoHabilidades, id: string): EstadoHabilidad {
  const h = arbol.habilidades.get(id);
  if (!h) throw new Error(`Habilidad desconocida: "${id}"`);
  if (estaDominada(progreso, id)) return { estado: 'dominada' };
  const ausentes = h.prerrequisitos.filter((p) => !arbol.habilidades.has(p));
  const pendientes = h.prerrequisitos.filter((p) => arbol.habilidades.has(p) && !estaDominada(progreso, p));
  if (ausentes.length || pendientes.length) return { estado: 'sellada', motivo: { pendientes, ausentes } };
  return { estado: 'en-aprendizaje' };
}

/** Estado de todas las Habilidades del Árbol. */
export function calcularEstados(arbol: ArbolHabilidades, progreso: ProgresoHabilidades): Map<string, EstadoHabilidad> {
  return new Map([...arbol.habilidades.keys()].map((id) => [id, estadoDe(arbol, progreso, id)]));
}

/** Libro de Hechizos: ids de las Habilidades Dominadas conocidas. */
export function libroDeHechizos(arbol: ArbolHabilidades, progreso: ProgresoHabilidades): string[] {
  return [...arbol.habilidades.keys()].filter((id) => estaDominada(progreso, id));
}

/**
 * Marca una Habilidad como Dominada junto con todos sus Prerrequisitos transitivos conocidos.
 * Devuelve un progreso nuevo; no existe operación inversa (Dominada es irreversible).
 */
export function marcarDominada(arbol: ArbolHabilidades, progreso: ProgresoHabilidades, id: string): ProgresoHabilidades {
  if (!arbol.habilidades.has(id)) throw new Error(`Habilidad desconocida: "${id}"`);
  const nuevo: Record<string, ProgresoHabilidad> = { ...progreso };
  const pendientes = [id];
  const vistos = new Set<string>();
  while (pendientes.length) {
    const actual = pendientes.pop()!;
    if (vistos.has(actual)) continue;
    vistos.add(actual);
    const h = arbol.habilidades.get(actual);
    if (!h) continue;
    if (!estaDominada(nuevo, actual)) nuevo[actual] = { ...nuevo[actual], dominada: true };
    pendientes.push(...h.prerrequisitos);
  }
  return nuevo;
}
