import type { Estampa, Isla } from '../../contenido/tipos';
import { costeEnTienda, pagar, type CosteEnTienda, type Tesoro } from '../recompensas';

/** Un Rincón Secreto no se ve antes de vencer al Jefe; luego está sellado hasta usar su Llave Mágica, y abierto para siempre. */
export type EstadoRincon = 'oculto' | 'sellado' | 'abierto';

const jefeVencido = (tesoro: Tesoro, isla: Isla): boolean => tesoro.accesorios.includes(isla.jefe.accesorio);
const tieneLlave = (tesoro: Tesoro, rinconId: string): boolean => (tesoro.llaves ?? []).includes(rinconId);

export function estadoRincon(tesoro: Tesoro, isla: Isla): EstadoRincon {
  if (!isla.rincon) return 'oculto';
  if (tieneLlave(tesoro, isla.rincon.id)) return 'abierto';
  return jefeVencido(tesoro, isla) ? 'sellado' : 'oculto';
}

/** Cómo se muestra la Llave Mágica de una Isla en la Tienda del Club: oculta antes del Jefe, «tuya» una vez comprada. */
export type EstadoLlave = CosteEnTienda | { tipo: 'oculta' } | { tipo: 'tuya' };

export function estadoLlaveEnTienda(tesoro: Tesoro, isla: Isla): EstadoLlave {
  const estado = estadoRincon(tesoro, isla);
  if (estado === 'abierto') return { tipo: 'tuya' };
  if (estado === 'oculto') return { tipo: 'oculta' };
  return costeEnTienda(tesoro, isla.rincon!.llave.precio);
}

export type ResultadoCompraLlave =
  | { ok: true; tesoro: Tesoro }
  | { ok: false; motivo: Exclude<EstadoLlave['tipo'], 'comprable'>; mensaje: string };

const MENSAJES: Record<Exclude<EstadoLlave['tipo'], 'comprable'>, string> = {
  faltan: 'No tienes Estrellas suficientes.',
  oculta: 'Esta Llave aún no está en la Tienda.',
  tuya: 'Ya tienes esta Llave.',
};

/** Compra la Llave Mágica de la Isla: su Rincón Secreto queda abierto para siempre. */
export function comprarLlave(tesoro: Tesoro, isla: Isla): ResultadoCompraLlave {
  const estado = estadoLlaveEnTienda(tesoro, isla);
  if (estado.tipo !== 'comprable') return { ok: false, motivo: estado.tipo, mensaje: MENSAJES[estado.tipo] };
  return { ok: true, tesoro: { ...pagar(tesoro, estado), llaves: [...(tesoro.llaves ?? []), isla.rincon!.id] } };
}

const idsGanados = (tesoro: Tesoro, isla: Isla): string[] => (isla.rincon ? (tesoro.estampas?.[isla.rincon.id] ?? []) : []);

/** Estampas del Rincón de la Isla ya ganadas, en el orden del Grimorio. */
export function estampasGanadas(tesoro: Tesoro, isla: Isla): Estampa[] {
  const ganadas = new Set(idsGanados(tesoro, isla));
  return (isla.rincon?.estampas ?? []).filter((e) => ganadas.has(e.id));
}

/** La próxima Estampa que dará una Exploración, o ninguna si el Rincón no está abierto o la colección está completa. */
export function siguienteEstampa(tesoro: Tesoro, isla: Isla): Estampa | undefined {
  if (estadoRincon(tesoro, isla) !== 'abierto') return undefined;
  const ganadas = new Set(idsGanados(tesoro, isla));
  return isla.rincon!.estampas.find((e) => !ganadas.has(e.id));
}

export function coleccionCompleta(tesoro: Tesoro, isla: Isla): boolean {
  return estadoRincon(tesoro, isla) === 'abierto' && siguienteEstampa(tesoro, isla) === undefined;
}

export interface ResultadoEstampa {
  tesoro: Tesoro;
  /** La Estampa recién ganada; ninguna con la colección completa. */
  estampa?: Estampa;
}

/** Da la siguiente Estampa del Rincón (al completar una Exploración); nunca repite. */
export function ganarEstampa(tesoro: Tesoro, isla: Isla): ResultadoEstampa {
  const estampa = siguienteEstampa(tesoro, isla);
  if (!estampa) return { tesoro };
  const id = isla.rincon!.id;
  return { tesoro: { ...tesoro, estampas: { ...tesoro.estampas, [id]: [...idsGanados(tesoro, isla), estampa.id] } }, estampa };
}

export interface ColeccionRincon {
  /** Todas las Estampas del Rincón en el orden del Grimorio. */
  estampas: { estampa: Estampa; ganada: boolean }[];
  ganadas: number;
  completa: boolean;
}

/** Lo que muestra la pantalla del Rincón: sus Estampas ganadas y por ganar. */
export function coleccionDelRincon(tesoro: Tesoro, isla: Isla): ColeccionRincon {
  const ganadas = new Set(idsGanados(tesoro, isla));
  const estampas = (isla.rincon?.estampas ?? []).map((estampa) => ({ estampa, ganada: ganadas.has(estampa.id) }));
  const n = estampas.filter((e) => e.ganada).length;
  return { estampas, ganadas: n, completa: estampas.length > 0 && n === estampas.length };
}

export interface PaginaAlbum extends ColeccionRincon {
  isla: Isla;
  rincon: NonNullable<Isla['rincon']>;
  /** La Llave Mágica del Rincón ya es del Aprendiz (recuerdo «abierta»). */
  llave: boolean;
}

/** El Álbum del Baúl: cada Rincón Secreto del catálogo con sus Estampas (y huecos) y su Llave Mágica. */
export function albumDeRincones(tesoro: Tesoro, islas: readonly Isla[]): PaginaAlbum[] {
  return islas
    .filter((isla) => isla.rincon)
    .map((isla) => ({ isla, rincon: isla.rincon!, llave: tieneLlave(tesoro, isla.rincon!.id), ...coleccionDelRincon(tesoro, isla) }));
}

/** La historia de un Rincón con la colección completa: sus Estampas en orden; ninguna si aún faltan. */
export function historiaDelRincon(tesoro: Tesoro, isla: Isla): Estampa[] | undefined {
  const coleccion = coleccionDelRincon(tesoro, isla);
  return coleccion.completa ? coleccion.estampas.map((e) => e.estampa) : undefined;
}
