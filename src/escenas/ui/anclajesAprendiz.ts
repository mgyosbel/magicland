// Generado por scripts/arte/aprendiz.py: no editar a mano.
/** Anclajes de la cara de cada cuerpo, en píxeles del arte, relativos al origen (centro de los pies). */
export const ANCLAJES_CUERPO = {
  "chica": {
    "ancho": 352,
    "alto": 462,
    "caraX": 1.4,
    "caraArriba": -327.2,
    "caraAbajo": -250.0,
    "caraAncho": 100.4
  },
  "chico": {
    "ancho": 352,
    "alto": 461,
    "caraX": -0.4,
    "caraArriba": -315.2,
    "caraAbajo": -231.2,
    "caraAncho": 111.2
  }
} as const;

/** Origen horizontal (0–1) de cada peinado: centro de su línea superior. */
export const ANCLAJES_PELO = {
  "suelto": {
    "origenX": 0.502,
    "origenY": 0.008
  },
  "coleta": {
    "origenX": 0.483,
    "origenY": 0.201
  },
  "trenzas": {
    "origenX": 0.5,
    "origenY": 0.009
  },
  "rizos": {
    "origenX": 0.504,
    "origenY": 0.013
  }
} as const;
