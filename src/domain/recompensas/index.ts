import type { Accesorio, Materia } from '../../contenido/tipos';

export interface Tesoro {
  xp: number;
  azules: number;
  rojas: number;
  accesorios: string[];
  /** Criaturas que ya han nacido (ids). */
  criaturas?: string[];
  /** El Huevo que se está incubando (solo uno a la vez). */
  huevo?: HuevoIncubando;
}

export interface HuevoIncubando {
  isla: string;
  /** Misiones completadas desde que se compró. */
  misiones: number;
}

export const TESORO_INICIAL: Tesoro = { xp: 0, azules: 0, rojas: 0, accesorios: [] };

export const RECOMPENSA = {
  xpBase: 10,
  xpPorAcierto: 5,
  estrellasBase: 1,
  estrellasPorAcierto: 1,
  /** XP necesaria para pasar del Nivel 1 al 2; cada Nivel pide este incremento más. */
  xpPrimerNivel: 50,
} as const;

export interface Recompensa {
  xp: number;
  azules: number;
  rojas: number;
}

function noNegativo(n: number): number {
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/** Recompensa por completar una Misión; nunca negativa y nunca cero (confianza protegida). */
export function recompensaMision(materia: Materia, aciertos: number): Recompensa {
  const a = noNegativo(aciertos);
  const xp = RECOMPENSA.xpBase + RECOMPENSA.xpPorAcierto * a;
  const estrellas = RECOMPENSA.estrellasBase + RECOMPENSA.estrellasPorAcierto * a;
  return {
    xp,
    azules: materia === 'mates' ? estrellas : 0,
    rojas: materia === 'lengua' || materia === 'ciencias' ? estrellas : 0,
  };
}

export function otorgar(tesoro: Tesoro, r: Recompensa): Tesoro {
  return {
    ...tesoro,
    xp: tesoro.xp + noNegativo(r.xp),
    azules: tesoro.azules + noNegativo(r.azules),
    rojas: tesoro.rojas + noNegativo(r.rojas),
  };
}

export function completarMision(tesoro: Tesoro, materia: Materia, aciertos: number): Tesoro {
  return otorgar(tesoro, recompensaMision(materia, aciertos));
}

/** XP total necesaria para alcanzar un Nivel (Nivel 1 = 0 XP). Curva suave: 50, 150, 300, 500... */
export function xpParaNivel(nivel: number): number {
  const n = Math.max(1, Math.floor(nivel)) - 1;
  return (RECOMPENSA.xpPrimerNivel * n * (n + 1)) / 2;
}

export interface NivelAprendiz {
  nivel: number;
  xpEnNivel: number;
  xpParaSiguiente: number;
  /** Progreso hacia el siguiente Nivel, entre 0 y 1. */
  progreso: number;
}

export function nivelAprendiz(xp: number): NivelAprendiz {
  const total = noNegativo(xp);
  let nivel = 1;
  while (xpParaNivel(nivel + 1) <= total) nivel++;
  const base = xpParaNivel(nivel);
  const tramo = xpParaNivel(nivel + 1) - base;
  const xpEnNivel = total - base;
  return { nivel, xpEnNivel, xpParaSiguiente: tramo, progreso: xpEnNivel / tramo };
}

export type ResultadoCompra =
  | { ok: true; tesoro: Tesoro }
  | { ok: false; motivo: 'de-jefe' | 'ya-lo-tiene' | 'saldo-insuficiente'; mensaje: string };

/** Compra en la Tienda del Club: la única operación que resta Estrellas. */
export function comprarAccesorio(tesoro: Tesoro, accesorio: Accesorio): ResultadoCompra {
  if (!accesorio.precio) {
    return { ok: false, motivo: 'de-jefe', mensaje: 'Este Accesorio solo se gana venciendo a un Jefe.' };
  }
  if (tesoro.accesorios.includes(accesorio.id)) {
    return { ok: false, motivo: 'ya-lo-tiene', mensaje: 'Ya tienes este Accesorio.' };
  }
  const azules = noNegativo(accesorio.precio.azules ?? 0);
  const rojas = noNegativo(accesorio.precio.rojas ?? 0);
  if (tesoro.azules < azules || tesoro.rojas < rojas) {
    return { ok: false, motivo: 'saldo-insuficiente', mensaje: 'No tienes Estrellas suficientes.' };
  }
  return {
    ok: true,
    tesoro: {
      ...tesoro,
      azules: tesoro.azules - azules,
      rojas: tesoro.rojas - rojas,
      accesorios: [...tesoro.accesorios, accesorio.id],
    },
  };
}

/** Entrega el Accesorio único de un Jefe vencido; idempotente. */
export function otorgarAccesorioDeJefe(tesoro: Tesoro, accesorioId: string): Tesoro {
  if (tesoro.accesorios.includes(accesorioId)) return tesoro;
  return { ...tesoro, accesorios: [...tesoro.accesorios, accesorioId] };
}

/** Cómo se muestra un Accesorio en la Tienda del Club; nunca con mensajes negativos. */
export type EstadoEnTienda =
  | { tipo: 'comprable'; precio: number }
  | { tipo: 'faltan'; precio: number; faltan: number }
  | { tipo: 'tuyo' }
  | { tipo: 'de-jefe' };

/** Estado de un Accesorio en la Tienda del Club según el tesoro (precios solo en Estrellas Azules). */
export function estadoEnTienda(tesoro: Tesoro, accesorio: Accesorio): EstadoEnTienda {
  if (tesoro.accesorios.includes(accesorio.id)) return { tipo: 'tuyo' };
  if (!accesorio.precio) return { tipo: 'de-jefe' };
  const precio = noNegativo(accesorio.precio.azules ?? 0);
  const faltan = precio - tesoro.azules;
  return faltan > 0 ? { tipo: 'faltan', precio, faltan } : { tipo: 'comprable', precio };
}
