import type Phaser from 'phaser';

/** Claves de textura → archivo en public/arte. */
export const ARTE = {
  fondoIsla: 'arte/fondo-isla-dinosaurios.webp',
  fondoArchipielago: 'arte/fondo-archipielago.webp',
  aprendiza: 'arte/aprendiza.webp',
  cuervo: 'arte/cuervo.webp',
  braquiosaurio: 'arte/braquiosaurio.webp',
  triceratops: 'arte/triceratops.webp',
  cofre: 'arte/cofre.webp',
  puertaRunica: 'arte/puerta-runica.webp',
  puente: 'arte/puente.webp',
  medallon: 'arte/medallon.webp',
  bicicleta: 'arte/bicicleta.webp',
} as const;

export type ClaveArte = keyof typeof ARTE;

export function cargarArte(escena: Phaser.Scene, claves: readonly ClaveArte[] = Object.keys(ARTE) as ClaveArte[]): void {
  for (const clave of claves) {
    if (!escena.textures.exists(clave)) escena.load.image(clave, ARTE[clave]);
  }
}

/** Textura circular suave para partículas, generada una sola vez. */
export function texturaChispa(escena: Phaser.Scene): string {
  const clave = 'chispa';
  if (!escena.textures.exists(clave)) {
    const g = escena.make.graphics({}, false);
    for (let r = 16; r > 0; r -= 2) {
      g.fillStyle(0xffffff, (1 - r / 16) * 0.5 + 0.1);
      g.fillCircle(16, 16, r);
    }
    g.generateTexture(clave, 32, 32);
    g.destroy();
  }
  return clave;
}
