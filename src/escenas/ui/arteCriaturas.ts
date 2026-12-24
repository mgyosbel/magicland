import Phaser from 'phaser';
import type { Isla } from '../../contenido';
import { archivosCriaturas, claveCriatura, claveHuevo } from './archivosCriaturas';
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

export interface OpcionesAcompanante {
  /** Distancia por detrás del objetivo, en el sentido contrario al que mira. */
  detras: number;
  /** Desplazamiento vertical respecto al objetivo. */
  abajo: number;
  tamano: number;
  profundidad: number;
  /** Si el objetivo mira a la izquierda. */
  mirandoIzquierda: () => boolean;
}

/**
 * La Criatura acompañante (o el Huevo que se incuba) sigue al objetivo un poco por detrás con un movimiento
 * suave, y se gira hacia donde va. Sin acompañante ni Huevo no pinta nada.
 */
export function crearAcompanante(
  escena: Phaser.Scene,
  partida: { acompanante?: { id: string }; perfil: { tesoro: { huevo?: { isla: string } } } },
  objetivo: { x: number; y: number },
  o: OpcionesAcompanante,
): Phaser.GameObjects.Image | Phaser.GameObjects.Text | undefined {
  const huevo = partida.perfil.tesoro.huevo;
  const clave = partida.acompanante ? claveCriatura(partida.acompanante.id) : huevo ? claveHuevo(huevo.isla) : undefined;
  if (!clave) return undefined;
  const margen = o.tamano / 2;
  const meta = () => ({
    x: Phaser.Math.Clamp(objetivo.x + (o.mirandoIzquierda() ? o.detras : -o.detras), margen, escena.scale.width - margen),
    y: objetivo.y + o.abajo,
  });
  const inicio = meta();
  const sprite = imagenCriatura(escena, clave, inicio.x, inicio.y, o.tamano).setOrigin(0.5, 1).setDepth(o.profundidad);
  let tiempo = 0;
  const seguir = (_: number, dt: number) => {
    const m = meta();
    const k = 1 - Math.exp(-dt / 160);
    const dx = m.x - sprite.x;
    if (Math.abs(dx) > 4) sprite.setFlipX(dx < 0);
    tiempo += dt;
    sprite.x += dx * k;
    sprite.y += (m.y - sprite.y) * k;
    sprite.y += Math.sin(tiempo / 180) * 0.4;
  };
  escena.events.on(Phaser.Scenes.Events.UPDATE, seguir);
  escena.events.once(Phaser.Scenes.Events.SHUTDOWN, () => escena.events.off(Phaser.Scenes.Events.UPDATE, seguir));
  return sprite;
}
