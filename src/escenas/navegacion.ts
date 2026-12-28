/**
 * Navegación entre escenas: qué escenas hay, qué datos recibe cada una, adónde se vuelve,
 * qué pide la URL y el recorrido de la primera vez. Sin Phaser: las escenas solo llaman a `irA`.
 */

export interface DatosIsla {
  isla?: string;
}

export interface DatosMision {
  /** Misión del mapa; o bien `jefe` / `repaso` / `exploracion` (Rincón Secreto) con el id de la Isla. */
  mision?: string;
  jefe?: string;
  repaso?: string;
  exploracion?: string;
  /** Adónde se vuelve al terminar o salir. */
  volver?: Destino;
}

export interface DatosRincon {
  /** Isla del Rincón Secreto. */
  isla?: string;
}

export interface DatosHistoriaRincon {
  /** Isla del Rincón Secreto cuya historia se vuelve a escuchar. */
  isla?: string;
  volver?: Destino;
}

export interface DatosCapitulo {
  /** Isla cuyo Capítulo se escucha. */
  isla?: string;
  /** Adónde ir al terminar o salir (por defecto, la Isla). */
  volver?: Destino;
}

export interface DatosLibro {
  volver?: Destino;
  /** Página abierta en cada lado del Libro, para volver al mismo sitio. */
  paginas?: { dominados: number; aprendiendo: number; capitulos?: number };
  /** Sección abierta: los hechizos (por defecto) o los Capítulos. */
  seccion?: 'hechizos' | 'capitulos';
}

export interface DatosTienda {
  volver?: Destino;
}

export interface DatosBaul {
  volver?: Destino;
  /** id de la sección abierta (por defecto, la primera). */
  seccion?: string;
  /** Página abierta del Álbum. */
  pagina?: number;
}

export interface DatosPersonalizacion {
  /** Adónde ir al confirmar (o al salir sin cambios desde el Espejo). */
  despues?: Destino;
}

export interface DatosPrologo {
  /** Adónde ir al terminar o saltar. */
  despues?: Destino;
}

export interface DatosPruebaMecanica {
  tipo?: 'suma' | 'resta' | 'clasificar' | 'corregir' | 'elegir' | 'frio-calor';
  /** Id de una Habilidad del Grimorio 0 cuyos Grados se prueban (?habilidad=ingles.greetings). */
  habilidad?: string;
}

export type Destino =
  | { escena: 'Arranque'; datos?: Record<string, never> }
  | { escena: 'Selector'; datos?: Record<string, never> }
  | { escena: 'Archipielago'; datos?: Record<string, never> }
  | { escena: 'Isla'; datos?: DatosIsla }
  | { escena: 'Mision'; datos: DatosMision }
  | { escena: 'Rincon'; datos?: DatosRincon }
  | { escena: 'HistoriaRincon'; datos?: DatosHistoriaRincon }
  | { escena: 'Capitulo'; datos?: DatosCapitulo }
  | { escena: 'Libro'; datos?: DatosLibro }
  | { escena: 'Tienda'; datos?: DatosTienda }
  | { escena: 'Baul'; datos?: DatosBaul }
  | { escena: 'Personalizacion'; datos?: DatosPersonalizacion }
  | { escena: 'Prologo'; datos?: DatosPrologo }
  | { escena: 'PruebaMecanica'; datos?: DatosPruebaMecanica };

export type NombreEscena = Destino['escena'];

export const ARCHIPIELAGO: Destino = { escena: 'Archipielago', datos: {} };

