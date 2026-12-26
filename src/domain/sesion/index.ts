import type { Estampa, Grimorio, Habilidad, Isla, Jefe, Mision } from '../../contenido/tipos';
import type { Rng } from '../../mecanicas/azar';
import { registrarResultado, umbralesDe, type EventoGrado } from '../grados';
import { crearArbol, estadoDe, libroDeHechizos } from '../habilidades';
import { planificarExploracion, planificarJefe, planificarMision, type PlanMision, type PlanReto } from '../misiones';
import { avanzarIncubacion } from '../criaturas';
import { coleccionCompleta, estadoRincon, ganarEstampa } from '../rincones';
import type { Perfil } from '../perfil';
import { completarMision, otorgarAccesorioDeJefe, recompensaMision, type Recompensa } from '../recompensas';

/** Intentos con pista antes de que el Cuervo Guía muestre la solución. */
export const INTENTOS_ANTES_DE_AYUDA = 3;
/** Retos del Jefe que hay que resolver a la primera para vencerlo, si su Grimorio no dice otra cosa. */
export const ACIERTOS_PARA_VENCER_JEFE = 5;
export const aciertosParaVencer = (jefe: Jefe): number => jefe.aciertos ?? ACIERTOS_PARA_VENCER_JEFE;
/** Retos del Desafío de Repaso. */
export const RETOS_REPASO = 5;

/** Una Exploración (en un Rincón Secreto) nunca cambia ningún Grado. */
export type TipoSesion = 'mision' | 'jefe' | 'repaso' | 'exploracion';

export interface SesionMision {
  tipo: TipoSesion;
  isla?: Isla;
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
  isla(id: string): Isla | undefined;
}

