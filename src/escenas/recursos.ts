import type Phaser from 'phaser';
import { fragmentoDeLocucion, type CargadorFragmentos } from '../audio/eco';
import { FRAGMENTOS, PALABRAS } from '../audio/numeros';
import { idLocucion } from '../contenido/locuciones';
import type { Isla, Locucion } from '../contenido/tipos';

/** Claves de textura → archivo en public/arte. */
export const ARTE = {
  fondoArchipielago: 'arte/fondo-archipielago.webp',
  cuervo: 'arte/cuervo.webp',
  'prologo-1': 'arte/prologo-1.webp',
  'prologo-2': 'arte/prologo-2.webp',
  'prologo-3': 'arte/prologo-3.webp',
  'prologo-4': 'arte/prologo-4.webp',
  'prologo-5': 'arte/prologo-5.webp',
  'prologo-6': 'arte/prologo-6.webp',
  puertaRunica: 'arte/puerta-runica.webp',
  medallon: 'arte/medallon.webp',
  bicicleta: 'arte/bicicleta.webp',
  tiendaClub: 'arte/tienda-club.webp',
  baul: 'arte/baul.webp',
} as const;

export type ClaveArte = keyof typeof ARTE;

export function cargarArte(escena: Phaser.Scene, claves: readonly ClaveArte[] = Object.keys(ARTE) as ClaveArte[]): void {
  for (const clave of claves) {
    if (!escena.textures.exists(clave)) escena.load.image(clave, ARTE[clave]);
  }
}

/** Clave de textura de un archivo de public/arte que declara un Grimorio. */
export const claveArteGrimorio = (archivo: string): string => `arte/${archivo}`;

/** Carga el fondo de una Isla y, si se piden, el arte de sus Paradas. */
export function cargarArteIsla(escena: Phaser.Scene, isla: Isla, { paradas = false } = {}): void {
  const archivos = [isla.tema.fondo, ...(paradas ? isla.paradas.map((p) => p.arte) : [])];
  for (const archivo of archivos) {
    const clave = claveArteGrimorio(archivo);
    if (!escena.textures.exists(clave)) escena.load.image(clave, clave);
  }
}

/** Clave en la caché de audio de Phaser para un fragmento del Eco del Mago. */
export const claveEco = (id: string): string => `eco:${id}`;

/** Carga los fragmentos pregrabados del Eco del Mago (public/audio/eco/*.mp3). */
export function cargarEco(escena: Phaser.Scene): void {
  for (const { id } of [...FRAGMENTOS, ...PALABRAS]) {
    if (!escena.cache.audio.exists(claveEco(id))) {
      escena.load.audio(claveEco(id), `audio/eco/${id}.mp3`);
    }
  }
}


interface ManifiestoLocuciones {
  locuciones: Record<string, { idioma: string; texto: string }>;
}

/**
 * Carga bajo demanda los clips pregrabados de estas Locuciones (public/audio/locuciones), solo los que
 * figuran en el manifiesto. Las que no tengan clip se dirán con la voz del navegador. Llamar en `preload`.
 */
export function cargarLocuciones(escena: Phaser.Scene, locuciones: readonly Locucion[], carpeta = 'locuciones'): void {
  if (locuciones.length === 0) return;
  const MANIFIESTO_LOCUCIONES = `${carpeta}:manifiesto`;
  const encolar = (manifiesto: ManifiestoLocuciones | undefined): void => {
    for (const locucion of locuciones) {
      const id = idLocucion(locucion);
      const clave = claveLocucion(locucion, carpeta);
      if (manifiesto?.locuciones?.[id] && !escena.cache.audio.exists(clave)) {
        escena.load.audio(clave, `audio/${carpeta}/${id}.mp3`);
      }
    }
  };
  if (escena.cache.json.exists(MANIFIESTO_LOCUCIONES)) {
    encolar(escena.cache.json.get(MANIFIESTO_LOCUCIONES));
    return;
  }
  escena.load.once(`filecomplete-json-${MANIFIESTO_LOCUCIONES}`, (_clave: string, _tipo: string, datos: ManifiestoLocuciones) => encolar(datos));
  escena.load.json(MANIFIESTO_LOCUCIONES, `audio/${carpeta}/manifest.json`);
}

/** Clave en la caché de audio del clip de una Locución; las de otra carpeta (p. ej. el Prólogo) no chocan con las de los Grimorios. */
export function claveLocucion(locucion: Locucion, carpeta = 'locuciones'): string {
  return carpeta === 'locuciones' ? fragmentoDeLocucion(locucion) : `locucion:${carpeta}/${idLocucion(locucion)}`;
}

/** Cargador para el Eco del Mago: busca fragmentos de número y clips de Locuciones en la caché de audio. */
export function cargadorDeAudio(escena: Phaser.Scene): CargadorFragmentos {
  return (id) => {
    const buffer = escena.cache.audio.get(id.startsWith('locucion:') ? id : claveEco(id));
    return typeof AudioBuffer !== 'undefined' && buffer instanceof AudioBuffer ? buffer : undefined;
  };
}

/** Textura circular suave para partículas, generada una sola vez. */
export function texturaChispa(escena: Phaser.Scene): string {
  const clave = 'chispa';
  if (!escena.textures.exists(clave)) {
    const g = escena.make.graphics({}, false);
    for (let r = 16; r > 0; r -= 2) {
      g.fillStyle(0xffffff, (1 - r / 16) * 0.5 + 0.1);
      g.fillCircle(16, 16, r);
    }
    g.generateTexture(clave, 32, 32);
    g.destroy();
  }
  return clave;
}
