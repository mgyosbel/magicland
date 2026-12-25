import Phaser from 'phaser';
import { abrirModoFamilia } from '../../familia';
import type { Partida } from '../../partida';
import { destinoTrasModoFamilia, irA } from '../navegacion';

/** Pulsación necesaria para abrir el Modo Familia (discreta para la niña). */
export const PULSACION_FAMILIA_MS = 1500;

/** Abre el Modo Familia con una pulsación larga sobre la zona; al cerrar reinicia la escena. */
export function instalarAccesoFamilia(escena: Phaser.Scene, zona: Phaser.GameObjects.Zone): void {
  // Reloj real: el de la escena se ralentiza si bajan los FPS.
  let temporizador: number | undefined;
  const cancelar = () => {
    window.clearTimeout(temporizador);
    temporizador = undefined;
  };
  zona.setInteractive();
  zona.on('pointerdown', () => {
    cancelar();
    temporizador = window.setTimeout(() => {
      temporizador = undefined;
      abrir(escena);
    }, PULSACION_FAMILIA_MS);
  });
  zona.on('pointerup', cancelar);
  zona.on('pointerout', cancelar);
  escena.events.once(Phaser.Scenes.Events.SHUTDOWN, cancelar);
}

export function abrir(escena: Phaser.Scene): void {
  const partida = escena.registry.get('partida') as Partida;
  escena.input.enabled = false;
  abrirModoFamilia(partida, async (cambioPerfil) => {
    escena.input.enabled = true;
    const perfiles = cambioPerfil ? (await partida.listarPerfiles()).length : 1;
    const destino = destinoTrasModoFamilia(cambioPerfil, partida.aprendiz.porPersonalizar, perfiles);
    if (destino) irA(escena, destino);
    else escena.scene.restart();
  });
}
