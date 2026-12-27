import Phaser from 'phaser';
import { irA, siguiente, type DatosTienda } from './navegacion';
import type { Accesorio, Isla } from '../contenido';
import { MISIONES_PARA_ECLOSIONAR, type EstadoHuevo } from '../domain/criaturas';
import { estadoEnTienda, type Moneda } from '../domain/recompensas';
import { ANCHO, ALTO, PALETA } from './estilo';
import type { Partida } from '../partida';
import { cargarArte, claveArteGrimorio, texturaChispa } from './recursos';
import { AprendizVisual, cargarAccesorios, cargarAprendiz } from './ui/AprendizVisual';
import { Boton, estiloTexto, panel, sonar } from './ui/base';
import { cargarCriaturas, claveHuevo, imagenCriatura } from './ui/arteCriaturas';
import { cargarMiniaturas, miniaturaAccesorio } from './ui/MiniaturaAccesorio';
import { acotarPagina, paginar } from './ui/paginar';

const COLUMNAS = 4;
const FILAS = 2;
const ANCHO_TARJETA = 430;
const ALTO_TARJETA = 280;
const SEPARACION = 24;

/** Primero lo que se paga en Azules, luego en Rojas y luego en Verdes y luego en Doradas; dentro de cada moneda, de más barato a más caro. Los del Jefe, al final. */
function ordenPrecio(a: Accesorio): number {
  if (!a.precio) return Infinity;
  if (a.precio.doradas !== undefined) return 3e6 + a.precio.doradas;
  if (a.precio.verdes !== undefined) return 2e6 + a.precio.verdes;
  return a.precio.rojas !== undefined ? 1e6 + a.precio.rojas : (a.precio.azules ?? 0);
}

/** Lo que se vende: un Accesorio, el Huevo de una Isla o la Llave Mágica de su Rincón Secreto. */
type Articulo = { tipo: 'accesorio'; accesorio: Accesorio } | { tipo: 'huevo'; isla: Isla } | { tipo: 'llave'; isla: Isla };

const COLOR_MONEDA: Record<Moneda, string> = {
  azules: PALETA.estrellaAzul,
  rojas: PALETA.estrellaRoja,
  verdes: PALETA.estrellaVerde,
  doradas: PALETA.estrellaDorada,
};

/** La Tienda del Club: se compran Accesorios, Huevos de Criatura y Llaves Mágicas con Estrellas Azules, Rojas, Verdes o Doradas. */
export class EscenaTienda extends Phaser.Scene {
  private datos: DatosTienda = {};
  private partida!: Partida;
  private tarjetas?: Phaser.GameObjects.Container;
  private estrellas!: Record<Moneda, Phaser.GameObjects.Text>;
  private celebrando = false;
  private pagina = 0;

  constructor() {
    super('Tienda');
  }

  init(datos: DatosTienda): void {
    this.datos = datos;
    this.celebrando = false;
    this.pagina = 0;
  }

  preload(): void {
    cargarArte(this, ['fondoArchipielago']);
    cargarAprendiz(this);
    const partida = this.registry.get('partida') as Partida;
    void cargarAccesorios(this, partida.genero, partida.accesoriosEquipados);
    cargarMiniaturas(this, partida.genero, partida.accesorios);
    cargarCriaturas(this, partida.islas);
    for (const isla of partida.llavesEnTienda) {
      const clave = claveArteGrimorio(isla.rincon!.llave.arte);
      if (!this.textures.exists(clave)) this.load.image(clave, clave);
    }
  }

  create(): void {
    this.partida = this.registry.get('partida') as Partida;
    this.add.image(ANCHO / 2, ALTO / 2, 'fondoArchipielago').setDisplaySize(ANCHO, ALTO);
    this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, 0x0b0620, 0.6);

    new Boton(this, 170, 76, { ancho: 260, alto: 120, texto: '← Volver', tamano: 44, color: 0xe08a1e, alPulsar: () => this.volver() });
    this.add.text(ANCHO / 2, 76, '🛍️  Tienda del Club', estiloTexto(72, '#ffd45e')).setOrigin(0.5);
    this.add.existing(panel(this, ANCHO - 310, 76, 580, 110));
    this.estrellas = {
      azules: this.add.text(ANCHO - 525, 76, '', estiloTexto(44, COLOR_MONEDA.azules)).setOrigin(0.5),
      rojas: this.add.text(ANCHO - 382, 76, '', estiloTexto(44, COLOR_MONEDA.rojas)).setOrigin(0.5),
      verdes: this.add.text(ANCHO - 239, 76, '', estiloTexto(44, COLOR_MONEDA.verdes)).setOrigin(0.5),
      doradas: this.add.text(ANCHO - 96, 76, '', estiloTexto(44, COLOR_MONEDA.doradas)).setOrigin(0.5),
    };

