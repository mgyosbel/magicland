import Phaser from 'phaser';
import { registerSW } from 'virtual:pwa-register';
import { Arranque } from './escenas/Arranque';
import { ANCHO, ALTO, PALETA } from './escenas/estilo';

registerSW({ immediate: true });

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'juego',
  backgroundColor: PALETA.noche,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: ANCHO,
    height: ALTO,
  },
  input: { activePointers: 3 },
  scene: [Arranque],
});
