import Phaser from 'phaser';
import { ensureSharedTextures } from '../art/textures';
import { protoState } from '../theme';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    const { width, height } = this.scale;
    this.add
      .text(width / 2, height / 2, 'Cargando El Reino de los Saberes Mágicos...', {
        fontFamily: 'Trebuchet MS, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#FFD65A',
      })
      .setOrigin(0.5);

    this.load.image('archipelago-bg', './assets/archipelago-bg.jpg');
    this.load.image('island-dinosaurios-bg', './assets/island-dinosaurios-bg.jpg');
    this.load.image('reto-stage-bg', './assets/reto-stage-bg.jpg');
    this.load.image('aprendiza', './assets/aprendiza.png');
    this.load.image('cuervo', './assets/cuervo.png');
    this.load.image('bicicleta', './assets/bicicleta.png');
  }

  create(): void {
    ensureSharedTextures(this);
    this.scene.start(protoState.scene);
  }
}
