export type Materia = 'mates' | 'lengua' | 'ciencias' | 'ingles';
export const MATERIAS: readonly Materia[] = ['mates', 'lengua', 'ciencias', 'ingles'];

export type Idioma = 'es' | 'en';
export const IDIOMAS: readonly Idioma[] = ['es', 'en'];

/** Texto que el juego dice en voz alta en un idioma (pregrabado si existe, si no con la voz del navegador). */
export interface Locucion {
  texto: string;
  idioma: Idioma;
}

/**
 * Texto que el Eco del Mago dice de una vez: una Locución o una secuencia de Trozos (cada uno una Locución
 * con su idioma, p. ej. «¿Qué significa» + «Hello?») que se muestra en una sola línea y se dice seguida.
 */
export type Trozos = Locucion | Locucion[];

export type Ranura = 'varita' | 'sombrero' | 'capa' | 'bicicleta';
export const RANURAS: readonly Ranura[] = ['varita', 'sombrero', 'capa', 'bicicleta'];

/** Tipo de lugar del camino de una Isla donde se colocan sus Misiones. */
export interface Parada {
  id: string;
  /** Archivo en public/arte. */
  arte: string;
  /** Altura en píxeles del sprite sobre el fondo. */
  altura: number;
  /** Se voltea para mirar hacia el centro cuando está en la mitad derecha. */
  orientable?: boolean;
}

/** Configuración de una Mecánica del motor para un Grado. */
export interface Grado {
  numero: number;
  descripcion: string;
  mecanica: string;
  parametros: Record<string, unknown>;
}

export interface Habilidad {
  id: string;
  nombre: string;
  materia: Materia;
  efecto: string;
  pasiva?: boolean;
  prerrequisitos: string[];
  grados: Grado[];
}

/** Posición relativa (0–1) sobre el fondo de la Isla. */
export interface Posicion {
  x: number;
  y: number;
}

export const POSICION_REPASO: Posicion = { x: 0.82, y: 0.3 };

/** Dónde se dibuja el Desafío de Repaso de la Isla. */
export function posicionRepaso(isla: Pick<Isla, 'repaso'>): Posicion {
  return isla.repaso?.posicion ?? POSICION_REPASO;
}

export interface Mision {
  id: string;
  nombre: string;
  habilidad: string;
  /** Id de una Parada de su Isla. */
  parada: string;
  posicion?: Posicion;
  /** Desplazamiento en píxeles (sobre 1920×1080) de la etiqueta respecto a su sitio, para que no pise otras Paradas. */
  etiqueta?: DesplazamientoEtiqueta;
}

export interface DesplazamientoEtiqueta {
  x: number;
  y: number;
}

/** Desplazamiento máximo (en píxeles, por eje) de la etiqueta de una Misión. */
export const DESPLAZAMIENTO_ETIQUETA_MAX = 300;

/** Cuántos Retos aporta una Habilidad al combate del Jefe (siempre en su Grado máximo). */
export interface RetosJefe {
  habilidad: string;
  cantidad: number;
}

export interface Jefe {
  nombre: string;
  /** En el orden del Grimorio; la última cierra el combate. */
  retos: RetosJefe[];
  /** Aciertos a la primera para vencerlo (por defecto, ACIERTOS_PARA_VENCER_JEFE). */
  aciertos?: number;
  accesorio: string;
  /** Archivo en public/arte de la puerta del Jefe (se ve durante el combate). */
  arte: string;
  /** Si se da, también se dibuja sobre el mapa de la Isla con esta altura en píxeles; si no, ya está pintada en el fondo. */
  altura?: number;
  posicion?: Posicion;
}

export interface Isla {
  id: string;
  nombre: string;
  /** `fondo`: archivo en public/arte. */
  tema: { colorPrincipal: string; colorAcento: string; fondo: string };
  /** Lo que dice el Cuervo Guía al llegar si queda algo por jugar. */
  bienvenida: string;
  paradas: Parada[];
  misiones: Mision[];
  jefe: Jefe;
  /** Compañeros coleccionables de la Isla; salen de su Huevo. */
  criaturas?: Criatura[];
  huevo?: Huevo;
  /** Desafío de Repaso sobre el mapa (por defecto, POSICION_REPASO). */
  repaso?: { posicion: Posicion };
  /** Rincón Secreto de la Isla: aparece sellado tras vencer al Jefe. */
  rincon?: Rincon;
  /** Historia narrada de la Isla: se escucha al vencer a su Jefe por primera vez. */
  capitulo?: Capitulo;
}

export interface Capitulo {
  titulo: string;
  paginas: PaginaCapitulo[];
}

export interface PaginaCapitulo {
  /** Archivo en public/arte. */
  arte: string;
  frase: Trozos;
}

/** Lugar oculto en el mapa de una Isla, abierto con una Llave Mágica, donde se ganan Estampas. */
export interface Rincon {
  id: string;
  nombre: string;
  /** Archivos en public/arte: con candado y ya abierto. */
  arte: { sellado: string; abierto: string };
  posicion: Posicion;
  llave: LlaveMagica;
  /** En el orden en que se ganan; sus frases cuentan la historia del Rincón. */
  estampas: Estampa[];
}

/** Se compra en la Tienda del Club tras vencer al Jefe de la Isla. */
export interface LlaveMagica {
  precio: Precio;
  /** Archivo en public/arte. */
  arte: string;
}

export interface Estampa {
  id: string;
  /** Archivo en public/arte. */
  arte: string;
  frase: Trozos;
}

export interface Criatura {
  id: string;
  nombre: string;
}

/** Se compra en la Tienda del Club y eclosiona en una Criatura de su Isla. */
export interface Huevo {
  nombre: string;
  precio: Precio;
}

export interface Precio {
  azules?: number;
  rojas?: number;
  verdes?: number;
  doradas?: number;
}

/** Sin precio: solo se obtiene venciendo a un Jefe. */
export interface Accesorio {
  id: string;
  nombre: string;
  ranura: Ranura;
  precio?: Precio;
}

export interface Umbrales {
  /** Aciertos necesarios dentro de la ventana para subir de Grado. */
  aciertos: number;
  /** Últimos Retos del Grado actual que se consideran. */
  ventana: number;
  /** Misiones distintas en las que deben repartirse esos Retos. */
  misionesMinimas: number;
}

export const UMBRALES_POR_DEFECTO: Umbrales = { aciertos: 4, ventana: 5, misionesMinimas: 2 };

export interface Grimorio {
  id: string;
  nombre: string;
  version: number;
  umbrales?: Umbrales;
  habilidades: Habilidad[];
  islas: Isla[];
  accesorios: Accesorio[];
  /** Locuciones que se pregraban al construir el juego. */
  audio?: Locucion[];
}
