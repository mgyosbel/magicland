import Phaser from 'phaser';
import { PALETA } from '../estilo';
import { estiloTexto, sonar } from './base';
import { cambiarForma } from './forma';

/** El Cuervo Guía: respira, y da pistas amables en un bocadillo. */
export class CuervoGuia extends Phaser.GameObjects.Container {
  private readonly cuervo: Phaser.GameObjects.Image;
  private readonly bocadillo: Phaser.GameObjects.Container;
  private readonly fondoBocadillo: Phaser.GameObjects.Image;
  private readonly texto: Phaser.GameObjects.Text;

  constructor(
    escena: Phaser.Scene,
    x: number,
    y: number,
    private readonly anchoBocadillo = 620,
    private readonly lado: 'derecha' | 'izquierda' = 'derecha',
  ) {
    super(escena, x, y);
    this.cuervo = escena.add.image(0, 0, 'cuervo').setOrigin(0.5, 1).setScale(0.62).setFlipX(lado === 'izquierda');
    this.fondoBocadillo = escena.add.image(0, 0, '__WHITE');
    this.texto = escena.add
      .text(0, 0, '', { ...estiloTexto(40, '#2a1a5e', 0), wordWrap: { width: anchoBocadillo - 60 }, align: 'center' })
      .setOrigin(0.5);
    this.bocadillo = escena.add.container(0, 0, [this.fondoBocadillo, this.texto]).setVisible(false);
    this.add([this.cuervo, this.bocadillo]);
    escena.add.existing(this);

    escena.tweens.add({ targets: this.cuervo, scaleY: 0.64, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }

  decir(mensaje: string, sonido: 'pista' | 'acierto' | null = 'pista'): void {
    this.texto.setText(mensaje);
    const w = this.anchoBocadillo;
    const h = Math.max(120, this.texto.height + 50);
    const s = this.lado === 'derecha' ? 1 : -1;
    const b = -w / 2;
    const caja = { x: -w / 2 - 80, y: -h / 2 - 10, ancho: w + 160, alto: h + 20 };
    cambiarForma(this.fondoBocadillo, `bocadillo:${w}:${h}:${s}`, caja, (g) => {
      g.fillStyle(PALETA.contornoHex, 1).fillRoundedRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12, 40);
      g.fillTriangle(s * (b + 4), -14, s * (b + 4), 34, s * (b - 62), 6);
      g.fillStyle(0xfff6dc, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 34);
      g.fillTriangle(s * (b + 2), -8, s * (b + 2), 26, s * (b - 50), 6);
    });
    // Junto al cuervo, a la altura de su cabeza.
    this.bocadillo.setPosition(s * (w / 2 + 130), -190).setVisible(true).setScale(0.6).setAlpha(0);
    this.scene.tweens.add({ targets: this.bocadillo, scale: 1, alpha: 1, duration: 260, ease: 'Back.out' });
    this.scene.tweens.add({ targets: this.cuervo, y: -30, duration: 140, yoyo: true, repeat: 1, ease: 'Quad.out' });
    if (sonido) sonar(this.scene, sonido);
  }

  callar(): void {
    this.bocadillo.setVisible(false);
  }
}