export const destinos = {
  archipielago: (): Destino => ARCHIPIELAGO,
  selector: (): Destino => ({ escena: 'Selector', datos: {} }),
  isla: (isla?: string): Destino => ({ escena: 'Isla', datos: isla ? { isla } : {} }),
  mision: (datos: Omit<DatosMision, 'volver'>, volver?: Destino): Destino => ({ escena: 'Mision', datos: { ...datos, volver } }),
  rincon: (isla: string): Destino => ({ escena: 'Rincon', datos: { isla } }),
  historiaRincon: (isla: string, volver?: Destino): Destino => ({ escena: 'HistoriaRincon', datos: { isla, volver } }),
  capitulo: (isla: string, volver?: Destino): Destino => ({ escena: 'Capitulo', datos: { isla, volver } }),
  libro: (volver?: Destino): Destino => ({ escena: 'Libro', datos: { volver } }),
  tienda: (volver?: Destino): Destino => ({ escena: 'Tienda', datos: { volver } }),
  baul: (volver?: Destino): Destino => ({ escena: 'Baul', datos: { volver } }),
  personalizacion: (despues?: Destino): Destino => ({ escena: 'Personalizacion', datos: { despues } }),
  prologo: (despues?: Destino): Destino => ({ escena: 'Prologo', datos: { despues } }),
};

/** Adónde ir cuando una escena termina o se sale de ella: lo pedido o, si nada, el Archipiélago. */
export function siguiente(pedido: Destino | undefined): Destino {
  return pedido ?? ARCHIPIELAGO;
}

/** Escena pedida en la URL (útil para desarrollo); null si no se pide ninguna. */
export function destinoPedido(parametros: URLSearchParams): Destino | null {
  const prueba = parametros.get('prueba');
  if (prueba === 'suma' || prueba === 'resta' || prueba === 'clasificar' || prueba === 'corregir' || prueba === 'elegir' || prueba === 'frio-calor') return { escena: 'PruebaMecanica', datos: { tipo: prueba } };
  const habilidad = parametros.get('habilidad');
  if (habilidad) return { escena: 'PruebaMecanica', datos: { habilidad } };
  if (parametros.has('personalizar')) return destinos.personalizacion();
  if (parametros.has('prologo')) return destinos.prologo();
  if (parametros.has('libro')) return destinos.libro();
  if (parametros.has('tienda')) return destinos.tienda();
  if (parametros.has('baul')) return destinos.baul();
  const mision = parametros.get('mision');
  if (mision) return destinos.mision({ mision }, destinos.isla());
  const exploracion = parametros.get('exploracion');
  if (exploracion) return destinos.mision({ exploracion }, destinos.isla(exploracion));
  const rincon = parametros.get('rincon');
  if (rincon) return destinos.rincon(rincon);
  const historia = parametros.get('historia');
  if (historia) return destinos.historiaRincon(historia);
  const capitulo = parametros.get('capitulo');
  if (capitulo) return destinos.capitulo(capitulo);
  if (parametros.has('selector')) return destinos.selector();
  if (parametros.has('directo')) return ARCHIPIELAGO;
  return null;
}

/** Adónde va un Perfil al entrar: si está por personalizar, una vez por Personalización → Prólogo → Archipiélago. */
export function destinoAlEntrar(porPersonalizar: boolean): Destino {
  if (!porPersonalizar) return ARCHIPIELAGO;
  return destinos.personalizacion(destinos.prologo(ARCHIPIELAGO));
}

/**
 * Escena tras la pantalla de inicio. Con 2 o más Perfiles, el Selector de Perfiles; con uno se entra directo.
 * Un destino pedido explícitamente en la URL manda.
 */
export function destinoTrasArranque(porPersonalizar: boolean, pedido: Destino | null, perfiles = 1): Destino {
  if (pedido) return pedido;
  if (perfiles >= 2) return destinos.selector();
  return destinoAlEntrar(porPersonalizar);
}

/**
 * Escena al cerrar el Modo Familia. Si el Perfil activo sigue siendo el mismo, null: se recarga la escena actual.
 * Si cambió (borraron el que se jugaba), el mismo camino que tras el Arranque.
 */
export function destinoTrasModoFamilia(cambioPerfil: boolean, porPersonalizar: boolean, perfiles: number): Destino | null {
  return cambioPerfil ? destinoTrasArranque(porPersonalizar, null, perfiles) : null;
}

/** Lo mínimo de una escena de Phaser para navegar (evita importar Phaser aquí). */
interface ConEscenas {
  scene: { start(clave: string, datos?: object): unknown };
}

export function irA(escena: ConEscenas, destino: Destino): void {
  escena.scene.start(destino.escena, destino.datos ?? {});
}
