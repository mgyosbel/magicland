/**
 * Aviso de nueva versión: decide cuándo aplicar una versión ya descargada.
 * Durante el arranque se aplica sin más (no hay nada en curso); después, solo cuando el Aprendiz toca el aviso.
 */
export interface AvisoVersion {
  /** El service worker tiene una versión nueva esperando. */
  versionLista(): void;
  /** El juego salió de la pantalla de inicio: a partir de aquí nunca se recarga sin permiso. */
  arranqueTerminado(): void;
  hayNueva(): boolean;
  /** Escucha la llegada de una versión nueva; devuelve la función para dejar de escuchar. */
  alHaberNueva(oyente: () => void): () => void;
  aplicar(): void;
}

export function crearAvisoVersion(aplicarVersion: () => void): AvisoVersion {
  let arrancando = true;
  let nueva = false;
  const oyentes = new Set<() => void>();
  return {
    versionLista() {
      if (arrancando) return aplicarVersion();
      nueva = true;
      for (const oyente of oyentes) oyente();
    },
    arranqueTerminado() {
      arrancando = false;
    },
    hayNueva: () => nueva,
    alHaberNueva(oyente) {
      oyentes.add(oyente);
      if (nueva) oyente();
      return () => oyentes.delete(oyente);
    },
    aplicar: aplicarVersion,
  };
}
