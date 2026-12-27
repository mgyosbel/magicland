import Phaser from 'phaser';
import { EcoDelMago } from '../../audio/eco';
import type { Trozos } from '../../contenido/tipos';
import { cargadorDeAudio } from '../recursos';
import { Boton } from './base';

/**
 * Botón 🔊: el Eco del Mago lee en voz alta un texto de un Reto (en su idioma, Trozo a Trozo si los tiene), con su Locución pregrabada
 * o, si falta el clip, con la voz del navegador. Sin ninguna de las dos el botón no se muestra.
 */
export class BotonLeer extends Boton {
  private readonly eco?: EcoDelMago;

  constructor(escena: Phaser.Scene, x: number, y: number, private readonly frase: Trozos) {
    super(escena, x, y, { ancho: 120, alto: 110, texto: '🔊', tamano: 60, color: 0x3f6bb0, alPulsar: () => this.leer() });
    const contexto = (escena.sound as Phaser.Sound.WebAudioSoundManager).context as AudioContext | undefined;
    const voz = globalThis.speechSynthesis as SpeechSynthesis | undefined;
    if (contexto || voz) this.eco = new EcoDelMago(contexto ?? ({} as AudioContext), cargadorDeAudio(escena), voz);
    else this.setVisible(false);
    this.once(Phaser.GameObjects.Events.DESTROY, () => this.eco?.callar());
  }

  /** Lee el texto del botón, o el dado. */
  leer(frase: Trozos = this.frase): void {
    void this.eco?.decir(frase);
  }
}
