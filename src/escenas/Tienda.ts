import Phaser from 'phaser';
import { irA, siguiente, type DatosTienda } from './navegacion';
import type { Accesorio, Ranura } from '../contenido';
import { estadoEnTienda } from '../domain/recompensas';
import { ANCHO, ALTO, PALETA } from './estilo';
import type { Partida } from '../partida';
import { cargarArte, texturaChispa } from './recursos';
import { AprendizVisual, cargarAprendiz } from './ui/AprendizVisual';
import { Boton, estiloTexto, panel, sonar } from './ui/base';

const COLUMNAS = 4;
const ANCHO_TARJETA = 430;
const ALTO_TARJETA = 280;
const SEPARACION = 24;

/** Miniatura provisional por ranura hasta que llegue el arte de los Accesorios (#103). */
const ICONO_RANURA: Record<Ranura, string> = { varita: '🪄', sombrero: '🎩', capa: '🧥', bicicleta: '🚲' };

/** La Tienda del Club: se compran Accesorios con Estrellas Azules y quedan Equipados. */
export class EscenaTienda extends Phaser.Scene {
  private datos: DatosTienda = {};
  private partida!: Partida;
  private tarjetas?: Phaser.GameObjects.Container;
  private estrellas!: Phaser.GameObjects.Text;
  private celebrando = false;

  constructor() {
    super('Tienda');
  }

  init(datos: DatosTienda): void {
    this.datos = datos;
    this.celebrando = false;
  }

  preload(): void {
    cargarArte(this, ['fondoArchipielago']);
    cargarAprendiz(this);
  }

  create(): void {
    this.partida = this.registry.get('partida') as Partida;
    this.add.image(ANCHO / 2, ALTO / 2, 'fondoArchipielago').setDisplaySize(ANCHO, ALTO);
    this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, 0x0b0620, 0.6);

    new Boton(this, 170, 76, { ancho: 260, alto: 120, texto: '← Volver', tamano: 44, color: 0xe08a1e, alPulsar: () => this.volver() });
    this.add.text(ANCHO / 2, 76, '🛍️  Tienda del Club', estiloTexto(72, '#ffd45e')).setOrigin(0.5);
    this.add.existing(panel(this, ANCHO - 200, 76, 300, 110));
    this.estrellas = this.add.text(ANCHO - 200, 76, '', estiloTexto(52, PALETA.estrellaAzul)).setOrigin(0.5);

