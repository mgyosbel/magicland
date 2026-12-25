import type { Partida } from '../partida';

/**
 * El Modo Familia trabaja sobre el Perfil elegido en su selector (lo deja activo en la Partida), pero al cerrarse
 * devuelve el juego al Perfil que estaba jugando, salvo que lo hayan borrado.
 */
export function recordarPerfilActivo(partida: Partida): () => Promise<boolean> {
  const original = partida.perfil.id;
  /** Devuelve true si el Perfil activo ya no es el del principio (lo borraron). */
  return async () => {
    if (partida.perfil.id !== original) await partida.elegirPerfil(original);
    return partida.perfil.id !== original;
  };
}
