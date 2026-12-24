import Phaser from 'phaser';
import type { Evaluacion, VistaReto } from '../../mecanicas/contrato';
import { PALETA } from '../estilo';
import { estiloTexto, panel } from './base';
import { cajaCentrada, cambiarForma, forma } from './forma';

export interface DatosOperacionVertical {
  operador: '+' | '−' | '×';
  operandos: [number, number];
  /** Columnas de respuesta (incluida la posible de unidades de mil). */
  columnas: number;
  /** Solución por columna desde las unidades; se usa para señalar la columna a revisar. */
  solucion: number[];
  /**
   * Apoyo visual: casillas de llevadas (suma), tachar cifras del minuendo (resta) o,
   * en la multiplicación, una casilla para escribir la llevada de las decenas y orden guiado desde las unidades.
   */
  apoyo: 'llevadas' | 'tachado' | 'multiplicacion';
  /** Multiplicación: lo que las unidades se llevan a las decenas; si hay, su casilla se ilumina al escribir las unidades. */
  llevada?: number;
}

/** Evento que emite la vista cuando el Cuervo Guía debería decir algo (p. ej. saltarse el orden). */
export const EVENTO_PISTA = 'pista';

/** Respuesta de una operación vertical: cifras por columna, empezando por las unidades. */
export interface RespuestaColumnas {
  columnas: (number | null)[];
}

const ANCHO_COL = 160;
const Y = { llevada: -300, a: -150, b: 0, linea: 92, respuesta: 200 } as const;

/** Operación en formato vertical con casillas por columna y llevadas opcionales. */
export class OperacionVertical extends Phaser.GameObjects.Container implements VistaReto<RespuestaColumnas> {
  private readonly escritas: (number | null)[];
  private readonly casillas: { fondo: Phaser.GameObjects.Image; texto: Phaser.GameObjects.Text }[] = [];
  private seleccion = 0;
  /** Columna cuya anotación de tachado recibe el teclado, si la hay. */
  private anotando: number | null = null;
  private readonly anotaciones = new Map<number, { texto: Phaser.GameObjects.Text; fondo: Phaser.GameObjects.Image }>();
  private resuelta = false;

  constructor(escena: Phaser.Scene, x: number, y: number, private readonly d: DatosOperacionVertical) {
    super(escena, x, y);
    this.escritas = Array<number | null>(d.columnas).fill(null);
    const ancho = (d.columnas + 1) * ANCHO_COL + 40;
    this.add(panel(escena, -ANCHO_COL / 2, -40, ancho, 700));

    const [a, b] = d.operandos;
    const cifrasA = this.cifras(a, Y.a);
    if (d.apoyo === 'tachado') cifrasA.forEach((t, i) => this.hacerTachable(t, i));
    this.cifras(b, Y.b);
    this.add(escena.add.text(this.xCol(d.columnas), Y.b, d.operador, estiloTexto(130, '#ffd45e')).setOrigin(0.5));
    const largo = (d.columnas + 1) * ANCHO_COL - 40;
    const xLinea = this.xCol(d.columnas) - 60;
    this.add(forma(escena, xLinea, Y.linea, `linea:${largo}`, { x: 0, y: -6, ancho: largo, alto: 12 }, (g) => {
      g.fillStyle(PALETA.luzCalida, 1).fillRoundedRect(0, -6, largo, 12, 6);
    }));

    for (let i = 0; i < d.columnas; i++) {
      this.crearCasilla(i);
      if (i > 0 && d.apoyo === 'llevadas') this.crearLlevada(i);
    }
    if (d.apoyo === 'multiplicacion') this.crearNota(1);
    this.seleccionar(0);
    escena.add.existing(this);
  }

  private xCol(i: number): number {
    return -(i - (this.d.columnas - 1) / 2) * ANCHO_COL;
  }

  private cifras(n: number, y: number): Phaser.GameObjects.Text[] {
    return String(n).split('').reverse().map((c, i) => {
      const t = this.scene.add.text(this.xCol(i), y, c, estiloTexto(130)).setOrigin(0.5);
      this.add(t);
      return t;
    });
  }

