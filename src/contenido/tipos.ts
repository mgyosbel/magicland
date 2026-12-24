export type Materia = 'mates' | 'lengua' | 'ciencias' | 'ingles';
export const MATERIAS: readonly Materia[] = ['mates', 'lengua', 'ciencias', 'ingles'];

export type Idioma = 'es' | 'en';
export const IDIOMAS: readonly Idioma[] = ['es', 'en'];

/** Texto que el juego dice en voz alta en un idioma (pregrabado si existe, si no con la voz del navegador). */
export interface Locucion {
  texto: string;
  idioma: Idioma;
}

export type Ranura = 'varita' | 'sombrero' | 'capa' | 'bicicleta';
export const RANURAS: readonly Ranura[] = ['varita', 'sombrero', 'capa', 'bicicleta'];

export type Parada = 'puerta' | 'cofre' | 'puente' | 'dinosaurio' | 'nido' | 'volcan';
export const PARADAS: readonly Parada[] = ['puerta', 'cofre', 'puente', 'dinosaurio', 'nido', 'volcan'];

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

export interface Mision {
  id: string;
  nombre: string;
  habilidad: string;
  parada: Parada;
  posicion?: Posicion;
}

/** Cuántos Retos aporta una Habilidad al combate del Jefe (siempre en su Grado máximo). */
export interface RetosJefe {
  habilidad: string;
  cantidad: number;
}

export interface Jefe {
  nombre: string;
  /** En el orden del Grimorio; la última cierra el combate. */
  retos: RetosJefe[];
  accesorio: string;
  posicion?: Posicion;
}

export interface Isla {
  id: string;
  nombre: string;
  tema: { colorPrincipal: string; colorAcento: string; fondo?: string };
  misiones: Mision[];
  jefe: Jefe;
  /** Compañeros coleccionables de la Isla; salen de su Huevo. */
  criaturas?: Criatura[];
  huevo?: Huevo;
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
