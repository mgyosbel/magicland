import Phaser from 'phaser';
import { ANCHO, ALTO, PALETA, FUENTE } from './estilo';

/** Pantalla inicial: el toque desbloquea el audio del navegador. */
export class Arranque extends Phaser.Scene {
  constructor() {
    super('Arranque');
  }

  create(): void {
    this.pintarCielo();
    this.pintarEstrellas();
    this.pintarLuciernagas();

    const titulo = this.add
      .text(ANCHO / 2, ALTO * 0.38, 'MagicLand', {
        fontFamily: FUENTE,
        fontSize: '180px',
        fontStyle: 'bold',
        color: PALETA.texto,
        stroke: PALETA.contorno,
        strokeThickness: 18,
      })
      .setOrigin(0.5);
    titulo.setShadow(0, 0, '#ffd45e', 40, false, true);

    this.add
      .text(ANCHO / 2, ALTO * 0.53, 'El Club de la Varita', {
        fontFamily: FUENTE,
        fontSize: '64px',
        color: '#ffd45e',
        stroke: PALETA.contorno,
        strokeThickness: 10,
      })
      .setOrigin(0.5);

    const empezar = this.add
      .text(ANCHO / 2, ALTO * 0.78, 'Toca para empezar', {
        fontFamily: FUENTE,
        fontSize: '56px',
        color: PALETA.texto,
        stroke: PALETA.contorno,
        strokeThickness: 10,
      })
      .setOrigin(0.5);

    this.tweens.add({ targets: titulo, y: titulo.y - 16, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: empezar, scale: 1.08, alpha: 0.7, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.input.once('pointerdown', () => {
      const contexto = (this.sound as Phaser.Sound.WebAudioSoundManager).context;
      void contexto?.resume();
      this.cameras.main.flash(400, 255, 233, 168);
      empezar.setText('¡Te damos la bienvenida!');
      const siguiente = this.registry.get('siguiente') as { escena: string; datos?: object } | null;
      if (siguiente) this.time.delayedCall(500, () => this.scene.start(siguiente.escena, siguiente.datos));
    });
  }

  private pintarCielo(): void {
    const cielo = this.add.graphics();
    cielo.fillGradientStyle(PALETA.nocheProfunda, PALETA.nocheProfunda, PALETA.violetaClaro, PALETA.violetaClaro, 1);
    cielo.fillRect(0, 0, ANCHO, ALTO);
    this.add.circle(ANCHO * 0.82, ALTO * 0.2, 90, PALETA.luzSuave).setAlpha(0.95);
    this.add.circle(ANCHO * 0.82, ALTO * 0.2, 160, PALETA.luzSuave).setAlpha(0.08);
  }

  private pintarEstrellas(): void {
    for (let i = 0; i < 140; i++) {
      const estrella = this.add.circle(
        Phaser.Math.Between(0, ANCHO),
        Phaser.Math.Between(0, ALTO * 0.75),
        Phaser.Math.FloatBetween(1, 3.5),
        PALETA.luzSuave,
      );
      this.tweens.add({
        targets: estrella,
        alpha: { from: Phaser.Math.FloatBetween(0.2, 0.6), to: 1 },
        duration: Phaser.Math.Between(800, 2600),
        yoyo: true,
        repeat: -1,
        delay: Phaser.Math.Between(0, 2000),
      });
    }
  }

  private pintarLuciernagas(): void {
    for (let i = 0; i < 24; i++) {
      const x = Phaser.Math.Between(0, ANCHO);
      const y = Phaser.Math.Between(ALTO * 0.55, ALTO);
      const halo = this.add.circle(x, y, 14, PALETA.luciernaga, 0.18);
      const luz = this.add.circle(x, y, 5, PALETA.luciernaga);
      this.tweens.add({
        targets: [halo, luz],
        x: x + Phaser.Math.Between(-120, 120),
        y: y + Phaser.Math.Between(-90, 90),
        alpha: { from: 0.2, to: 1 },
        duration: Phaser.Math.Between(2500, 5000),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
    }
  }
}
