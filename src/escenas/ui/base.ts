import Phaser from 'phaser';
import { tocar, type Efecto } from '../../audio/efectos';
import { FUENTE, PALETA } from '../estilo';
import { cajaCentrada, cambiarForma, forma } from './forma';

export function sonar(escena: Phaser.Scene, efecto: Efecto): void {
  const sonido = escena.sound as Phaser.Sound.WebAudioSoundManager;
  tocar(sonido.context, efecto);
}

export function estiloTexto(tamano: number, color: string = PALETA.texto, grosor = Math.round(tamano / 7)): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: FUENTE, fontSize: `${tamano}px`, fontStyle: '800', color, stroke: PALETA.contorno, strokeThickness: grosor };
}

/** Panel redondeado con borde dorado, al estilo de las tablillas rúnicas. */
export function panel(escena: Phaser.Scene, x: number, y: number, ancho: number, alto: number, relleno = 0x2a1a5e): Phaser.GameObjects.Image {
  return forma(escena, x, y, `panel:${ancho}:${alto}:${relleno}`, cajaCentrada(ancho, alto, 24), (g) => {
    g.fillStyle(0x000000, 0.35).fillRoundedRect(-ancho / 2 + 8, -alto / 2 + 12, ancho, alto, 36);
    g.fillStyle(relleno, 0.94).fillRoundedRect(-ancho / 2, -alto / 2, ancho, alto, 36);
    g.lineStyle(8, PALETA.contornoHex, 1).strokeRoundedRect(-ancho / 2, -alto / 2, ancho, alto, 36);
    g.lineStyle(4, PALETA.luzCalida, 0.9).strokeRoundedRect(-ancho / 2 + 10, -alto / 2 + 10, ancho - 20, alto - 20, 28);
  });
}

export interface OpcionesBoton {
  ancho: number;
  alto: number;
  texto: string;
  tamano?: number;
  color?: number;
  alPulsar: () => void;
}

/** Botón grande, táctil, con rebote al pulsarlo. */
export class Boton extends Phaser.GameObjects.Container {
  private readonly fondo: Phaser.GameObjects.Image;
  readonly etiqueta: Phaser.GameObjects.Text;
  private habilitado = true;

  constructor(escena: Phaser.Scene, x: number, y: number, private readonly o: OpcionesBoton) {
    super(escena, x, y);
    this.fondo = escena.add.image(0, 0, '__WHITE');
    this.etiqueta = escena.add.text(0, -4, o.texto, estiloTexto(o.tamano ?? 64)).setOrigin(0.5);
    this.add([this.fondo, this.etiqueta]);
    this.pintar(o.color ?? 0x6b3fa0);
    this.setSize(o.ancho, o.alto);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerdown', () => {
      if (!this.habilitado) return;
      escena.tweens.add({ targets: this, scale: 0.9, duration: 70, yoyo: true, ease: 'Quad.out' });
      o.alPulsar();
    });
    escena.add.existing(this);
  }

  pintar(color: number): void {
    const { ancho: w, alto: h } = this.o;
    cambiarForma(this.fondo, `boton:${w}:${h}:${color}`, cajaCentrada(w, h, 16), (g) => {
      g.fillStyle(PALETA.contornoHex, 1).fillRoundedRect(-w / 2, -h / 2 + 8, w, h, 28);
      g.fillStyle(color, 1).fillRoundedRect(-w / 2, -h / 2, w, h - 4, 28);
      g.fillStyle(0xffffff, 0.18).fillRoundedRect(-w / 2 + 10, -h / 2 + 8, w - 20, h * 0.35, 18);
      g.lineStyle(6, PALETA.contornoHex, 1).strokeRoundedRect(-w / 2, -h / 2, w, h + 4, 28);
    });
  }

  habilitar(si: boolean): void {
    this.habilitado = si;
    this.setAlpha(si ? 1 : 0.45);
  }
}
