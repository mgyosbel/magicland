/** Eco del Mago: dice números y Locuciones con audio pregrabado, o con la voz del navegador si falta algún clip. */

import { idLocucion } from '../contenido/locuciones';
import type { Idioma, Locucion } from '../contenido/tipos';

export type CargadorFragmentos = (id: string) => AudioBuffer | undefined;

export interface Dictable {
  texto: string;
  /** Ids de los clips que se reproducen encadenados. */
  fragmentos: string[];
  /** Idioma para la voz del navegador; por defecto español. */
  idioma?: Idioma;
}

/** Cómo se dijo: con clips pregrabados, con la voz del navegador, o no se pudo (el llamador puede mostrar el texto). */
export type ResultadoVoz = 'pregrabada' | 'sintetica' | 'sin-voz';

/** Segundos que cada clip empieza antes de que acabe el anterior; los fundidos de los clips hacen el resto. */
export const SOLAPE = 0.015;

const LENGUAJE: Record<Idioma, string> = { es: 'es-ES', en: 'en-US' };

/** Id del clip pregrabado de una Locución (public/audio/locuciones/<id>.mp3). */
export const fragmentoDeLocucion = (locucion: Locucion): string => `locucion:${idLocucion(locucion)}`;

export function dictableDeLocucion(locucion: Locucion): Dictable {
  return { texto: locucion.texto, idioma: locucion.idioma, fragmentos: [fragmentoDeLocucion(locucion)] };
}

const esLocucion = (x: Dictable | Locucion): x is Locucion => !('fragmentos' in x);

export class EcoDelMago {
  private turno = 0;
  private fuentes: AudioBufferSourceNode[] = [];

  constructor(
    private readonly contexto: AudioContext,
    private readonly cargar: CargadorFragmentos,
    private readonly voz: SpeechSynthesis | undefined = globalThis.speechSynthesis,
  ) {}

  /** Detiene cualquier locución en curso (pregrabada o sintética). */
  callar(): void {
    this.turno += 1;
    const fuentes = this.fuentes;
    this.fuentes = [];
    for (const fuente of fuentes) {
      try {
        fuente.stop?.();
      } catch {
        // Ya terminada o sin empezar.
      }
    }
    this.voz?.cancel?.();
  }

  /** Dice un número o una Locución; la promesa se resuelve al terminar o al ser interrumpida. */
  async decir(que: Dictable | Locucion): Promise<ResultadoVoz> {
    const { texto, fragmentos, idioma = 'es' } = esLocucion(que) ? dictableDeLocucion(que) : que;
    this.callar();
    const turno = this.turno;
    const buffers = fragmentos.map((id) => this.cargar(id));
    if (buffers.length > 0 && buffers.every((b): b is AudioBuffer => b !== undefined)) {
      if (this.contexto.state === 'suspended') {
        try {
          await this.contexto.resume?.();
        } catch {
          // AudioContext aún bloqueado por política del navegador.
        }
      }
      if (turno === this.turno) await this.encadenar(buffers);
      return 'pregrabada';
    }
    return this.sintetizar(texto, idioma);
  }

  /** Programa todos los clips en el reloj de Web Audio, cada uno solapado un poco con el anterior. */
  private encadenar(buffers: AudioBuffer[]): Promise<void> {
    return new Promise((resolve) => {
      let instante = this.contexto.currentTime ?? 0;
      const fuentes = buffers.map((buffer, i) => {
        const fuente = this.contexto.createBufferSource();
        fuente.buffer = buffer;
        fuente.connect(this.contexto.destination);
        if (i === buffers.length - 1) {
          fuente.onended = () => {
            this.fuentes = this.fuentes.filter((f) => !fuentes.includes(f));
            resolve();
          };
        }
        return fuente;
      });
      this.fuentes = fuentes;
      fuentes.forEach((fuente, i) => {
        fuente.start(instante);
        instante += Math.max(0, (buffers[i]?.duration ?? 0) - SOLAPE);
      });
    });
  }

  private sintetizar(texto: string, idioma: Idioma): Promise<ResultadoVoz> {
    const voz = this.voz;
    if (!voz) return Promise.resolve('sin-voz');
    const lenguaje = LENGUAJE[idioma];
    const voces = voz.getVoices();
    const delIdioma = voces.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(idioma));
    // Algunos navegadores cargan las voces tarde (lista vacía): se habla con `lang` y el navegador elige.
    if (voces.length > 0 && delIdioma.length === 0) return Promise.resolve('sin-voz');
    return new Promise((resolve) => {
      const frase = new SpeechSynthesisUtterance(texto);
      frase.lang = lenguaje;
      const elegida = delIdioma.find((v) => v.lang.replace('_', '-') === lenguaje) ?? delIdioma[0];
      if (elegida) frase.voice = elegida;
      frase.onend = () => resolve('sintetica');
      frase.onerror = () => resolve('sintetica');
      voz.speak(frase);
    });
  }
}
