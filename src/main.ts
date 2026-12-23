import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/800.css';
import Phaser from 'phaser';
import { registerSW } from 'virtual:pwa-register';
import { Arranque } from './escenas/Arranque';
import { PruebaMecanica } from './escenas/PruebaMecanica';
import { ANCHO, ALTO, PALETA } from './escenas/estilo';

registerSW({ immediate: true });

async function iniciar(): Promise<void> {
  await Promise.all([document.fonts.load('800 64px "Baloo 2"'), document.fonts.load('600 64px "Baloo 2"')]).catch(() => undefined);

  const prueba = new URLSearchParams(location.search).get('prueba');
  const juego = new Phaser.Game({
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
    scene: [Arranque, PruebaMecanica],
  });
  juego.registry.set('siguiente', prueba === 'suma' || prueba === 'resta' ? { escena: 'PruebaMecanica', datos: { tipo: prueba } } : null);
  // ?directo salta la pantalla de inicio (útil para capturas; el audio queda bloqueado).
  if (prueba && new URLSearchParams(location.search).has('directo')) {
    juego.events.once('ready', () => {
      juego.scene.stop('Arranque');
      juego.scene.start('PruebaMecanica', { tipo: prueba });
    });
  }
}

void iniciar();
