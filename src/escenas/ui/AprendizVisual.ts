import Phaser from 'phaser';
import { OPCIONES_APARIENCIA, type Apariencia, type ColorOjos, type ColorPelo, type Piel } from '../../domain/perfil';
import { ANCLAJES_CUERPO, ANCLAJES_PELO } from './anclajesAprendiz';

export const TONO_PIEL: Record<Piel, number> = {
  'piel-1': 0xffe6d6,
  'piel-2': 0xf6cfae,
  'piel-3': 0xdca57c,
  'piel-4': 0xa8724c,
  'piel-5': 0x74492f,
};
export const TONO_PELO: Record<ColorPelo, number> = {
  negro: 0x3b3346,
  'castano-oscuro': 0x6a4430,
  castano: 0x9c6a3e,
  rubio: 0xffdc86,
  pelirrojo: 0xe0703a,
  lila: 0xc39cf0,
};
export const TONO_OJOS: Record<ColorOjos, number> = {
  marron: 0x6b4128,
  avellana: 0x9a7a2e,
  verde: 0x3f8f4e,
  azul: 0x3a7fd0,
};

/** Claves de textura → archivo del arte modular del Aprendiz (public/arte/aprendiz). */
function arteAprendiz(): Record<string, string> {
  const arte: Record<string, string> = {};
  for (const g of OPCIONES_APARIENCIA.genero) {
    arte[`aprendiz-ala-${g}`] = `arte/aprendiz/ala-${g}.webp`;
    arte[`aprendiz-cuerpo-${g}`] = `arte/aprendiz/cuerpo-${g}.webp`;
    arte[`aprendiz-piel-${g}`] = `arte/aprendiz/piel-${g}.webp`;
    arte[`aprendiz-sombrero-${g}`] = `arte/aprendiz/sombrero-${g}.webp`;
  }
  for (const p of OPCIONES_APARIENCIA.peinado) arte[`aprendiz-pelo-${p}`] = `arte/aprendiz/pelo-${p}.webp`;
  return arte;
}

/** Carga las capas del Aprendiz. Llamar en `preload`. */
export function cargarAprendiz(escena: Phaser.Scene): void {
  for (const [clave, ruta] of Object.entries(arteAprendiz())) {
    if (!escena.textures.exists(clave)) escena.load.image(clave, ruta);
  }
}

/**
 * El Aprendiz compuesto por capas a partir de una Apariencia: ala trasera → piel → vestuario ↔ pelo → sombrero → ojos.
 * El origen es el centro de los pies; respira suave y parpadea cada 3–5 s.
 */
export class AprendizVisual extends Phaser.GameObjects.Container {
  private readonly figura: Phaser.GameObjects.Container;
  private readonly ojos: Phaser.GameObjects.Graphics;
  private readonly baseScaleY: number;

  constructor(escena: Phaser.Scene, x: number, y: number, apariencia: Apariencia, alto: number) {
    super(escena, x, y);
    const { genero } = apariencia;
    const a = ANCLAJES_CUERPO[genero];
    const pelo = ANCLAJES_PELO[apariencia.peinado];
    const escalaPelo = a.caraAncho / ANCLAJES_CUERPO.chica.caraAncho;

    const ala = escena.add.image(0, 0, `aprendiz-ala-${genero}`).setOrigin(0.5, 1);
    const capaPelo = escena.add
      .image(a.caraX, a.caraArriba, `aprendiz-pelo-${apariencia.peinado}`)
      .setOrigin(pelo.origenX, pelo.origenY)
      .setScale(escalaPelo)
      .setTint(TONO_PELO[apariencia.colorPelo]);
    const piel = escena.add.image(0, 0, `aprendiz-piel-${genero}`).setOrigin(0.5, 1).setTint(TONO_PIEL[apariencia.piel]);
    const cuerpo = escena.add.image(0, 0, `aprendiz-cuerpo-${genero}`).setOrigin(0.5, 1);
    const sombrero = escena.add.image(0, 0, `aprendiz-sombrero-${genero}`).setOrigin(0.5, 1);

    const altoCara = a.caraAbajo - a.caraArriba;
    this.ojos = escena.add.graphics({ x: a.caraX, y: a.caraArriba + altoCara * 0.44 });
    const r = a.caraAncho * 0.085;
    for (const s of [-1, 1]) {
      const ox = s * a.caraAncho * 0.21;
      this.ojos.fillStyle(0x2a1a3e, 1).fillEllipse(ox, 0, r * 2.2, r * 2.6);
      this.ojos.fillStyle(TONO_OJOS[apariencia.colorOjos], 1).fillEllipse(ox, r * 0.15, r * 1.6, r * 1.9);
      this.ojos.fillStyle(0x1a1024, 1).fillCircle(ox, r * 0.25, r * 0.5);
      this.ojos.fillStyle(0xffffff, 1).fillCircle(ox - r * 0.3, -r * 0.35, r * 0.38);
    }

    const capas = pelo.detras
      ? [ala, capaPelo, piel, cuerpo, sombrero, this.ojos]
      : [ala, piel, cuerpo, capaPelo, sombrero, this.ojos];
    this.figura = escena.add.container(0, 0, capas);
    this.add(this.figura);
    this.baseScaleY = alto / a.alto;
    this.figura.setScale(this.baseScaleY);
    escena.add.existing(this);

    escena.tweens.add({ targets: this.figura, scaleY: this.baseScaleY * 1.02, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.programarParpadeo();
  }

  /** Mira hacia la izquierda (espejo) o la derecha. */
  mirarIzquierda(izquierda: boolean): this {
    this.figura.scaleX = Math.abs(this.figura.scaleX) * (izquierda ? -1 : 1);
    return this;
  }

  private programarParpadeo(): void {
    this.scene.time.delayedCall(Phaser.Math.Between(3000, 5000), () => {
      if (!this.active) return;
      this.scene.tweens.add({ targets: this.ojos, scaleY: 0.1, duration: 80, yoyo: true, onComplete: () => this.programarParpadeo() });
    });
  }
}
