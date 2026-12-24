import type { Criatura, Isla } from '../../contenido/tipos';
import { elegir, type Rng } from '../../mecanicas/azar';
import type { Perfil } from '../perfil';
import type { Tesoro } from '../recompensas';

/** Misiones cualesquiera que hay que completar para que un Huevo eclosione. */
export const MISIONES_PARA_ECLOSIONAR = 3;

const criaturasDe = (tesoro: Tesoro): string[] => tesoro.criaturas ?? [];

/** Criaturas de la Isla que aún no han nacido. */
export function criaturasQueFaltan(tesoro: Tesoro, isla: Isla): Criatura[] {
  const tiene = new Set(criaturasDe(tesoro));
  return (isla.criaturas ?? []).filter((c) => !tiene.has(c.id));
}

/** Cómo se muestra el Huevo de una Isla en la Tienda del Club; nunca con mensajes negativos. */
export type EstadoHuevo =
  | { tipo: 'comprable'; precio: number }
  | { tipo: 'faltan'; precio: number; faltan: number }
  | { tipo: 'incubando' }
  | { tipo: 'completa' }
  | { tipo: 'sin-huevo' };

export function estadoHuevoEnTienda(tesoro: Tesoro, isla: Isla): EstadoHuevo {
  if (!isla.huevo) return { tipo: 'sin-huevo' };
  if (criaturasQueFaltan(tesoro, isla).length === 0) return { tipo: 'completa' };
  if (tesoro.huevo) return { tipo: 'incubando' };
  const precio = Math.max(0, Math.floor(isla.huevo.precio.azules ?? 0));
  const faltan = precio - tesoro.azules;
  return faltan > 0 ? { tipo: 'faltan', precio, faltan } : { tipo: 'comprable', precio };
}

export type ResultadoCompraHuevo =
  | { ok: true; tesoro: Tesoro }
  | { ok: false; motivo: Exclude<EstadoHuevo['tipo'], 'comprable'>; mensaje: string };

const MENSAJES: Record<Exclude<EstadoHuevo['tipo'], 'comprable'>, string> = {
  faltan: 'No tienes Estrellas suficientes.',
  incubando: 'Ya tienes un Huevo incubándose.',
  completa: '¡Colección completa!',
  'sin-huevo': 'Esta Isla no tiene Huevo.',
};

/** Compra el Huevo de la Isla y empieza a incubarlo. */
export function comprarHuevo(tesoro: Tesoro, isla: Isla): ResultadoCompraHuevo {
  const estado = estadoHuevoEnTienda(tesoro, isla);
  if (estado.tipo !== 'comprable') return { ok: false, motivo: estado.tipo, mensaje: MENSAJES[estado.tipo] };
  return { ok: true, tesoro: { ...tesoro, azules: tesoro.azules - estado.precio, huevo: { isla: isla.id, misiones: 0 } } };
}

export interface ResultadoIncubacion {
  perfil: Perfil;
  /** id de la Criatura que acaba de nacer. */
  nacida?: string;
}

/**
 * Cuenta una Misión completada para el Huevo en incubación. Al llegar a MISIONES_PARA_ECLOSIONAR nace una
 * Criatura que aún no tiene y pasa a acompañar al Aprendiz. Si la Isla del Huevo no está cargada, espera.
 */
export function avanzarIncubacion(perfil: Perfil, islas: readonly Isla[], rng: Rng): ResultadoIncubacion {
  const huevo = perfil.tesoro.huevo;
  if (!huevo) return { perfil };
  const misiones = Math.min(MISIONES_PARA_ECLOSIONAR, huevo.misiones + 1);
  const isla = islas.find((i) => i.id === huevo.isla);
  const posibles = isla ? criaturasQueFaltan(perfil.tesoro, isla) : [];
  if (misiones < MISIONES_PARA_ECLOSIONAR || posibles.length === 0) {
    return { perfil: { ...perfil, tesoro: { ...perfil.tesoro, huevo: { ...huevo, misiones } } } };
  }
  const nacida = elegir(rng, posibles).id;
  const { huevo: _, ...tesoro } = perfil.tesoro;
  return {
    perfil: {
      ...perfil,
      tesoro: { ...tesoro, criaturas: [...criaturasDe(perfil.tesoro), nacida] },
      aprendiz: { ...perfil.aprendiz, acompanante: nacida },
    },
    nacida,
  };
}

/** Elige la Criatura que acompaña al Aprendiz (solo una propia), o ninguna con null. */
export function elegirAcompanante(perfil: Perfil, id: string | null): Perfil {
  if (id === null) {
    const { acompanante: _, ...aprendiz } = perfil.aprendiz;
    return { ...perfil, aprendiz };
  }
  if (!criaturasDe(perfil.tesoro).includes(id)) return perfil;
  return { ...perfil, aprendiz: { ...perfil.aprendiz, acompanante: id } };
}

/** La Criatura acompañante si existe en el catálogo y es suya; los acompañantes huérfanos se ignoran. */
export function acompananteVigente(perfil: Perfil, islas: readonly Isla[]): Criatura | undefined {
  const id = perfil.aprendiz.acompanante;
  if (!id || !criaturasDe(perfil.tesoro).includes(id)) return undefined;
  return islas.flatMap((i) => i.criaturas ?? []).find((c) => c.id === id);
}
