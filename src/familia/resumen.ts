import type { Grimorio } from '../contenido/tipos';
import { gradoActual, temasAReforzar } from '../domain/grados';
import { calcularEstados, crearArbol, type ProgresoHabilidades } from '../domain/habilidades';

export type EstadoLegible = 'Sellada' | 'En Aprendizaje' | 'Dominada';

export interface ResumenHabilidad {
  id: string;
  nombre: string;
  grimorio: string;
  estado: EstadoLegible;
  /** Grado actual y total, p. ej. 2 de 4. */
  grado: number;
  totalGrados: number;
  descripcionGrado: string;
  /** Aciertos y total de los resultados recientes (todos los Grados). */
  aciertos: number;
  intentos: number;
  /** Nombres de los Prerrequisitos que la mantienen Sellada. */
  faltan: string[];
  reforzar: boolean;
}

/** Resultados recientes considerados para la precisión mostrada a la familia. */
export const RECIENTES = 10;

/** Resumen de progreso por Habilidad para el Modo Familia. */
export function resumirProgreso(grimorios: readonly Grimorio[], progreso: ProgresoHabilidades): ResumenHabilidad[] {
  const arbol = crearArbol(grimorios);
  const estados = calcularEstados(arbol, progreso);
  const enAprendizaje = [...estados].filter(([, e]) => e.estado === 'en-aprendizaje').map(([id]) => id);
  const reforzar = new Set(temasAReforzar(progreso, enAprendizaje));
  const nombre = (id: string) => arbol.habilidades.get(id)?.nombre ?? id;
  return grimorios.flatMap((g) =>
    g.habilidades
      .filter((h) => arbol.habilidades.get(h.id) === h)
      .map((h) => {
        const p = progreso[h.id];
        const e = estados.get(h.id)!;
        const totalGrados = Math.max(1, h.grados.length);
        const grado = Math.min(gradoActual(p), totalGrados);
        const recientes = (p?.historial ?? []).slice(-RECIENTES);
        return {
          id: h.id,
          nombre: h.nombre,
          grimorio: g.nombre,
          estado: e.estado === 'dominada' ? 'Dominada' : e.estado === 'sellada' ? 'Sellada' : 'En Aprendizaje',
          grado,
          totalGrados,
          descripcionGrado: h.grados.find((x) => x.numero === grado)?.descripcion ?? '',
          aciertos: recientes.filter((r) => r.correcta).length,
          intentos: recientes.length,
          faltan: e.estado === 'sellada' ? [...e.motivo.pendientes, ...e.motivo.ausentes].map(nombre) : [],
          reforzar: reforzar.has(h.id),
        } satisfies ResumenHabilidad;
      }),
  );
}
