import Phaser from 'phaser';
import { islasDelArchipielago, puntoDeVuelo, type IslaEnMapa, type Punto } from '../domain/archipielago';
import { nivelAprendiza } from '../domain/recompensas';
import { ANCHO, ALTO, PALETA } from './estilo';
import type { Partida } from './partida';
import { instalarAccesoFamilia } from './ui/accesoFamilia';
import { cargarArte, texturaChispa } from './recursos';
import { estiloTexto, panel, sonar } from './ui/base';

const CLAVE_ULTIMA_ISLA = 'ultimaIsla';
const ANCHO_BICI = 210;

/** Mapa del Archipiélago: las Islas de los Grimorios activos y la Bicicleta Voladora. */
export class EscenaArchipielago extends Phaser.Scene {
  private partida!: Partida;
  private bici!: Phaser.GameObjects.Image;
  private volando = false;

  constructor() {
    super('Archipielago');
  }

  init(): void {
    this.volando = false;
  }

  preload(): void {
    cargarArte(this, ['fondoArchipielago', 'bicicleta']);
  }

  create(): void {
    this.partida = this.registry.get('partida') as Partida;
    const fondo = this.add.image(ANCHO / 2, ALTO / 2, 'fondoArchipielago').setDisplaySize(ANCHO * 1.04, ALTO * 1.04);
    this.tweens.add({ targets: fondo, y: fondo.y - 14, duration: 3200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.luciernagas();

    const islas = islasDelArchipielago(this.partida.catalogo.grimorios);
    islas.forEach((m, i) => this.crearIsla(m, i));

    const ultima = this.registry.get(CLAVE_ULTIMA_ISLA) as string | undefined;
    const inicio = islas.find((m) => m.isla.id === ultima);
    const p = inicio ? this.anclaBici(inicio) : { x: ANCHO * 0.5, y: ALTO * 0.88 };
    this.bici = this.add.image(p.x, p.y, 'bicicleta').setDepth(20);
    this.bici.setScale(ANCHO_BICI / this.bici.width);
    this.tweens.add({ targets: this.bici, angle: { from: -3, to: 3 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.crearMarcador();
    this.cameras.main.fadeIn(400, 11, 6, 32);
  }

  private aPantalla(p: Punto): Punto {
    return { x: p.x * ANCHO, y: p.y * ALTO };
  }

  private anclaBici(m: IslaEnMapa): Punto {
    const { x, y } = this.aPantalla(m.posicion);
    return { x: x - 40, y: y - 150 };
  }

  private crearIsla(m: IslaEnMapa, indice: number): void {
    const { x, y } = this.aPantalla(m.posicion);
    const halo = this.add.ellipse(x, y, 380, 300, PALETA.luzCalida, 0.12).setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: halo, alpha: 0.03, scale: 1.15, duration: 1600 + indice * 200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    const etiqueta = this.add
      .text(x, y + 200, m.isla.nombre, { ...estiloTexto(32), align: 'center', wordWrap: { width: 380 } })
      .setOrigin(0.5)
      .setDepth(15);
    etiqueta.setBackgroundColor('#1a0f3dcc').setPadding(18, 6, 18, 8);
    this.tweens.add({ targets: [etiqueta], y: etiqueta.y - 12, duration: 1800 + indice * 250, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.add.zone(x, y + 40, 400, 480).setInteractive({ useHandCursor: true }).setDepth(25).on('pointerdown', () => this.volar(m));
  }

  /** La Bicicleta Voladora vuela en arco hasta la Isla, dejando una estela de luz. */
  private volar(m: IslaEnMapa): void {
    if (this.volando) return;
    this.volando = true;
    this.registry.set(CLAVE_ULTIMA_ISLA, m.isla.id);
    sonar(this, 'acierto');

    const origen = { x: this.bici.x, y: this.bici.y };
    const destino = this.anclaBici(m);
    this.bici.setFlipX(destino.x < origen.x);
    const estela = this.add.particles(0, 0, texturaChispa(this), {
      follow: this.bici,
      followOffset: { x: destino.x < origen.x ? 80 : -80, y: 30 },
      lifespan: 700,
      speed: { min: 5, max: 40 },
      scale: { start: 1.1, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: [PALETA.luzCalida, PALETA.luciernaga, 0xffffff],
      blendMode: Phaser.BlendModes.ADD,
      frequency: 18,
    }).setDepth(19);

    const arco = { t: 0 };
    const distancia = Phaser.Math.Distance.BetweenPoints(origen, destino);
    this.tweens.add({
      targets: arco,
      t: 1,
      duration: Math.min(2200, 900 + distancia * 1.2),
      ease: 'Sine.inOut',
      onUpdate: () => {
        const p = puntoDeVuelo(origen, destino, arco.t, Math.max(120, distancia * 0.35));
        this.bici.setPosition(p.x, p.y);
      },
      onComplete: () => {
        estela.stop();
        this.cameras.main.fadeOut(400, 11, 6, 32);
        this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Isla', { isla: m.isla.id }));
      },
    });
  }

  private crearMarcador(): void {
    const { tesoro } = this.partida.perfil;
    const nivel = nivelAprendiza(tesoro.xp);
    const c = this.add.container(0, 0).setDepth(40);
    c.add(panel(this, 330, 70, 600, 110));
    c.add(this.add.text(60, 70, 'El Archipiélago', estiloTexto(40, '#ffd45e')).setOrigin(0, 0.5));
    instalarAccesoFamilia(this, this.add.zone(330, 70, 600, 110).setDepth(41));

    c.add(panel(this, ANCHO - 330, 70, 600, 110));
    c.add(this.add.text(ANCHO - 600, 52, `Nivel ${nivel.nivel}`, estiloTexto(36)).setOrigin(0, 0.5));
    const barra = this.add.graphics();
    barra.fillStyle(PALETA.contornoHex, 1).fillRoundedRect(ANCHO - 600, 80, 240, 22, 11);
    barra.fillStyle(PALETA.luciernaga, 1).fillRoundedRect(ANCHO - 600, 80, Math.max(22, 240 * nivel.progreso), 22, 11);
    c.add(barra);
    c.add(this.add.text(ANCHO - 330, 70, `★ ${tesoro.azules}`, estiloTexto(44, '#7ab8ff')).setOrigin(0, 0.5));
    c.add(this.add.text(ANCHO - 170, 70, `★ ${tesoro.rojas}`, estiloTexto(44, '#ff7a8a')).setOrigin(0, 0.5));
  }

  private luciernagas(): void {
    for (let i = 0; i < 26; i++) {
      const x = Phaser.Math.Between(0, ANCHO);
      const y = Phaser.Math.Between(ALTO * 0.2, ALTO);
      const luz = this.add.circle(x, y, 5, PALETA.luciernaga).setDepth(18).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: luz,
        x: x + Phaser.Math.Between(-140, 140),
        y: y + Phaser.Math.Between(-100, 100),
        alpha: { from: 0.15, to: 1 },
        duration: Phaser.Math.Between(2500, 5000),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
    }
  }
}
