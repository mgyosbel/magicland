import Phaser from 'phaser';
import type { Accesorio, Ranura } from '../../contenido';
import { PALETA } from '../estilo';

/** Miniatura provisional por ranura hasta que llegue el arte de los Accesorios (#103). */
const ICONO_RANURA: Record<Ranura, string> = { varita: '🪄', sombrero: '🎩', capa: '🧥', bicicleta: '🚲' };

export function miniaturaAccesorio(escena: Phaser.Scene, a: Accesorio, x: number, y: number, radio: number): Phaser.GameObjects.Container {
  const c = escena.add.container(x, y);
  c.add(escena.add.circle(0, 0, radio, PALETA.contornoHex, 0.9).setStrokeStyle(5, PALETA.luzCalida, 0.9));
  c.add(escena.add.text(0, 2, ICONO_RANURA[a.ranura], { fontSize: `${Math.round(radio * 1.1)}px` }).setOrigin(0.5));
  return c;
}