  /** Método del tachado: tocar una cifra del minuendo la tacha y abre una casilla encima para anotar su nuevo valor. */
  private hacerTachable(cifra: Phaser.GameObjects.Text, i: number): void {
    const x = this.xCol(i);
    const raya = forma(this.scene, x, Y.a, 'raya', cajaCentrada(92, 104), (g) => {
      g.lineStyle(12, 0xff6b9a, 1).lineBetween(-46, 52, 46, -52);
    }).setVisible(false);
    const fondo = this.scene.add.image(x, Y.llevada, '__WHITE').setVisible(false);
    const texto = this.scene.add.text(x, Y.llevada, '', estiloTexto(80, '#ffd45e')).setOrigin(0.5);
    const zonaCifra = this.scene.add.zone(x, Y.a, 140, 150).setInteractive({ useHandCursor: true });
    const zonaNota = this.scene.add.zone(x, Y.llevada, 120, 120).setInteractive({ useHandCursor: true });
    this.add([raya, fondo, texto, zonaCifra, zonaNota]);
    this.anotaciones.set(i, { texto, fondo });

    zonaCifra.on('pointerdown', () => {
      if (this.resuelta) return;
      const tachar = !raya.visible;
      raya.setVisible(tachar);
      fondo.setVisible(tachar);
      cifra.setAlpha(tachar ? 0.55 : 1);
      texto.setText('');
      if (tachar) {
        this.scene.tweens.add({ targets: raya, scaleX: { from: 0, to: 1 }, scaleY: { from: 0, to: 1 }, duration: 180, ease: 'Quad.out' });
        this.anotar(i);
      } else if (this.anotando === i) {
        this.seleccionar(this.seleccion);
      }
    });
    zonaNota.on('pointerdown', () => fondo.visible && !this.resuelta && this.anotar(i));
  }

  /** Casilla siempre visible donde se escribe con el Teclado (la llevada de la multiplicación); no se evalúa. */
  private crearNota(i: number): void {
    const x = this.xCol(i);
    const fondo = this.scene.add.image(x, Y.llevada, '__WHITE');
    const texto = this.scene.add.text(x, Y.llevada, '', estiloTexto(80, '#ffd45e')).setOrigin(0.5);
    const zona = this.scene.add.zone(x, Y.llevada, 120, 120).setInteractive({ useHandCursor: true });
    zona.on('pointerdown', () => !this.resuelta && this.anotar(i));
    this.add([fondo, texto, zona]);
    this.anotaciones.set(i, { texto, fondo });
    this.pintarAnotaciones();
  }

  private anotar(i: number): void {
    this.anotando = i;
    this.casillas.forEach((_, j) => this.pintarCasilla(j, 'normal'));
    this.pintarAnotaciones();
  }

  private pintarAnotaciones(): void {
    for (const [i, { fondo }] of this.anotaciones) {
      const activa = this.anotando === i;
      cambiarForma(fondo, `nota:${activa}`, cajaCentrada(116, 116), (g) => {
        if (activa) g.fillStyle(PALETA.luzCalida, 0.25).fillRoundedRect(-58, -58, 116, 116, 22);
        g.fillStyle(0x1a0f3d, 1).fillRoundedRect(-48, -48, 96, 96, 18);
        g.lineStyle(activa ? 7 : 4, PALETA.luzCalida, activa ? 1 : 0.6).strokeRoundedRect(-48, -48, 96, 96, 18);
      });
    }
  }

  private crearCasilla(i: number): void {
    const fondo = this.scene.add.image(this.xCol(i), Y.respuesta, '__WHITE');
    const texto = this.scene.add.text(this.xCol(i), Y.respuesta, '', estiloTexto(120, '#ffffff')).setOrigin(0.5);
    const zona = this.scene.add.zone(this.xCol(i), Y.respuesta, 140, 160).setInteractive({ useHandCursor: true });
    zona.on('pointerdown', () => this.seleccionar(i));
    this.add([fondo, texto, zona]);
    this.casillas.push({ fondo, texto });
  }

  /** Casilla de apoyo para anotar la llevada; no se evalúa. */
  private crearLlevada(i: number): void {
    const x = this.xCol(i);
    const fondo = forma(this.scene, x, Y.llevada, 'llevada', cajaCentrada(80, 80), (g) => {
      g.lineStyle(4, PALETA.luzCalida, 0.6).strokeRoundedRect(-40, -40, 80, 80, 16);
    });
    const texto = this.scene.add.text(x, Y.llevada, '', estiloTexto(64, '#ffd45e')).setOrigin(0.5);
    const zona = this.scene.add.zone(x, Y.llevada, 100, 100).setInteractive({ useHandCursor: true });
    zona.on('pointerdown', () => {
      texto.setText(texto.text ? '' : '1');
      this.scene.tweens.add({ targets: texto, scale: { from: 1.6, to: 1 }, duration: 200, ease: 'Back.out' });
    });
    this.add([fondo, texto, zona]);
  }

  private pintarCasilla(i: number, estado: 'normal' | 'activa' | 'revisar' | 'bien'): void {
    const c = this.casillas[i];
    if (!c) return;
    const colores = { normal: [0x1a0f3d, 0x6b5fa0], activa: [0x3a2580, PALETA.luzCalida], revisar: [0x5a2a6e, 0xff9ad5], bien: [0x2f6b3f, PALETA.luzCalida] } as const;
    const [relleno, borde] = colores[estado];
    cambiarForma(c.fondo, `casilla:${estado}`, cajaCentrada(160, 184), (g) => {
      if (estado === 'activa') g.fillStyle(PALETA.luzCalida, 0.25).fillRoundedRect(-80, -92, 160, 184, 28);
      g.fillStyle(relleno, 1).fillRoundedRect(-66, -78, 132, 156, 22);
      g.lineStyle(estado === 'normal' ? 5 : 8, borde, 1).strokeRoundedRect(-66, -78, 132, 156, 22);
    });
  }

