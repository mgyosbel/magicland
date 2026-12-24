import Phaser from 'phaser';
import { OPCIONES_APARIENCIA, type Apariencia, type ColorOjos, type ColorPelo, type Piel } from '../../domain/perfil';
import { ANCLAJES_CUERPO, ANCLAJES_PELO } from './anclajesAprendiz';
import { cajaCentrada, forma } from './forma';
import { archivosAccesorios, capasAprendiz, type Equipados } from './capasAprendiz';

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
 * Carga las texturas de los Accesorios Equipados que falten; en `preload` se suman a la carga de la escena.
 * Si falta un archivo, el Aprendiz se queda con su aspecto base en esa ranura.
 */
export function cargarAccesorios(escena: Phaser.Scene, genero: Apariencia['genero'], equipados: Equipados): Promise<boolean> {
  return cargarArchivos(escena, archivosAccesorios(genero, equipados));
}

/** Carga las texturas que falten; resuelve `true` si hubo que cargar alguna. */
export function cargarArchivos(escena: Phaser.Scene, archivos: [string, string][]): Promise<boolean> {
  const faltan = archivos.filter(([clave]) => !escena.textures.exists(clave));
  if (faltan.length === 0) return Promise.resolve(false);
  for (const [clave, ruta] of faltan) escena.load.image(clave, ruta);
  return new Promise((resolver) => {
    escena.load.once(Phaser.Loader.Events.COMPLETE, () => resolver(true));
    if (!escena.load.isLoading()) escena.load.start();
  });
}

/**
 * El Aprendiz compuesto por capas a partir de una Apariencia y sus Accesorios Equipados (orden en `capasAprendiz`).
 * El origen es el centro de los pies; respira suave y parpadea cada 3–5 s.
 */
export class AprendizVisual extends Phaser.GameObjects.Container {
  private readonly figura: Phaser.GameObjects.Container;
  private ojos!: Phaser.GameObjects.Image;
  private baseScaleY = 1;
  private respiracion?: Phaser.Tweens.Tween;
  private parpadeo?: Phaser.Time.TimerEvent;
  private apariencia!: Apariencia;
  private equipados: Equipados = {};

  constructor(
    escena: Phaser.Scene,
    x: number,
    y: number,
    apariencia: Apariencia,
    private readonly alto: number,
    equipados: Equipados = {},
  ) {
    super(escena, x, y);
    this.figura = escena.add.container(0, 0);
    this.add(this.figura);
    escena.add.existing(this);
    this.aplicar(apariencia, equipados);
    this.programarParpadeo();
  }

  /** Cambia la Apariencia (y lo Equipado, si se indica) sin crear un Aprendiz nuevo (reutiliza tweens y temporizadores). */
  aplicar(apariencia: Apariencia, equipados: Equipados = this.equipados): this {
    const igual = this.apariencia && JSON.stringify([this.apariencia, this.equipados]) === JSON.stringify([apariencia, equipados]);
    if (igual) return this;
    this.apariencia = { ...apariencia };
    this.equipados = { ...equipados };
    this.dibujar();
    void cargarAccesorios(this.scene, apariencia.genero, equipados).then((cargados) => cargados && this.active && this.dibujar());
    return this;
  }

  private dibujar(): void {
    const apariencia = this.apariencia;
    const escena = this.scene;
    const izquierda = this.figura.scaleX < 0;
    this.figura.removeAll(true);
    const { genero } = apariencia;
    const a = ANCLAJES_CUERPO[genero];
    const pelo = ANCLAJES_PELO[apariencia.peinado];
    const escalaPelo = a.caraAncho / ANCLAJES_CUERPO.chica.caraAncho;

    const capaPelo = escena.add
      .image(a.caraX, a.caraArriba, `aprendiz-pelo-${apariencia.peinado}`)
      .setOrigin(pelo.origenX, pelo.origenY)
      .setScale(escalaPelo)
      .setTint(TONO_PELO[apariencia.colorPelo]);

    const altoCara = a.caraAbajo - a.caraArriba;
    const r = a.caraAncho * 0.085;
    const caja = cajaCentrada(a.caraAncho * 0.42 + r * 2.2, r * 2.6, 8);
    this.ojos = forma(escena, a.caraX, a.caraArriba + altoCara * 0.44, `ojos:${genero}:${apariencia.colorOjos}`, caja, (g) => {
      for (const s of [-1, 1]) {
        const ox = s * a.caraAncho * 0.21;
        g.fillStyle(0x2a1a3e, 1).fillEllipse(ox, 0, r * 2.2, r * 2.6);
        g.fillStyle(TONO_OJOS[apariencia.colorOjos], 1).fillEllipse(ox, r * 0.15, r * 1.6, r * 1.9);
        g.fillStyle(0x1a1024, 1).fillCircle(ox, r * 0.25, r * 0.5);
        g.fillStyle(0xffffff, 1).fillCircle(ox - r * 0.3, -r * 0.35, r * 0.38);
      }
    });

    const capas = capasAprendiz(genero, !!pelo.detras, this.equipados, (clave) => escena.textures.exists(clave));
    this.figura.add(
      capas.map((c) => {
        if (c.tipo === 'pelo') return capaPelo;
        if (c.tipo === 'ojos') return this.ojos;
        // Explícito: las miniaturas añaden a estas texturas un marco recortado, que Phaser tomaría por defecto.
        const imagen = escena.add.image(0, 0, c.clave!, '__BASE').setOrigin(0.5, 1);
        return c.tipo === 'piel' ? imagen.setTint(TONO_PIEL[apariencia.piel]) : imagen;
      }),
    );
    const escala = this.alto / a.alto;
    if (escala !== this.baseScaleY || !this.respiracion) {
      this.baseScaleY = escala;
      this.respiracion?.remove();
      this.figura.setScale(izquierda ? -escala : escala, escala);
      this.respiracion = escena.tweens.add({ targets: this.figura, scaleY: escala * 1.02, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  }

  /** Mira hacia la izquierda (espejo) o la derecha. */
  get miraIzquierda(): boolean {
    return this.figura.scaleX < 0;
  }

  mirarIzquierda(izquierda: boolean): this {
    this.figura.scaleX = Math.abs(this.figura.scaleX) * (izquierda ? -1 : 1);
    return this;
  }

  override destroy(fromScene?: boolean): void {
    this.respiracion?.remove();
    this.parpadeo?.remove();
    if (this.ojos) this.scene?.tweens.killTweensOf(this.ojos);
    super.destroy(fromScene);
  }

  private programarParpadeo(): void {
    this.parpadeo = this.scene.time.delayedCall(Phaser.Math.Between(3000, 5000), () => {
      if (!this.active) return;
      const ojos = this.ojos;
      this.scene.tweens.add({ targets: ojos, scaleY: 0.1, duration: 80, yoyo: true, onComplete: () => this.active && this.programarParpadeo() });
    });
  }
}
