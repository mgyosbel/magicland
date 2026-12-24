import type { Grimorio, Isla } from '../../contenido';

export interface Punto {
  x: number;
  y: number;
}

export interface IslaEnMapa {
  isla: Isla;
  /** Posición normalizada (0–1) en el mapa del Archipiélago. */
  posicion: Punto;
}

/** Huecos del fondo del Archipiélago donde se dibuja cada Isla, en orden. */
export const HUECOS: readonly Punto[] = [
  { x: 0.15, y: 0.55 },
  { x: 0.4, y: 0.5 },
  { x: 0.65, y: 0.56 },
  { x: 0.87, y: 0.52 },
];

/** Parada de la Tienda del Club: un hueco libre entre las nubes, abajo a la derecha. */
export const PARADA_TIENDA: Punto = { x: 0.7, y: 0.84 };

/** Islas de los Grimorios activos, cada una en un hueco del mapa (si sobran, en una fila inferior). */
export function islasDelArchipielago(grimorios: readonly Grimorio[], huecos: readonly Punto[] = HUECOS): IslaEnMapa[] {
  const islas = grimorios.flatMap((g) => g.islas);
  return islas.map((isla, i) => {
    const hueco = huecos[i];
    if (hueco) return { isla, posicion: hueco };
    const resto = i - huecos.length;
    return { isla, posicion: { x: 0.12 + (resto % 5) * 0.19, y: 0.85 } };
  });
}

/** Punto del vuelo de la Bicicleta Voladora en el instante t (0–1): un arco que sube `altura` en el centro. */
export function puntoDeVuelo(origen: Punto, destino: Punto, t: number, altura: number): Punto {
  const k = Math.min(1, Math.max(0, t));
  return {
    x: origen.x + (destino.x - origen.x) * k,
    y: origen.y + (destino.y - origen.y) * k - Math.sin(k * Math.PI) * altura,
  };
}
