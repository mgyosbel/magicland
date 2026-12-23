// Generado por scripts/arte/aprendiz.py: no editar a mano.
/** Anclajes de la cara de cada cuerpo, en píxeles del arte, relativos al origen (centro de los pies). */
export const ANCLAJES_CUERPO = {
  "chica": {
    "ancho": 352,
    "alto": 462,
    "caraX": 1.2,
    "caraArriba": -337.2,
    "caraAbajo": -236.8,
    "caraAncho": 108.0
  },
  "chico": {
    "ancho": 352,
    "alto": 461,
    "caraX": -0.4,
    "caraArriba": -324.0,
    "caraAbajo": -213.2,
    "caraAncho": 117.6
  }
} as const;

/** Origen (0–1) de cada peinado respecto a la parte superior central de la cara y si va detrás de la cabeza. */
export const ANCLAJES_PELO = {
  "corto": {
    "origenX": 0.519,
    "origenY": 0.34,
    "detras": false
  },
  "suelto": {
    "origenX": 0.498,
    "origenY": 0.073,
    "detras": false
  },
  "coleta": {
    "origenX": 0.331,
    "origenY": 0.134,
    "detras": false
  },
  "trenzas": {
    "origenX": 0.522,
    "origenY": 0.051,
    "detras": false
  },
  "rizos": {
    "origenX": 0.463,
    "origenY": 0.092,
    "detras": true
  }
} as const;