  private seleccionar(i: number): void {
    if (this.resuelta) return;
    this.anotando = null;
    this.pintarAnotaciones();
    this.seleccion = Phaser.Math.Clamp(i, 0, this.d.columnas - 1);
    this.casillas.forEach((_, j) => this.pintarCasilla(j, j === this.seleccion ? 'activa' : 'normal'));
  }

  cifra(n: number): void {
    if (this.resuelta) return;
    if (this.anotando !== null) {
      const nota = this.anotaciones.get(this.anotando)?.texto;
      nota?.setText(String(n));
      if (nota) this.scene.tweens.add({ targets: nota, scale: { from: 1.5, to: 1 }, duration: 180, ease: 'Back.out' });
      const libre = this.escritas.findIndex((v) => v === null);
      this.seleccionar(libre === -1 ? this.seleccion : libre);
      return;
    }
    const i = this.seleccion;
    const primeraVacia = this.escritas.findIndex((v) => v === null);
    if (this.d.apoyo === 'multiplicacion' && primeraVacia !== -1 && i > primeraVacia) {
      this.emit(EVENTO_PISTA, 'Empieza por las unidades: en la multiplicación vamos de derecha a izquierda.');
      this.seleccionar(primeraVacia);
      return;
    }
    this.escritas[i] = n;
    const t = this.casillas[i]?.texto;
    t?.setText(String(n));
    if (t) this.scene.tweens.add({ targets: t, scale: { from: 1.4, to: 1 }, duration: 180, ease: 'Back.out' });
    if (i < this.d.columnas - 1) this.seleccionar(i + 1);
    if (this.d.apoyo === 'multiplicacion' && i === 0 && this.d.llevada) this.avisarLlevada();
  }

  /** La casilla de la llevada brilla para recordar que hay que anotarla y sumarla en las decenas. */
  private avisarLlevada(): void {
    const nota = this.anotaciones.get(1);
    if (!nota || nota.texto.text) return;
    this.scene.tweens.add({ targets: nota.fondo, scale: 1.25, duration: 220, yoyo: true, repeat: 2, ease: 'Sine.inOut' });
  }

  borrar(): void {
    if (this.resuelta) return;
    if (this.anotando !== null) {
      this.anotaciones.get(this.anotando)?.texto.setText('');
      return;
    }
    let i = this.seleccion;
    if (this.escritas[i] === null && i > 0) i -= 1;
    this.escritas[i] = null;
    this.casillas[i]?.texto.setText('');
    this.seleccionar(i);
  }

  limpiar(): void {
    if (this.resuelta) return;
    this.escritas.fill(null);
    this.casillas.forEach((c) => c.texto.setText(''));
    if (this.d.apoyo === 'multiplicacion') this.anotaciones.forEach((a) => a.texto.setText(''));
    this.seleccionar(0);
  }

  /** El Cuervo Guía enseña la solución: se escribe columna a columna y el Reto queda cerrado. */
  mostrarSolucion(): void {
    this.anotando = null;
    this.pintarAnotaciones();
    this.resuelta = true;
    if (this.d.apoyo === 'multiplicacion' && this.d.llevada) this.anotaciones.get(1)?.texto.setText(String(this.d.llevada)).setColor('#ffd45e');
    const significativas = Math.max(1, this.d.solucion.reduce((n, v, i) => (v !== 0 ? i + 1 : n), 0));
    this.casillas.forEach((c, i) => {
      const v = this.d.solucion[i];
      const visible = v !== undefined && i < significativas;
      this.scene.time.delayedCall(i * 450, () => {
        c.texto.setText(visible ? String(v) : '').setColor('#ffd45e');
        this.pintarCasilla(i, 'bien');
        this.scene.tweens.add({ targets: c.texto, scale: { from: 1.6, to: 1 }, duration: 260, ease: 'Back.out' });
      });
    });
  }

  respuesta(): RespuestaColumnas {
    return { columnas: [...this.escritas] };
  }

  mostrarEvaluacion(evaluacion: Evaluacion): void {
    if (evaluacion.correcta) {
      this.resuelta = true;
      this.casillas.forEach((c, i) => {
        this.pintarCasilla(i, 'bien');
        this.scene.tweens.add({ targets: c.texto, y: c.texto.y - 24, duration: 160, yoyo: true, delay: i * 70, ease: 'Quad.out' });
      });
      return;
    }
    const revisar = this.d.solucion.findIndex((v, i) => (this.escritas[i] ?? 0) !== v);
    const i = revisar === -1 ? this.seleccion : revisar;
    this.seleccionar(i);
    this.pintarCasilla(i, 'revisar');
    const c = this.casillas[i];
    if (c) this.scene.tweens.add({ targets: [c.fondo, c.texto], angle: { from: -6, to: 6 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => { c.fondo.setAngle(0); c.texto.setAngle(0); } });
  }
}
