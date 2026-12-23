import { OPCIONES_APARIENCIA, resolverGenero, type Genero } from '../domain/perfil';
import { idLocucion, normalizarTexto } from './locuciones';
import datos from './prologo.json';
import type { Locucion } from './tipos';

/**
 * El Prólogo: historia del Reino que el Aprendiz escucha antes de su primer viaje. Los textos viven en
 * prologo.json y se narran con Locuciones pregrabadas en public/audio/prologo (voz del narrador,
 * distinta del Eco del Mago). Las frases con marcador de Género tienen un clip por cada Género.
 */

export type AnimacionPagina = 'luciernagas' | 'chispas' | 'bicicleta';

export interface PaginaPrologo {
  /** Clave de la ilustración: public/arte/<arte>.webp. */
  arte: string;
  /** Texto narrado, con marcadores `{femenino|masculino}`. */
  texto: string;
  animacion: AnimacionPagina;
  /** Muestra el nombre del Aprendiz en pantalla (la voz no lo dice). */
  nombre?: boolean;
  /** Muestra al Aprendiz con su Apariencia. */
  aprendiz?: boolean;
}

export const PAGINAS_PROLOGO: readonly PaginaPrologo[] = datos.paginas as PaginaPrologo[];

/** La Locución de una página para un Género. */
export function locucionDePagina(pagina: PaginaPrologo, genero: Genero): Locucion {
  return { texto: normalizarTexto(resolverGenero(pagina.texto, genero)), idioma: 'es' };
}

/** Todas las Locuciones del Prólogo, sin repetidas (dos solo en las páginas con marcador de Género). */
export function locucionesDelPrologo(): Locucion[] {
  const vistas = new Map<string, Locucion>();
  for (const pagina of PAGINAS_PROLOGO) {
    for (const genero of OPCIONES_APARIENCIA.genero) {
      const l = locucionDePagina(pagina, genero);
      vistas.set(idLocucion(l), l);
    }
  }
  return [...vistas.values()];
}
