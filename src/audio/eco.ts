/** Eco del Mago: dice números encadenando fragmentos pregrabados, o con síntesis de voz si falta alguno. */

export type CargadorFragmentos = (id: string) => AudioBuffer | undefined;

export interface Dictable {
  texto: string;
  fragmentos: string[];
}

export class EcoDelMago {
  private turno = 0;
  private fuenteActual?: AudioBufferSourceNode;

  constructor(
    private readonly contexto: AudioContext,
    private readonly cargar: CargadorFragmentos,
    private readonly voz: SpeechSynthesis | undefined = globalThis.speechSynthesis,
  ) {}

  /** Detiene cualquier locución en curso (pregrabada o sintética). */
  callar(): void {
    this.turno += 1;
    const fuente = this.fuenteActual;
    this.fuenteActual = undefined;
    if (fuente) {
      try {
        fuente.stop?.();
      } catch {
        // Ya terminada.
      }
    }
    this.voz?.cancel?.();
  }

  /** Reproduce el número; la promesa se resuelve al terminar o al ser interrumpida. */
  async decir({ texto, fragmentos }: Dictable): Promise<void> {
    this.callar();
    const turno = this.turno;
    const buffers = fragmentos.map((id) => this.cargar(id));
    if (buffers.every((b): b is AudioBuffer => b !== undefined)) {
      if (this.contexto.state === 'suspended') {
        try {
          await this.contexto.resume?.();
        } catch {
          // AudioContext aún bloqueado por política del navegador.
        }
      }
      for (const buffer of buffers) {
        if (turno !== this.turno) return;
        await this.reproducir(buffer);
      }
      return;
    }
    await this.sintetizar(texto);
  }

  private reproducir(buffer: AudioBuffer): Promise<void> {
    return new Promise((resolve) => {
      const fuente = this.contexto.createBufferSource();
      this.fuenteActual = fuente;
      fuente.buffer = buffer;
      fuente.connect(this.contexto.destination);
      fuente.onended = () => {
        if (this.fuenteActual === fuente) this.fuenteActual = undefined;
        resolve();
      };
      fuente.start();
    });
  }

  private sintetizar(texto: string): Promise<void> {
    const voz = this.voz;
    if (!voz) return Promise.resolve();
    return new Promise((resolve) => {
      const frase = new SpeechSynthesisUtterance(texto);
      frase.lang = 'es-ES';
      const es = voz.getVoices().filter((v) => v.lang.startsWith('es'));
      const elegida = es.find((v) => v.lang === 'es-ES') ?? es[0];
      if (elegida) frase.voice = elegida;
      frase.onend = () => resolve();
      frase.onerror = () => resolve();
      voz.speak(frase);
    });
  }
}
