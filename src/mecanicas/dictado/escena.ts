import Phaser from 'phaser';
import { EcoDelMago } from '../../audio/eco';
import { PALETA } from '../../escenas/estilo';
import { cargadorDeAudio } from '../../escenas/recursos';
import { Boton, estiloTexto, panel } from '../../escenas/ui/base';
import { cajaCentrada, cambiarForma } from '../../escenas/ui/forma';
import type { Evaluacion, VistaReto } from '../contrato';
import type { PresentacionMecanica } from '../../escenas/vistas';
import { dictado, type ParametrosDictado, type RespuestaDictado, type RetoDictado } from './generador';

const MAX_CIFRAS = 4;

/** Dictado: el Eco del Mago dice un número y la niña lo escribe con el Teclado. */
export class VistaDictado extends Phaser.GameObjects.Container implements VistaReto<RespuestaDictado> {
  private escrito = '';
  private resuelta = false;
  private readonly texto: Phaser.GameObjects.Text;
  private readonly caja: Phaser.GameObjects.Image;
  private readonly eco?: EcoDelMago;
  private readonly voz = globalThis.speechSynthesis as SpeechSynthesis | undefined;

  constructor(escena: Phaser.Scene, x: number, y: number, private readonly reto: RetoDictado) {
    super(escena, x, y);
    this.add(panel(escena, 0, -20, 900, 640));
    this.add(escena.add.text(0, -270, 'Escucha al Eco del Mago', estiloTexto(56, '#ffd45e')).setOrigin(0.5));

    const boton = new Boton(escena, 0, -140, { ancho: 560, alto: 130, texto: '🔊 Escuchar otra vez', tamano: 52, color: 0x3f6bb0, alPulsar: () => this.escuchar() });
    this.add(boton);

    const contexto = (escena.sound as Phaser.Sound.WebAudioSoundManager).context as AudioContext | undefined;
    const cargar = cargadorDeAudio(escena);
    const tienePregrabado = Boolean(contexto) && reto.fragmentos.every((id) => cargar(id) !== undefined);
    if (tienePregrabado || this.voz) {
      this.eco = new EcoDelMago(contexto!, cargar, this.voz);
    } else {
      // Sin audio pregrabado ni voz del navegador el Reto sigue siendo jugable: se lee en palabras.
      boton.setVisible(false);
      this.add(escena.add.text(0, -140, reto.texto, { ...estiloTexto(54), align: 'center', wordWrap: { width: 820 } }).setOrigin(0.5));
    }

    this.caja = escena.add.image(0, 120, '__WHITE');
    this.texto = escena.add.text(0, 120, '', estiloTexto(150, '#ffffff')).setOrigin(0.5);
    this.add([this.caja, this.texto]);
    this.pintar('activa');

    escena.add.existing(this);
    escena.time.delayedCall(500, () => this.escuchar());
    this.once(Phaser.GameObjects.Events.DESTROY, () => this.eco?.callar());
  }

  private escuchar(): void {
    if (!this.eco || !this.active) return;
    void this.eco.decir(this.reto);
  }

  private pintar(estado: 'activa' | 'revisar' | 'bien'): void {
    const colores = { activa: [0x3a2580, PALETA.luzCalida], revisar: [0x5a2a6e, 0xff9ad5], bien: [0x2f6b3f, PALETA.luzCalida] } as const;
    const [relleno, borde] = colores[estado];
    cambiarForma(this.caja, `dictado:${estado}`, cajaCentrada(640, 220), (g) => {
      g.fillStyle(relleno, 1).fillRoundedRect(-320, -110, 640, 220, 28);
      g.lineStyle(8, borde, 1).strokeRoundedRect(-320, -110, 640, 220, 28);
    });
  }

  private mostrar(): void {
    this.texto.setText(this.escrito);
    this.scene.tweens.add({ targets: this.texto, scale: { from: 1.15, to: 1 }, duration: 160, ease: 'Back.out' });
  }

  cifra(n: number): void {
    if (this.resuelta || this.escrito.length >= MAX_CIFRAS) return;
    this.escrito = this.escrito === '0' ? String(n) : this.escrito + n;
    this.pintar('activa');
    this.mostrar();
  }

  borrar(): void {
    if (this.resuelta) return;
    this.escrito = this.escrito.slice(0, -1);
    this.mostrar();
  }

  limpiar(): void {
    if (this.resuelta) return;
    this.escrito = '';
    this.mostrar();
  }

  /** El Cuervo Guía enseña el número escrito y el Reto queda cerrado. */
  mostrarSolucion(): void {
    this.resuelta = true;
    this.texto.setText(String(this.reto.numero)).setColor('#ffd45e');
    this.pintar('bien');
    this.scene.tweens.add({ targets: this.texto, scale: { from: 1.5, to: 1 }, duration: 260, ease: 'Back.out' });
    this.escuchar();
  }

  respuesta(): RespuestaDictado {
    return { numero: this.escrito === '' ? null : Number(this.escrito) };
  }

  mostrarEvaluacion(evaluacion: Evaluacion): void {
    if (evaluacion.correcta) {
      this.resuelta = true;
      this.pintar('bien');
      this.scene.tweens.add({ targets: this.texto, y: this.texto.y - 24, duration: 160, yoyo: true, ease: 'Quad.out' });
      return;
    }
    this.pintar('revisar');
    this.scene.tweens.add({ targets: [this.caja, this.texto], angle: { from: -4, to: 4 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => { this.caja.setAngle(0); this.texto.setAngle(0); } });
  }
}

export const presentacionDictado: PresentacionMecanica<ParametrosDictado, RetoDictado, RespuestaDictado> = {
  mecanica: dictado,
  crearVista: (escena, x, y, reto) => new VistaDictado(escena, x, y, reto),
};
