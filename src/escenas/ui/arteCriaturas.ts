import Phaser from 'phaser';
import type { Isla } from '../../contenido';
import { archivosCriaturas } from './archivosCriaturas';
import { cargarArchivos } from './AprendizVisual';

export { claveCriatura, claveHuevo } from './archivosCriaturas';

/** Carga el arte de Criaturas y Huevos. Llamar en `preload`. */
export function cargarCriaturas(escena: Phaser.Scene, islas: readonly Isla[]): void {
  void cargarArchivos(escena, archivosCriaturas(islas));
}

/**
 * Imagen de una Criatura o un Huevo que cabe en un cuadrado de `tamano`. Con `silueta`, tintada de negro
 * (las Criaturas que aún faltan). Sin arte, un emoji.
 */
export function imagenCriatura(
  escena: Phaser.Scene,
  clave: string,
  x: number,
  y: number,
  tamano: number,
  opciones: { silueta?: boolean } = {},
): Phaser.GameObjects.Image | Phaser.GameObjects.Text {
  if (!escena.textures.exists(clave)) {
    const emoji = clave.startsWith('huevo:') ? '🥚' : '🦕';
    return escena.add.text(x, y, emoji, { fontSize: `${Math.round(tamano * 0.7)}px` }).setOrigin(0.5).setAlpha(opciones.silueta ? 0.35 : 1);
  }
  const imagen = escena.add.image(x, y, clave);
  imagen.setScale(tamano / Math.max(imagen.width, imagen.height));
  if (opciones.silueta) imagen.setTintFill(0x0b0620).setAlpha(0.85);
  return imagen;
}