export function crearCatalogo(grimorios: readonly Grimorio[]): Catalogo {
  return {
    grimorios,
    habilidad: (id) => grimorios.flatMap((g) => g.habilidades).find((h) => h.id === id),
    grimorioDe: (id) => grimorios.find((g) => g.habilidades.some((h) => h.id === id)),
    mision: (id) => grimorios.flatMap((g) => g.islas.flatMap((i) => i.misiones)).find((m) => m.id === id),
    isla: (id) => grimorios.flatMap((g) => g.islas).find((i) => i.id === id),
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
  return { ok: true, sesion: nuevaSesion('mision', mision, habilidad, plan, rng) };
}

function nuevaSesion(tipo: TipoSesion, mision: Mision, habilidad: Habilidad, plan: PlanMision, rng: Rng, isla?: Isla): SesionMision {
  const partida = `${mision.id}#${Math.floor(rng() * 36 ** 6).toString(36)}`;
  return { tipo, ...(isla ? { isla } : {}), mision, partida, habilidad, plan, indice: 0, aciertos: 0, eventos: [] };
}

export type DisponibilidadJefe =
  | { tipo: 'abierto' }
  | { tipo: 'vencido' }
  /** Nombres de las Habilidades que aún no están Dominadas. */
  | { tipo: 'cerrado'; faltan: string[] };

/** El Jefe se abre cuando todas sus Habilidades están Dominadas; vencido, sigue vencido. */
export function disponibilidadJefe(catalogo: Catalogo, perfil: Perfil, isla: Isla): DisponibilidadJefe {
  const { jefe } = isla;
  if (perfil.tesoro.accesorios.includes(jefe.accesorio)) return { tipo: 'vencido' };
  const faltan = jefe.retos
    .filter((r) => !perfil.habilidades[r.habilidad]?.dominada)
    .map((r) => catalogo.habilidad(r.habilidad)?.nombre ?? r.habilidad);
  return faltan.length ? { tipo: 'cerrado', faltan } : { tipo: 'abierto' };
}

/** «A», «A y B», «A, B y C». */
export function enumerar(nombres: readonly string[]): string {
  return nombres.length <= 1 ? (nombres[0] ?? '') : `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}

export function iniciarJefe(catalogo: Catalogo, perfil: Perfil, islaId: string, rng: Rng): InicioMision {
  const isla = catalogo.isla(islaId);
  if (!isla) return { ok: false, motivo: `No existe la Isla "${islaId}"` };
  const entradas = [];
  for (const r of isla.jefe.retos) {
    const h = catalogo.habilidad(r.habilidad);
    if (!h) return { ok: false, motivo: `Falta la Habilidad "${r.habilidad}"` };
    entradas.push({ habilidad: h.id, cantidad: r.cantidad, grado: Math.max(...h.grados.map((g) => g.numero)) });
  }
  const d = disponibilidadJefe(catalogo, perfil, isla);
  if (d.tipo === 'cerrado') return { ok: false, motivo: `El Jefe espera a que domines ${enumerar(d.faltan)}` };
  const plan = planificarJefe(entradas);
  const habilidad = catalogo.habilidad(plan.habilidad)!;
  const mision: Mision = { id: `${isla.id}/jefe`, nombre: isla.jefe.nombre, habilidad: habilidad.id, parada: 'jefe' };
  return { ok: true, sesion: nuevaSesion('jefe', mision, habilidad, plan, rng, isla) };
}

/** Habilidades Dominadas que se entrenan en las Misiones de una Isla. */
export function dominadasDeIsla(catalogo: Catalogo, perfil: Perfil, isla: Isla): Habilidad[] {
  const ids = [...new Set(isla.misiones.map((m) => m.habilidad))];
  return ids
    .filter((id) => perfil.habilidades[id]?.dominada)
    .map((id) => catalogo.habilidad(id))
    .filter((h): h is Habilidad => !!h);
}

/** Desafío de Repaso: práctica opcional de las Habilidades ya Dominadas en la Isla, en su Grado máximo. */
export function iniciarRepaso(catalogo: Catalogo, perfil: Perfil, islaId: string, rng: Rng): InicioMision {
  const isla = catalogo.isla(islaId);
  if (!isla) return { ok: false, motivo: `No existe la Isla "${islaId}"` };
  const dominadas = dominadasDeIsla(catalogo, perfil, isla);
  const primera = dominadas[0];
  if (!primera) return { ok: false, motivo: 'Aún no has dominado ningún hechizo de esta Isla' };
  const retos: PlanReto[] = Array.from({ length: RETOS_REPASO }, (_, i) => {
    const h = dominadas[(i + Math.floor(rng() * dominadas.length)) % dominadas.length]!;
    return { habilidad: h.id, grado: h.grados.length, tipo: 'repaso' };
  });
  const mision: Mision = { id: `${isla.id}/repaso`, nombre: 'Desafío de Repaso', habilidad: primera.id, parada: 'repaso' };
  return { ok: true, sesion: nuevaSesion('repaso', mision, primera, { habilidad: primera.id, retos }, rng, isla) };
}

/** Exploración del Rincón Secreto de una Isla: práctica de sus Habilidades Dominadas que da Estampas. */
export function iniciarExploracion(catalogo: Catalogo, perfil: Perfil, islaId: string, rng: Rng): InicioMision {
  const isla = catalogo.isla(islaId);
  if (!isla) return { ok: false, motivo: `No existe la Isla "${islaId}"` };
  if (!isla.rincon || estadoRincon(perfil.tesoro, isla) !== 'abierto') return { ok: false, motivo: 'El Rincón Secreto aún está cerrado' };
  const dominadas = dominadasDeIsla(catalogo, perfil, isla);
  if (dominadas.length === 0) return { ok: false, motivo: 'Aún no has dominado ningún hechizo de esta Isla' };
  const plan = planificarExploracion(dominadas, rng);
  const habilidad = catalogo.habilidad(plan.habilidad)!;
  const mision: Mision = { id: `${isla.id}/exploracion`, nombre: isla.rincon.nombre, habilidad: habilidad.id, parada: 'repaso' };
  return { ok: true, sesion: nuevaSesion('exploracion', mision, habilidad, plan, rng, isla) };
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
  const avance = {
    indice: sesion.indice + 1,
    aciertos: sesion.aciertos + (aLaPrimera ? 1 : 0),
  };
  if (sesion.tipo === 'exploracion') return { perfil, sesion: { ...sesion, ...avance }, evento: { tipo: 'ninguno' } };
  const { progreso, evento } = registrarResultado(
    perfil.habilidades,
    habilidad,
    { habilidad: habilidad.id, grado: reto.grado, correcta: aLaPrimera, misionId: sesion.partida },
    umbralesDe(catalogo.grimorioDe(habilidad.id)),
  );
  const dominadaAqui = evento.tipo === 'dominada' && sesion.tipo === 'mision' && habilidad.id === sesion.mision.habilidad;
  const habilidades = dominadaAqui ? { ...progreso, [habilidad.id]: { ...progreso[habilidad.id]!, dominadaEn: [sesion.mision.id] } } : progreso;
  return {
    perfil: { ...perfil, habilidades },
    sesion: {
      ...sesion,
      ...avance,
      eventos: evento.tipo === 'ninguno' ? sesion.eventos : [...sesion.eventos, evento],
    },
    evento,
  };
}

/**
 * ¿Aparece Dominada esta Misión en el mapa? La Misión donde se Dominó su Habilidad y las que la comparten
 * en cuanto se completan después. Sin registro (Perfiles antiguos, Modo Familia) cuentan todas.
 */
export function misionDominada(perfil: Perfil, mision: Mision): boolean {
  const p = perfil.habilidades[mision.habilidad];
  return !!p?.dominada && (p.dominadaEn === undefined || p.dominadaEn.includes(mision.id));
}

/** Completar una Misión de una Habilidad ya Dominada la marca también como Dominada. */
function anotarMisionDominada(perfil: Perfil, sesion: SesionMision): Perfil {
  const p = perfil.habilidades[sesion.mision.habilidad];
  if (sesion.tipo !== 'mision' || !p?.dominada || !p.dominadaEn || p.dominadaEn.includes(sesion.mision.id)) return perfil;
  return { ...perfil, habilidades: { ...perfil.habilidades, [sesion.mision.habilidad]: { ...p, dominadaEn: [...p.dominadaEn, sesion.mision.id] } } };
}

export function misionTerminada(sesion: SesionMision): boolean {
  return sesion.indice >= sesion.plan.retos.length;
}

export interface FinMision {
  perfil: Perfil;
  recompensa: Recompensa;
  /** Accesorio único ganado al vencer a un Jefe. */
  accesorio?: string;
  /** Criatura que acaba de nacer del Huevo en incubación. */
  nacida?: string;
  /** Estampa ganada al completar una Exploración. */
  estampa?: Estampa;
  /** Exploración con todas las Estampas del Rincón ya ganadas. */
  coleccionCompleta?: boolean;
}

/** Cierra la Misión: recompensa, Accesorio del Jefe y, si se pasa el catálogo, un paso de incubación del Huevo. */
export function terminarMision(perfil: Perfil, sesion: SesionMision, incubacion?: { catalogo: Catalogo; rng: Rng }): FinMision {
  const recompensa = recompensaMision(sesion.habilidad.materia, sesion.aciertos);
  let tesoro = completarMision(perfil.tesoro, sesion.habilidad.materia, sesion.aciertos);
  const jefe = sesion.tipo === 'jefe' ? sesion.isla?.jefe : undefined;
  let accesorio: string | undefined;
  if (jefe && sesion.aciertos >= aciertosParaVencer(jefe) && !tesoro.accesorios.includes(jefe.accesorio)) {
    tesoro = otorgarAccesorioDeJefe(tesoro, jefe.accesorio);
    accesorio = jefe.accesorio;
  }
  let estampa: Estampa | undefined;
  let completa: boolean | undefined;
  if (sesion.tipo === 'exploracion' && sesion.isla) {
    ({ tesoro, estampa } = ganarEstampa(tesoro, sesion.isla));
    completa = !estampa && coleccionCompleta(tesoro, sesion.isla);
  }
  let fin: FinMision = {
    perfil: { ...anotarMisionDominada(perfil, sesion), tesoro },
    recompensa,
    ...(estampa ? { estampa } : {}),
    ...(completa ? { coleccionCompleta: true } : {}),
  };
  if (incubacion) {
    const r = avanzarIncubacion(fin.perfil, incubacion.catalogo.grimorios.flatMap((g) => g.islas), incubacion.rng);
    fin = { ...fin, perfil: r.perfil, ...(r.nacida ? { nacida: r.nacida } : {}) };
  }
  return accesorio ? { ...fin, accesorio } : fin;
}
