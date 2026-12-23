import type { Grimorio, Habilidad, Mision } from '../../contenido/tipos';
import type { Rng } from '../../mecanicas/azar';
import { registrarResultado, umbralesDe, type EventoGrado } from '../grados';
import { crearArbol, estadoDe, libroDeHechizos } from '../habilidades';
import { planificarMision, type PlanMision, type PlanReto } from '../misiones';
import type { Perfil } from '../perfil';
import { completarMision, recompensaMision, type Recompensa } from '../recompensas';

/** Intentos con pista antes de que el Cuervo Guía muestre la solución. */
export const INTENTOS_ANTES_DE_AYUDA = 3;

export interface SesionMision {
  mision: Mision;
  /** Identifica esta partida: repetir la misma Misión cuenta como otra Misión para subir de Grado. */
  partida: string;
  habilidad: Habilidad;
  plan: PlanMision;
  /** Índice del Reto en curso. */
  indice: number;
  /** Retos resueltos a la primera. */
  aciertos: number;
  eventos: EventoGrado[];
}

export interface Catalogo {
  grimorios: readonly Grimorio[];
  habilidad(id: string): Habilidad | undefined;
  grimorioDe(habilidadId: string): Grimorio | undefined;
  mision(id: string): Mision | undefined;
}

export function crearCatalogo(grimorios: readonly Grimorio[]): Catalogo {
  return {
    grimorios,
    habilidad: (id) => grimorios.flatMap((g) => g.habilidades).find((h) => h.id === id),
    grimorioDe: (id) => grimorios.find((g) => g.habilidades.some((h) => h.id === id)),
    mision: (id) => grimorios.flatMap((g) => g.islas.flatMap((i) => i.misiones)).find((m) => m.id === id),
  };
}

export type InicioMision = { ok: true; sesion: SesionMision } | { ok: false; motivo: string };

export function iniciarMision(catalogo: Catalogo, perfil: Perfil, misionId: string, rng: Rng): InicioMision {
  const mision = catalogo.mision(misionId);
  if (!mision) return { ok: false, motivo: `No existe la Misión "${misionId}"` };
  const habilidad = catalogo.habilidad(mision.habilidad);
  if (!habilidad) return { ok: false, motivo: `Falta la Habilidad "${mision.habilidad}"` };
  const arbol = crearArbol(catalogo.grimorios);
  const estado = estadoDe(arbol, perfil.habilidades, habilidad.id);
  if (estado.estado === 'sellada') return { ok: false, motivo: `La Habilidad "${habilidad.nombre}" está Sellada` };
  const dominadasRepaso = libroDeHechizos(arbol, perfil.habilidades)
    .map((id) => catalogo.habilidad(id))
    .filter((h): h is Habilidad => !!h);
  const plan = planificarMision({ habilidad, progreso: perfil.habilidades, dominadasRepaso, rng });
  const partida = `${mision.id}#${Math.floor(rng() * 36 ** 6).toString(36)}`;
  return { ok: true, sesion: { mision, partida, habilidad, plan, indice: 0, aciertos: 0, eventos: [] } };
}

export function retoActual(sesion: SesionMision): PlanReto | undefined {
  return sesion.plan.retos[sesion.indice];
}

/**
 * Registra el Reto en curso. Cuenta como acierto si se resolvió a la primera;
 * el progreso se aplica al Perfil de inmediato para guardarlo tras cada Reto.
 */
export function registrarReto(
  catalogo: Catalogo,
  perfil: Perfil,
  sesion: SesionMision,
  aLaPrimera: boolean,
): { perfil: Perfil; sesion: SesionMision; evento: EventoGrado } {
  const reto = retoActual(sesion);
  if (!reto) throw new Error('La Misión ya terminó');
  const habilidad = catalogo.habilidad(reto.habilidad);
  if (!habilidad) throw new Error(`Falta la Habilidad "${reto.habilidad}"`);
  const { progreso, evento } = registrarResultado(
    perfil.habilidades,
    habilidad,
    { habilidad: habilidad.id, grado: reto.grado, correcta: aLaPrimera, misionId: sesion.partida },
    umbralesDe(catalogo.grimorioDe(habilidad.id)),
  );
  return {
    perfil: { ...perfil, habilidades: progreso },
    sesion: {
      ...sesion,
      indice: sesion.indice + 1,
      aciertos: sesion.aciertos + (aLaPrimera ? 1 : 0),
      eventos: evento.tipo === 'ninguno' ? sesion.eventos : [...sesion.eventos, evento],
    },
    evento,
  };
}

export function misionTerminada(sesion: SesionMision): boolean {
  return sesion.indice >= sesion.plan.retos.length;
}

export function terminarMision(perfil: Perfil, sesion: SesionMision): { perfil: Perfil; recompensa: Recompensa } {
  const recompensa = recompensaMision(sesion.habilidad.materia, sesion.aciertos);
  return { perfil: { ...perfil, tesoro: completarMision(perfil.tesoro, sesion.habilidad.materia, sesion.aciertos) }, recompensa };
}
