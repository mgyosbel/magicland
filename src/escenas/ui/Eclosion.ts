import Phaser from 'phaser';
import type { Criatura } from '../../contenido';
import { ANCHO, ALTO, PALETA } from '../estilo';
import { texturaChispa } from '../recursos';
import { estiloTexto, sonar } from './base';
import { claveCriatura, claveHuevo, imagenCriatura } from './arteCriaturas';

/**
 * Escena corta de eclosión sobre la escena actual: el Huevo tiembla, se agrieta y aparece la Criatura con
 * destellos. Cuando termina, un toque la cierra y llama a `alTerminar`.
 */
export function mostrarEclosion(escena: Phaser.Scene, islaId: string, criatura: Criatura, alTerminar: () => void): void {
  const cx = ANCHO / 2;
  const cy = ALTO / 2 - 40;
  const capa = escena.add.container(0, 0).setDepth(50);
  const fondo = escena.add.rectangle(cx, ALTO / 2, ANCHO, ALTO, 0x0b0620, 0.88).setInteractive();
  capa.add(fondo);
  const huevo = imagenCriatura(escena, claveHuevo(islaId), cx, cy, 320);
  capa.add(huevo);
  capa.setAlpha(0);
  escena.tweens.add({ targets: capa, alpha: 1, duration: 300 });

  const temblar = (angulo: number, repeticiones: number) => ({
    targets: huevo,
    angle: { from: -angulo, to: angulo },
    duration: 110,
    yoyo: true,
    repeat: repeticiones,
    ease: 'Sine.inOut',
  });

  escena.tweens.chain({
    targets: huevo,
    tweens: [
      { ...temblar(5, 3), delay: 400 },
      { angle: 0, duration: 250 },
      {
        ...temblar(10, 5),
        onStart: () => {
          sonar(escena, 'tecla');
          const agrietado = claveHuevo(islaId, true);
          if (huevo instanceof Phaser.GameObjects.Image && escena.textures.exists(agrietado)) huevo.setTexture(agrietado);
        },
      },
      { scale: huevo.scale * 1.25, alpha: 0, angle: 0, duration: 220, ease: 'Quad.in' },
    ],
    onComplete: () => nacer(),
  });

  const nacer = () => {
    sonar(escena, 'estrella');
    escena.cameras.main.flash(250, 255, 240, 200);
    const chispas = escena.add.particles(cx, cy, texturaChispa(escena), {
      speed: { min: 200, max: 560 },
      angle: { min: 0, max: 360 },
      lifespan: 1200,
      scale: { start: 1.5, end: 0 },
      tint: [PALETA.luzCalida, 0x7ab8ff, 0xffffff],
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    });
    capa.add(chispas);
    chispas.explode(80);
    const cria = imagenCriatura(escena, claveCriatura(criatura.id), cx, cy, 360);
    const escala = cria.scale;
    cria.setScale(0);
    capa.add(cria);
    escena.tweens.add({ targets: cria, scale: escala, duration: 600, ease: 'Back.out' });
    const titulo = escena.add.text(cx, 150, `¡Ha nacido ${criatura.nombre}!`, estiloTexto(80, '#ffd45e')).setOrigin(0.5).setAlpha(0);
    const pie = escena.add.text(cx, ALTO - 150, 'Toca para continuar', estiloTexto(40, '#c8bff0')).setOrigin(0.5).setAlpha(0);
    capa.add([titulo, pie]);
    escena.tweens.add({ targets: titulo, alpha: 1, y: { from: 190, to: 150 }, duration: 450, delay: 300 });
    escena.tweens.add({ targets: pie, alpha: 1, duration: 400, delay: 1200 });
    escena.tweens.add({ targets: pie, alpha: 0.5, duration: 900, delay: 1600, yoyo: true, repeat: -1 });
    escena.time.delayedCall(1200, () =>
      fondo.once('pointerdown', () => {
        escena.tweens.add({
          targets: capa,
          alpha: 0,
          duration: 250,
          onComplete: () => {
            capa.destroy();
            alTerminar();
          },
        });
      }),
    );
  };
}