    this.pintarTarjetas();
    this.cameras.main.fadeIn(400, 11, 6, 32);
  }

  private pintarTarjetas(): void {
    this.tarjetas?.destroy();
    const tesoro = this.partida.perfil.tesoro;
    this.estrellas.azules.setText(`★ ${tesoro.azules}`);
    this.estrellas.rojas.setText(`★ ${tesoro.rojas}`);
    this.estrellas.verdes.setText(`★ ${tesoro.verdes}`);
    this.estrellas.doradas.setText(`★ ${tesoro.doradas}`);
    const llaves: Articulo[] = this.partida.llavesEnTienda.map((isla) => ({ tipo: 'llave', isla }));
    const huevos: Articulo[] = this.partida.islas.filter((i) => i.huevo).map((isla) => ({ tipo: 'huevo', isla }));
    const accesorios: Articulo[] = [...this.partida.accesorios]
      .sort((a, b) => ordenPrecio(a) - ordenPrecio(b))
      .map((accesorio) => ({ tipo: 'accesorio', accesorio }));
    const paginas = paginar([...llaves, ...huevos, ...accesorios], COLUMNAS * FILAS);
    this.pagina = acotarPagina(this.pagina, paginas.length);
    const anchoTotal = COLUMNAS * ANCHO_TARJETA + (COLUMNAS - 1) * SEPARACION;
    const arriba = 200 + ALTO_TARJETA / 2;
    const paso = ALTO_TARJETA + SEPARACION;
    this.tarjetas = this.add.container(0, 0);
    paginas[this.pagina]!.forEach((a, i) => {
      const x = (ANCHO - anchoTotal) / 2 + ANCHO_TARJETA / 2 + (i % COLUMNAS) * (ANCHO_TARJETA + SEPARACION);
      const y = arriba + Math.floor(i / COLUMNAS) * paso;
      this.tarjetas!.add(
        a.tipo === 'huevo' ? this.tarjetaHuevo(a.isla, x, y) : a.tipo === 'llave' ? this.tarjetaLlave(a.isla, x, y) : this.tarjeta(a.accesorio, x, y),
      );
    });
    if (paginas.length > 1) this.controles(paginas.length, arriba + (FILAS - 1) * paso + ALTO_TARJETA / 2 + 110);
  }

  /** Flechas y puntos de página bajo las tarjetas; solo si hay más de una página. */
  private controles(total: number, y: number): void {
    const ir = (dir: 1 | -1) => {
      if (this.celebrando) return;
      this.pagina = acotarPagina(this.pagina + dir, total);
      this.pintarTarjetas();
    };
    const anterior = new Boton(this, ANCHO / 2 - 300, y, { ancho: 140, alto: 110, texto: '◀', tamano: 52, color: 0x6b3fa0, alPulsar: () => ir(-1) });
    const posterior = new Boton(this, ANCHO / 2 + 300, y, { ancho: 140, alto: 110, texto: '▶', tamano: 52, color: 0x6b3fa0, alPulsar: () => ir(1) });
    anterior.habilitar(this.pagina > 0);
    posterior.habilitar(this.pagina < total - 1);
    this.tarjetas!.add([anterior, posterior]);
    for (let i = 0; i < total; i++) {
      const activo = i === this.pagina;
      this.tarjetas!.add(this.add.circle(ANCHO / 2 + (i - (total - 1) / 2) * 44, y, activo ? 14 : 10, activo ? 0xffd45e : 0xc9b8e0));
    }
  }

  private tarjeta(a: Accesorio, x: number, y: number): Phaser.GameObjects.Container {
    const estado = estadoEnTienda(this.partida.perfil.tesoro, a);
    const c = this.add.container(x, y);
    const w = ANCHO_TARJETA;
    const h = ALTO_TARJETA;
    c.add(panel(this, 0, 0, w, h, estado.tipo === 'tuyo' ? 0x4b2f8f : 0x2a1a5e));
    c.add(miniaturaAccesorio(this, a, -w / 2 + 85, -h / 2 + 85, 60, this.partida.genero));
    c.add(
      this.add
        .text(-w / 2 + 165, -h / 2 + 85, a.nombre, { ...estiloTexto(32), wordWrap: { width: w - 200 } })
        .setOrigin(0, 0.5),
    );
    const abajo = h / 2 - 80;
    if (estado.tipo === 'comprable') {
      c.add(this.add.text(-w / 2 + 40, abajo, `★ ${estado.precio}`, estiloTexto(44, COLOR_MONEDA[estado.moneda])).setOrigin(0, 0.5));
      c.add(new Boton(this, w / 2 - 125, abajo, { ancho: 210, alto: 120, texto: 'Comprar', tamano: 40, color: 0x2e8b57, alPulsar: () => this.comprar(a) }));
    } else if (estado.tipo === 'faltan') {
      c.add(this.add.text(-w / 2 + 40, abajo - 22, `★ ${estado.precio}`, estiloTexto(44, COLOR_MONEDA[estado.moneda])).setOrigin(0, 0.5));
      c.add(this.textoFaltan(-w / 2 + 40, abajo + 30, estado.faltan, estado.moneda));
      const boton = new Boton(this, w / 2 - 125, abajo, { ancho: 210, alto: 120, texto: 'Comprar', tamano: 40, color: 0x2e8b57, alPulsar: () => undefined });
      boton.habilitar(false);
      c.add(boton);
    } else if (estado.tipo === 'tuyo') {
      c.add(this.add.text(0, abajo, '¡Ya es tuyo!', estiloTexto(44, '#ffd45e')).setOrigin(0.5));
    } else {
      const jefe = this.partida.islas.find((i) => i.jefe.accesorio === a.id)?.jefe.nombre ?? 'un Jefe';
      c.add(this.add.text(0, abajo - 10, `🔒 Solo lo da\n${jefe}`, { ...estiloTexto(30, '#c8bff0'), align: 'center', wordWrap: { width: w - 40 } }).setOrigin(0.5));
    }
    return c;
  }

  /** "Te faltan N ★" con la Estrella del color de la moneda que falta. */
  private textoFaltan(x: number, y: number, faltan: number, moneda: Moneda): Phaser.GameObjects.Container {
    const texto = this.add.text(0, 0, `Te faltan ${faltan} `, estiloTexto(26, '#c8bff0')).setOrigin(0, 0.5);
    const estrella = this.add.text(texto.width, 0, '★', estiloTexto(26, COLOR_MONEDA[moneda])).setOrigin(0, 0.5);
    return this.add.container(x, y, [texto, estrella]);
  }

  private tarjetaHuevo(isla: Isla, x: number, y: number): Phaser.GameObjects.Container {
    const estado: EstadoHuevo = this.partida.estadoHuevo(isla.id);
    const c = this.add.container(x, y);
    const w = ANCHO_TARJETA;
    const h = ALTO_TARJETA;
    c.add(panel(this, 0, 0, w, h, estado.tipo === 'completa' ? 0x4b2f8f : 0x2a1a5e));
    c.add(this.add.circle(-w / 2 + 85, -h / 2 + 85, 60, PALETA.contornoHex, 0.9).setStrokeStyle(5, PALETA.luzCalida, 0.9));
    c.add(imagenCriatura(this, claveHuevo(isla.id), -w / 2 + 85, -h / 2 + 85, 96));
    c.add(
      this.add
        .text(-w / 2 + 165, -h / 2 + 85, isla.huevo!.nombre, { ...estiloTexto(32), wordWrap: { width: w - 200 } })
        .setOrigin(0, 0.5),
    );
    const abajo = h / 2 - 80;
    if (estado.tipo === 'comprable' || estado.tipo === 'faltan') {
      const faltan = estado.tipo === 'faltan';
      c.add(this.add.text(-w / 2 + 40, faltan ? abajo - 22 : abajo, `★ ${estado.precio}`, estiloTexto(44, COLOR_MONEDA[estado.moneda])).setOrigin(0, 0.5));
      if (faltan) c.add(this.textoFaltan(-w / 2 + 40, abajo + 30, estado.faltan, estado.moneda));
      const boton = new Boton(this, w / 2 - 125, abajo, { ancho: 210, alto: 120, texto: 'Comprar', tamano: 40, color: 0x2e8b57, alPulsar: () => this.comprarHuevo(isla) });
      boton.habilitar(!faltan);
      c.add(boton);
    } else if (estado.tipo === 'incubando') {
      c.add(this.add.text(0, abajo - 10, '🥚 Ya tienes un Huevo\nincubándose', { ...estiloTexto(30, '#c8bff0'), align: 'center' }).setOrigin(0.5));
    } else {
      c.add(this.add.text(0, abajo, '¡Colección completa!', estiloTexto(40, '#ffd45e')).setOrigin(0.5));
    }
    return c;
  }

  /** Solo se pinta mientras está a la venta (Jefe vencido, Rincón sellado). */
  private tarjetaLlave(isla: Isla, x: number, y: number): Phaser.GameObjects.Container {
    const estado = this.partida.estadoLlave(isla.id);
    const c = this.add.container(x, y);
    const w = ANCHO_TARJETA;
    const h = ALTO_TARJETA;
    c.add(panel(this, 0, 0, w, h, 0x2a1a5e));
    c.add(this.add.circle(-w / 2 + 85, -h / 2 + 85, 60, PALETA.contornoHex, 0.9).setStrokeStyle(5, PALETA.luzCalida, 0.9));
    const clave = claveArteGrimorio(isla.rincon!.llave.arte);
    if (this.textures.exists(clave)) {
      const img = this.add.image(-w / 2 + 85, -h / 2 + 85, clave);
      c.add(img.setScale(96 / Math.max(img.width, img.height)));
    } else c.add(this.add.text(-w / 2 + 85, -h / 2 + 85, '🗝️', estiloTexto(60)).setOrigin(0.5));
    c.add(
      this.add
        .text(-w / 2 + 165, -h / 2 + 85, `Llave Mágica: ${isla.rincon!.nombre}`, { ...estiloTexto(30), wordWrap: { width: w - 200 } })
        .setOrigin(0, 0.5),
    );
    if (estado.tipo !== 'comprable' && estado.tipo !== 'faltan') return c;
    const abajo = h / 2 - 80;
    const faltan = estado.tipo === 'faltan';
    c.add(this.add.text(-w / 2 + 40, faltan ? abajo - 22 : abajo, `★ ${estado.precio}`, estiloTexto(44, COLOR_MONEDA[estado.moneda])).setOrigin(0, 0.5));
    if (faltan) c.add(this.textoFaltan(-w / 2 + 40, abajo + 30, estado.faltan, estado.moneda));
    const boton = new Boton(this, w / 2 - 125, abajo, { ancho: 210, alto: 120, texto: 'Comprar', tamano: 40, color: 0x2e8b57, alPulsar: () => this.comprarLlave(isla) });
    boton.habilitar(!faltan);
    c.add(boton);
    return c;
  }

  private comprarLlave(isla: Isla): void {
    if (this.celebrando) return;
    if (!this.partida.comprarLlave(isla.id).ok) return;
    sonar(this, 'estrella');
    this.pintarTarjetas();
  }

  private comprarHuevo(isla: Isla): void {
    if (this.celebrando) return;
    if (!this.partida.comprarHuevo(isla.id).ok) return;
    this.pintarTarjetas();
    this.celebrarHuevo(isla);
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
    const aprendiz = new AprendizVisual(this, ANCHO / 2 - 150, ALTO / 2 + 230, this.partida.aprendiz.apariencia, 440, this.partida.accesoriosEquipados);
    capa.add(aprendiz);
    capa.add(miniaturaAccesorio(this, a, ANCHO / 2 + 190, ALTO / 2 + 20, 110, this.partida.genero));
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

  /** Celebración de la compra del Huevo: cuántas Misiones faltan para que nazca. */
  private celebrarHuevo(isla: Isla): void {
    this.celebrando = true;
    sonar(this, 'estrella');
    const capa = this.add.container(0, 0).setDepth(50);
    capa.add(this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, 0x0b0620, 0.8).setInteractive());
    capa.add(panel(this, ANCHO / 2, ALTO / 2, 900, 760, 0x4b2f8f));
    capa.add(this.add.text(ANCHO / 2, ALTO / 2 - 300, '¡Tu Huevo ya se incuba!', estiloTexto(64, '#ffd45e')).setOrigin(0.5));
    const huevo = imagenCriatura(this, claveHuevo(isla.id), ANCHO / 2, ALTO / 2 - 40, 300);
    capa.add(huevo);
    this.tweens.add({ targets: huevo, angle: { from: -6, to: 6 }, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    capa.add(
      this.add
        .text(ANCHO / 2, ALTO / 2 + 170, `Completa ${MISIONES_PARA_ECLOSIONAR} Misiones y nacerá una Criatura.`, { ...estiloTexto(36), align: 'center', wordWrap: { width: 800 } })
        .setOrigin(0.5),
    );
    capa.setAlpha(0);
    this.tweens.add({ targets: capa, alpha: 1, duration: 300 });
    capa.add(new Boton(this, ANCHO / 2, ALTO / 2 + 290, { ancho: 320, alto: 120, texto: '¡Genial!', tamano: 48, color: 0x2e8b57, alPulsar: () => {
      capa.destroy();
      this.celebrando = false;
    } }));
  }

  private volver(): void {
    if (this.celebrando) return;
    irA(this, siguiente(this.datos.volver));
  }
}