    this.pintarTarjetas();
    this.cameras.main.fadeIn(400, 11, 6, 32);
  }

  private pintarTarjetas(): void {
    this.tarjetas?.destroy();
    this.estrellas.setText(`★ ${this.partida.perfil.tesoro.azules}`);
    const accesorios = [...this.partida.accesorios].sort((a, b) => (a.precio?.azules ?? Infinity) - (b.precio?.azules ?? Infinity));
    const filas = Math.ceil(accesorios.length / COLUMNAS);
    const anchoTotal = COLUMNAS * ANCHO_TARJETA + (COLUMNAS - 1) * SEPARACION;
    const arriba = 170 + ALTO_TARJETA / 2;
    const paso = Math.min(ALTO_TARJETA + SEPARACION, (ALTO - 40 - arriba - ALTO_TARJETA / 2) / Math.max(1, filas - 1));
    this.tarjetas = this.add.container(0, 0);
    accesorios.forEach((a, i) => {
      const x = (ANCHO - anchoTotal) / 2 + ANCHO_TARJETA / 2 + (i % COLUMNAS) * (ANCHO_TARJETA + SEPARACION);
      const y = arriba + Math.floor(i / COLUMNAS) * paso;
      this.tarjetas!.add(this.tarjeta(a, x, y));
    });
  }

  private tarjeta(a: Accesorio, x: number, y: number): Phaser.GameObjects.Container {
    const estado = estadoEnTienda(this.partida.perfil.tesoro, a);
    const c = this.add.container(x, y);
    const w = ANCHO_TARJETA;
    const h = ALTO_TARJETA;
    c.add(panel(this, 0, 0, w, h, estado.tipo === 'tuyo' ? 0x4b2f8f : 0x2a1a5e));
    c.add(this.miniatura(a, -w / 2 + 85, -h / 2 + 85, 60));
    c.add(
      this.add
        .text(-w / 2 + 165, -h / 2 + 85, a.nombre, { ...estiloTexto(32), wordWrap: { width: w - 200 } })
        .setOrigin(0, 0.5),
    );
    const abajo = h / 2 - 80;
    if (estado.tipo === 'comprable') {
      c.add(this.add.text(-w / 2 + 40, abajo, `★ ${estado.precio}`, estiloTexto(44, PALETA.estrellaAzul)).setOrigin(0, 0.5));
      c.add(new Boton(this, w / 2 - 125, abajo, { ancho: 210, alto: 120, texto: 'Comprar', tamano: 40, color: 0x2e8b57, alPulsar: () => this.comprar(a) }));
    } else if (estado.tipo === 'faltan') {
      c.add(this.add.text(-w / 2 + 40, abajo - 22, `★ ${estado.precio}`, estiloTexto(44, PALETA.estrellaAzul)).setOrigin(0, 0.5));
      c.add(this.add.text(-w / 2 + 40, abajo + 30, `Te faltan ${estado.faltan} ★`, estiloTexto(26, '#c8bff0')).setOrigin(0, 0.5));
      const boton = new Boton(this, w / 2 - 125, abajo, { ancho: 210, alto: 120, texto: 'Comprar', tamano: 40, color: 0x2e8b57, alPulsar: () => undefined });
      boton.habilitar(false);
      c.add(boton);
    } else if (estado.tipo === 'tuyo') {
      c.add(this.add.text(0, abajo, '¡Ya es tuyo!', estiloTexto(44, '#ffd45e')).setOrigin(0.5));
    } else {
      c.add(this.add.text(0, abajo - 10, '🔒 Solo lo da el\nGuardián del Templo', { ...estiloTexto(30, '#c8bff0'), align: 'center' }).setOrigin(0.5));
    }
    return c;
  }

  private miniatura(a: Accesorio, x: number, y: number, radio: number): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    c.add(this.add.circle(0, 0, radio, PALETA.contornoHex, 0.9).setStrokeStyle(5, PALETA.luzCalida, 0.9));
    c.add(this.add.text(0, 2, ICONO_RANURA[a.ranura], { fontSize: `${Math.round(radio * 1.1)}px` }).setOrigin(0.5));
    return c;
  }

  private comprar(a: Accesorio): void {
    if (this.celebrando) return;
    const r = this.partida.comprar(a.id);
    if (!r.ok) return;
    this.pintarTarjetas();
    this.celebrar(a);
  }

  /** Celebración breve: el Aprendiz con su Accesorio nuevo, partículas y sonido de Estrellas. */
  private celebrar(a: Accesorio): void {
    this.celebrando = true;
    sonar(this, 'estrella');
    const capa = this.add.container(0, 0).setDepth(50);
    const fondo = this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, 0x0b0620, 0.8).setInteractive();
    capa.add(fondo);
    capa.add(panel(this, ANCHO / 2, ALTO / 2, 900, 760, 0x4b2f8f));
    const aprendiz = new AprendizVisual(this, ANCHO / 2 - 150, ALTO / 2 + 230, this.partida.aprendiz.apariencia, 440);
    capa.add(aprendiz);
    capa.add(this.miniatura(a, ANCHO / 2 + 190, ALTO / 2 + 20, 110));
    capa.add(this.add.text(ANCHO / 2 + 190, ALTO / 2 + 170, a.nombre, { ...estiloTexto(34), align: 'center', wordWrap: { width: 360 } }).setOrigin(0.5));
    capa.add(this.add.text(ANCHO / 2, ALTO / 2 - 300, '¡Ya lo llevas puesto!', estiloTexto(64, '#ffd45e')).setOrigin(0.5));
    const chispas = this.add.particles(ANCHO / 2, ALTO / 2 - 300, texturaChispa(this), {
      speed: { min: 200, max: 520 },
      angle: { min: 0, max: 360 },
      lifespan: 1100,
      scale: { start: 1.4, end: 0 },
      tint: [PALETA.luzCalida, 0x7ab8ff, 0xffffff],
      blendMode: Phaser.BlendModes.ADD,
      emitting: false,
    });
    capa.add(chispas);
    chispas.explode(60);
    capa.setAlpha(0);
    this.tweens.add({ targets: capa, alpha: 1, duration: 300 });
    const cerrar = new Boton(this, ANCHO / 2 + 190, ALTO / 2 + 290, { ancho: 320, alto: 120, texto: '¡Genial!', tamano: 48, color: 0x2e8b57, alPulsar: () => {
      capa.destroy();
      this.celebrando = false;
    } });
    capa.add(cerrar);
  }

  private volver(): void {
    if (this.celebrando) return;
    irA(this, siguiente(this.datos.volver));
  }
}
