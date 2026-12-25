import type { Partida } from '../partida';

/**
 * El Modo Familia trabaja sobre el Perfil elegido en su selector (lo deja activo en la Partida), pero al cerrarse
 * devuelve el juego al Perfil que estaba jugando, salvo que lo hayan borrado.
 */
export function recordarPerfilActivo(partida: Partida): () => Promise<void> {
  const original = partida.perfil.id;
  return async () => {
    if (partida.perfil.id === original) return;
    await partida.elegirPerfil(original);
  };
}
