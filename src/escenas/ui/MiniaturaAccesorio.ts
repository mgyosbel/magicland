import Phaser from 'phaser';
import type { Accesorio, Ranura } from '../../contenido';
import type { Genero } from '../../domain/perfil';
import { PALETA } from '../estilo';
import { cargarArchivos } from './AprendizVisual';
import { archivoAccesorio } from './capasAprendiz';

/** Si falta el arte del Accesorio, un icono por ranura. */
const ICONO_RANURA: Record<Ranura, string> = { varita: '🪄', sombrero: '🎩', capa: '🧥', bicicleta: '🚲' };
const MARCO = 'miniatura';

/** Carga el arte de estos Accesorios para sus miniaturas. Llamar en `preload`. */
export function cargarMiniaturas(escena: Phaser.Scene, genero: Genero, accesorios: readonly Accesorio[]): void {
  void cargarArchivos(escena, accesorios.map((a) => archivoAccesorio(a, genero)));
}

/** Añade a la textura un marco recortado a la parte visible de la capa (una vez por textura). */
function marcoRecortado(escena: Phaser.Scene, clave: string): string {
  const textura = escena.textures.get(clave);
  if (textura.has(MARCO)) return MARCO;
  const imagen = textura.getSourceImage() as HTMLImageElement;
  const lienzo = document.createElement('canvas');
  lienzo.width = imagen.width;
  lienzo.height = imagen.height;
  const ctx = lienzo.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(imagen, 0, 0);
  const { data } = ctx.getImageData(0, 0, imagen.width, imagen.height);
  let x0 = imagen.width, y0 = imagen.height, x1 = -1, y1 = -1;
  for (let y = 0; y < imagen.height; y++)
    for (let x = 0; x < imagen.width; x++)
      if (data[(y * imagen.width + x) * 4 + 3]! > 24) {
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
  if (x1 < 0) return '__BASE';
  textura.add(MARCO, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
  return MARCO;
}

export function miniaturaAccesorio(escena: Phaser.Scene, a: Accesorio, x: number, y: number, radio: number, genero: Genero): Phaser.GameObjects.Container {
  const c = escena.add.container(x, y);
  c.add(escena.add.circle(0, 0, radio, PALETA.contornoHex, 0.9).setStrokeStyle(5, PALETA.luzCalida, 0.9));
  const [clave] = archivoAccesorio(a, genero);
  if (escena.textures.exists(clave)) {
    const imagen = escena.add.image(0, 0, clave, marcoRecortado(escena, clave));
    imagen.setScale((radio * 1.5) / Math.max(imagen.width, imagen.height));
    c.add(imagen);
  } else {
    c.add(escena.add.text(0, 2, ICONO_RANURA[a.ranura], { fontSize: `${Math.round(radio * 1.1)}px` }).setOrigin(0.5));
  }
  return c;
}
