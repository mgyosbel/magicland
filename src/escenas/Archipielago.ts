import Phaser from 'phaser';
import { destinos, irA, type Destino } from './navegacion';
import { islasDelArchipielago, PARADA_TIENDA, puntoDeVuelo, type IslaEnMapa, type Punto } from '../domain/archipielago';
import { ANCHO, ALTO, PALETA } from './estilo';
import type { Partida } from '../partida';
import { cargarArte, texturaChispa } from './recursos';
import { AprendizVisual, cargarAccesorios, cargarAprendiz } from './ui/AprendizVisual';
import { cargarCriaturas, crearAcompanante } from './ui/arteCriaturas';
import { Boton, estiloTexto, sonar } from './ui/base';
import { mostrarAvisoVersion } from './ui/AvisoVersion';
import { crearMarcador } from './ui/Marcador';
import { BicicletaVisual } from './ui/BicicletaVisual';
import { crearBotonBaul } from './ui/BotonBaul';

const CLAVE_ULTIMA_ISLA = 'ultimaIsla';
const ID_TIENDA = 'tienda';
const ANCHO_BICI = 210;

/** Mapa del Archipiélago: las Islas de los Grimorios activos y la Bicicleta Voladora. */
export class EscenaArchipielago extends Phaser.Scene {
  private partida!: Partida;
  private bici!: Phaser.GameObjects.Container;
  private volando = false;

  constructor() {
    super('Archipielago');
  }

  init(): void {
    this.volando = false;
  }

  preload(): void {
    cargarArte(this, ['fondoArchipielago', 'bicicleta', 'tiendaClub', 'baul']);
    cargarAprendiz(this);
    const partida = this.registry.get('partida') as Partida;
    void cargarAccesorios(this, partida.genero, partida.accesoriosEquipados);
    cargarCriaturas(this, partida.islas);
  }

  create(): void {
    this.partida = this.registry.get('partida') as Partida;
    const fondo = this.add.image(ANCHO / 2, ALTO / 2, 'fondoArchipielago').setDisplaySize(ANCHO * 1.04, ALTO * 1.04);
    this.tweens.add({ targets: fondo, y: fondo.y - 14, duration: 3200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.luciernagas();

    const islas = islasDelArchipielago(this.partida.catalogo.grimorios);
    islas.forEach((m, i) => this.crearIsla(m, i));
    this.crearTienda();

    const ultima = this.registry.get(CLAVE_ULTIMA_ISLA) as string | undefined;
    const inicio = islas.find((m) => m.isla.id === ultima);
    const p = ultima === ID_TIENDA ? this.anclaTienda() : inicio ? this.anclaBici(inicio) : { x: ANCHO * 0.5, y: ALTO * 0.88 };
    // El Aprendiz va sentado en el sillín, por detrás del cuadro de la Bicicleta.
    const equipados = this.partida.accesoriosEquipados;
    const bicicleta = new BicicletaVisual(this, 0, 0, ANCHO_BICI, equipados);
    const aprendiz = new AprendizVisual(this, -ANCHO_BICI * 0.12, ANCHO_BICI * 0.12, this.partida.aprendiz.apariencia, 150, equipados);
    this.bici = this.add.container(p.x, p.y, [aprendiz, bicicleta]).setDepth(20);
    this.tweens.add({ targets: this.bici, angle: { from: -3, to: 3 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    crearAcompanante(this, this.partida, this.bici, { detras: ANCHO_BICI * 0.75, abajo: ANCHO_BICI * 0.32, tamano: 110, profundidad: 21, mirandoIzquierda: () => this.bici.scaleX < 0 });

    this.crearMarcador();
    crearBotonBaul(this, 150, 190, destinos.archipielago(), () => !this.volando).setDepth(40);
    mostrarAvisoVersion(this, ANCHO / 2, 70);
    void this.crearCambiar();
    this.cameras.main.fadeIn(400, 11, 6, 32);
  }

  /** Botón pequeño para volver al Selector de Perfiles; solo si hay 2 o más Perfiles. */
  private async crearCambiar(): Promise<void> {
    const perfiles = await this.partida.listarPerfiles();
    if (perfiles.length < 2 || !this.scene.isActive()) return;
    new Boton(this, 150, ALTO - 80, {
      ancho: 220,
      alto: 90,
      texto: 'cambiar',
      tamano: 40,
      alPulsar: () => !this.volando && irA(this, destinos.selector()),
    }).setDepth(40);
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

    this.add
      .zone(x, y + 40, 400, 480)
      .setInteractive({ useHandCursor: true })
      .setDepth(25)
      .on('pointerdown', () => this.volar(m.isla.id, this.anclaBici(m), destinos.isla(m.isla.id)));
  }

  private anclaTienda(): Punto {
    const { x, y } = this.aPantalla(PARADA_TIENDA);
    return { x: x - 230, y: y - 10 };
  }

  /** Parada de la Tienda del Club. */
  private crearTienda(): void {
    const { x, y } = this.aPantalla(PARADA_TIENDA);
    const halo = this.add.ellipse(x, y, 300, 200, PALETA.luzCalida, 0.14).setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: halo, alpha: 0.04, scale: 1.15, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const tienda = this.add.image(x, y, 'tiendaClub').setDepth(10);
    tienda.setScale(220 / tienda.width);
    this.tweens.add({ targets: tienda, y: y - 10, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const etiqueta = this.add.text(x, y + 120, 'Tienda del Club', estiloTexto(32)).setOrigin(0.5).setDepth(15);
    etiqueta.setBackgroundColor('#1a0f3dcc').setPadding(18, 6, 18, 8);
    this.add
      .zone(x, y + 30, 320, 300)
      .setInteractive({ useHandCursor: true })
      .setDepth(25)
      .on('pointerdown', () => this.volar(ID_TIENDA, this.anclaTienda(), destinos.tienda()));
  }

  /** La Bicicleta Voladora vuela en arco hasta una parada, dejando una estela de luz. */
  private volar(parada: string, destino: Punto, alLlegar: Destino): void {
    if (this.volando) return;
    this.volando = true;
    this.registry.set(CLAVE_ULTIMA_ISLA, parada);
    sonar(this, 'acierto');

    const origen = { x: this.bici.x, y: this.bici.y };
    this.bici.scaleX = destino.x < origen.x ? -1 : 1;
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
        this.cameras.main.once('camerafadeoutcomplete', () => irA(this, alLlegar));
      },
    });
  }

  private crearMarcador(): void {
    crearMarcador(this, this.partida.perfil.tesoro, this.add.text(60, 70, 'El Archipiélago', estiloTexto(40, '#ffd45e')));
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
