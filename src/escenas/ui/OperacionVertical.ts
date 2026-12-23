import Phaser from 'phaser';
import type { Evaluacion } from '../../mecanicas/contrato';
import { PALETA } from '../estilo';
import { estiloTexto, panel } from './base';

export interface DatosOperacionVertical {
  operador: '+' | '−';
  operandos: [number, number];
  /** Columnas de respuesta (incluida la posible de unidades de mil). */
  columnas: number;
  /** Solución por columna desde las unidades; se usa para señalar la columna a revisar. */
  solucion: number[];
  evaluar: (columnas: (number | null)[]) => Evaluacion;
}

/** Interfaz común de las vistas de Reto que se manejan con el Teclado. */
export interface VistaReto {
  cifra(n: number): void;
  borrar(): void;
  limpiar(): void;
  comprobar(): Evaluacion;
}

const ANCHO_COL = 160;
const Y = { llevada: -300, a: -150, b: 0, linea: 92, respuesta: 200 } as const;

/** Operación en formato vertical con casillas por columna y llevadas opcionales. */
export class OperacionVertical extends Phaser.GameObjects.Container implements VistaReto {
  private readonly respuesta: (number | null)[];
  private readonly casillas: { fondo: Phaser.GameObjects.Graphics; texto: Phaser.GameObjects.Text }[] = [];
  private seleccion = 0;
  private resuelta = false;

  constructor(escena: Phaser.Scene, x: number, y: number, private readonly d: DatosOperacionVertical) {
    super(escena, x, y);
    this.respuesta = Array<number | null>(d.columnas).fill(null);
    const ancho = (d.columnas + 1) * ANCHO_COL + 40;
    this.add(panel(escena, -ANCHO_COL / 2, -40, ancho, 700));

    const [a, b] = d.operandos;
    this.cifras(a, Y.a);
    this.cifras(b, Y.b);
    this.add(escena.add.text(this.xCol(d.columnas), Y.b, d.operador, estiloTexto(130, '#ffd45e')).setOrigin(0.5));
    const linea = escena.add.graphics();
    linea.fillStyle(PALETA.luzCalida, 1).fillRoundedRect(this.xCol(d.columnas) - 60, Y.linea - 6, (d.columnas + 1) * ANCHO_COL - 40, 12, 6);
    this.add(linea);

    for (let i = 0; i < d.columnas; i++) {
      this.crearCasilla(i);
      if (i > 0) this.crearLlevada(i);
    }
    this.seleccionar(0);
    escena.add.existing(this);
  }

  private xCol(i: number): number {
    return -(i - (this.d.columnas - 1) / 2) * ANCHO_COL;
  }

  private cifras(n: number, y: number): void {
    String(n).split('').reverse().forEach((c, i) => {
      this.add(this.scene.add.text(this.xCol(i), y, c, estiloTexto(130)).setOrigin(0.5));
    });
  }

  private crearCasilla(i: number): void {
    const fondo = this.scene.add.graphics({ x: this.xCol(i), y: Y.respuesta });
    const texto = this.scene.add.text(this.xCol(i), Y.respuesta, '', estiloTexto(120, '#ffffff')).setOrigin(0.5);
    const zona = this.scene.add.zone(this.xCol(i), Y.respuesta, 140, 160).setInteractive({ useHandCursor: true });
    zona.on('pointerdown', () => this.seleccionar(i));
    this.add([fondo, texto, zona]);
    this.casillas.push({ fondo, texto });
  }

  /** Casilla de apoyo para anotar la llevada; no se evalúa. */
  private crearLlevada(i: number): void {
    const x = this.xCol(i);
    const fondo = this.scene.add.graphics({ x, y: Y.llevada });
    fondo.lineStyle(4, PALETA.luzCalida, 0.6).strokeRoundedRect(-40, -40, 80, 80, 16);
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
    c.fondo.clear();
    if (estado === 'activa') c.fondo.fillStyle(PALETA.luzCalida, 0.25).fillRoundedRect(-80, -92, 160, 184, 28);
    c.fondo.fillStyle(relleno, 1).fillRoundedRect(-66, -78, 132, 156, 22);
    c.fondo.lineStyle(estado === 'normal' ? 5 : 8, borde, 1).strokeRoundedRect(-66, -78, 132, 156, 22);
  }

  private seleccionar(i: number): void {
    if (this.resuelta) return;
    this.seleccion = Phaser.Math.Clamp(i, 0, this.d.columnas - 1);
    this.casillas.forEach((_, j) => this.pintarCasilla(j, j === this.seleccion ? 'activa' : 'normal'));
  }

  cifra(n: number): void {
    if (this.resuelta) return;
    const i = this.seleccion;
    this.respuesta[i] = n;
    const t = this.casillas[i]?.texto;
    t?.setText(String(n));
    if (t) this.scene.tweens.add({ targets: t, scale: { from: 1.4, to: 1 }, duration: 180, ease: 'Back.out' });
    if (i < this.d.columnas - 1) this.seleccionar(i + 1);
  }

  borrar(): void {
    if (this.resuelta) return;
    let i = this.seleccion;
    if (this.respuesta[i] === null && i > 0) i -= 1;
    this.respuesta[i] = null;
    this.casillas[i]?.texto.setText('');
    this.seleccionar(i);
  }

  limpiar(): void {
    if (this.resuelta) return;
    this.respuesta.fill(null);
    this.casillas.forEach((c) => c.texto.setText(''));
    this.seleccionar(0);
  }

  comprobar(): Evaluacion {
    const evaluacion = this.d.evaluar([...this.respuesta]);
    if (evaluacion.correcta) {
      this.resuelta = true;
      this.casillas.forEach((c, i) => {
        this.pintarCasilla(i, 'bien');
        this.scene.tweens.add({ targets: c.texto, y: c.texto.y - 24, duration: 160, yoyo: true, delay: i * 70, ease: 'Quad.out' });
      });
      return evaluacion;
    }
    const revisar = this.d.solucion.findIndex((v, i) => (this.respuesta[i] ?? 0) !== v);
    const i = revisar === -1 ? this.seleccion : revisar;
    this.seleccionar(i);
    this.pintarCasilla(i, 'revisar');
    const c = this.casillas[i];
    if (c) this.scene.tweens.add({ targets: [c.fondo, c.texto], angle: { from: -6, to: 6 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => { c.fondo.setAngle(0); c.texto.setAngle(0); } });
    return evaluacion;
  }
}
