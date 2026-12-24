import Phaser from 'phaser';

/** Rectángulo en coordenadas locales que contiene todo lo dibujado (incluidos bordes y sombras). */
export interface Caja {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

export type Dibujo = (g: Phaser.GameObjects.Graphics) => void;

/**
 * Textura de una forma vectorial, dibujada una sola vez y compartida por clave.
 * Un Graphics visible se vuelve a triangular en cada frame, y en tablets modestas eso hunde los fps.
 */
export function texturaForma(escena: Phaser.Scene, clave: string, caja: Caja, dibujar: Dibujo): string {
  const nombre = `forma:${clave}`;
  if (!escena.textures.exists(nombre)) {
    const g = escena.make.graphics({}, false);
    g.translateCanvas(-caja.x, -caja.y);
    dibujar(g);
    g.generateTexture(nombre, Math.ceil(caja.ancho), Math.ceil(caja.alto));
    g.destroy();
  }
  return nombre;
}

/** Imagen de una forma: se coloca y se escala como el Graphics al que sustituye (su (0,0) local es el mismo). */
export function forma(escena: Phaser.Scene, x: number, y: number, clave: string, caja: Caja, dibujar: Dibujo): Phaser.GameObjects.Image {
  return cambiarForma(escena.add.image(x, y, texturaForma(escena, clave, caja, dibujar)), clave, caja, dibujar);
}

/** Cambia la forma de una imagen ya creada (p. ej. otro color al cambiar de estado). */
export function cambiarForma(img: Phaser.GameObjects.Image, clave: string, caja: Caja, dibujar: Dibujo): Phaser.GameObjects.Image {
  return img.setTexture(texturaForma(img.scene, clave, caja, dibujar)).setDisplayOrigin(-caja.x, -caja.y);
}

/** Caja centrada en el origen con un margen para bordes y sombras. */
export function cajaCentrada(ancho: number, alto: number, margen = 16): Caja {
  return { x: -ancho / 2 - margen, y: -alto / 2 - margen, ancho: ancho + margen * 2, alto: alto + margen * 2 };
}
