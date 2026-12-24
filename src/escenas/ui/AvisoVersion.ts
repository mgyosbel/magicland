import Phaser from 'phaser';
import type { AvisoVersion } from '../../actualizacion';
import { Boton } from './base';

/** Botón «¡Nueva magia disponible!»: solo en escenas donde recargar no interrumpe nada (Archipiélago e Isla). */
export function mostrarAvisoVersion(escena: Phaser.Scene, x: number, y: number): void {
  const aviso = escena.registry.get('aviso') as AvisoVersion | undefined;
  if (!aviso) return;
  let boton: Boton | undefined;
  const dejar = aviso.alHaberNueva(() => {
    if (boton) return;
    boton = new Boton(escena, x, y, {
      ancho: 560, alto: 100, texto: '¡Nueva magia disponible! ✨', tamano: 40, color: 0x3aa05a,
      alPulsar: () => aviso.aplicar(),
    }).setDepth(45);
    escena.tweens.add({ targets: boton, scale: 1.06, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  });
  escena.events.once(Phaser.Scenes.Events.SHUTDOWN, dejar);
}
