import Phaser from 'phaser';
import { estiloTexto, panel, sonar, Boton } from '../../escenas/ui/base';
import { BotonLeer } from '../../escenas/ui/BotonLeer';
import type { PresentacionMecanica } from '../../escenas/vistas';
import { EVENTO_RESPONDER, type Evaluacion, type VistaReto } from '../contrato';
import { elegir, rotulo, type ParametrosElegir, type RespuestaElegir, type RetoElegir } from './generador';

const ANCHO_PANEL = 1180;
const ALTO_PANEL = 640;
const Y_PANEL = -20;
const COLOR_OPCION = 0x3f6bb0;
const COLOR_MARCADA = 0xe0a21e;
const COLOR_SOLUCION = 0x3f8a6b;

/** Elegir: un enunciado, un rótulo («Elige una» / «Elige varias») y opciones (con emoji si lo trae); se marca y se lanza. */
export class VistaElegir extends Phaser.GameObjects.Container implements VistaReto<RespuestaElegir> {
  readonly entrada = 'toque';
  private readonly marcadas = new Set<number>();
  private resuelta = false;
  private readonly opciones: Boton[] = [];
  private readonly lanzar: Boton;

  constructor(escena: Phaser.Scene, x: number, y: number, private readonly reto: RetoElegir) {
    super(escena, x, y);
    this.add(panel(escena, 0, Y_PANEL, ANCHO_PANEL, ALTO_PANEL));
    const enunciado = escena.add
      .text(-40, -250, reto.enunciado, { ...estiloTexto(54), align: 'center', wordWrap: { width: ANCHO_PANEL - 300 } })
      .setOrigin(0.5);
    this.add(enunciado);
    this.add(new BotonLeer(escena, ANCHO_PANEL / 2 - 90, -250, reto.locucion));
    this.add(escena.add.text(0, -160, rotulo(reto.modo), estiloTexto(44, '#ffd45e')).setOrigin(0.5));

    const n = reto.opciones.length;
    const porFila = n <= 3 ? n : n === 4 ? 2 : 3;
    const filas = Math.ceil(n / porFila);
    const hueco = 30;
    const ancho = Math.min(440, (ANCHO_PANEL - 80 - hueco * (porFila - 1)) / porFila);
    const alto = filas === 1 ? 200 : 140;
    const yInicio = filas === 1 ? 10 : -55;
    reto.opciones.forEach((o, i) => {
      const fila = Math.floor(i / porFila);
      const enFila = Math.min(porFila, n - fila * porFila);
      const bx = (i % porFila - (enFila - 1) / 2) * (ancho + hueco);
      const by = yInicio + fila * (alto + 18);
      const texto = o.emoji === undefined ? o.texto : filas === 1 ? `${o.emoji}\n${o.texto}` : `${o.emoji} ${o.texto}`;
      const b = new Boton(escena, bx, by, {
        ancho, alto, texto, tamano: o.texto.length > 12 ? 38 : 46, color: COLOR_OPCION, alPulsar: () => this.tocar(i),
      });
      b.etiqueta.setAlign('center').setWordWrapWidth(ancho - 90);
      const leer = new BotonLeer(escena, bx + ancho / 2 - 34, by - alto / 2 + 34, { texto: o.texto, idioma: o.idioma ?? 'es' }).setScale(0.5);
      this.opciones.push(b);
      this.add([b, leer]);
    });

    this.lanzar = new Boton(escena, 0, Y_PANEL + ALTO_PANEL / 2 - 75, {
      ancho: 360, alto: 96, texto: '¡Lanzar! ✨', tamano: 52, color: 0xb0408a, alPulsar: () => this.emit(EVENTO_RESPONDER),
    });
    this.lanzar.habilitar(false);
    this.add(this.lanzar);
    escena.add.existing(this);
  }

  private tocar(i: number): void {
    if (this.resuelta) return;
    sonar(this.scene, 'tecla');
    if (this.reto.modo === 'unica') {
      this.marcadas.clear();
      this.marcadas.add(i);
    } else if (this.marcadas.has(i)) this.marcadas.delete(i);
    else this.marcadas.add(i);
    this.pintarMarcas();
  }

  private pintarMarcas(): void {
    this.opciones.forEach((b, i) => b.pintar(this.marcadas.has(i) ? COLOR_MARCADA : COLOR_OPCION));
    this.lanzar.habilitar(!this.resuelta && this.marcadas.size > 0);
  }

  cifra(): void {}
  borrar(): void {}
  limpiar(): void {
    if (this.resuelta) return;
    this.marcadas.clear();
    this.pintarMarcas();
  }

  respuesta(): RespuestaElegir {
    return { marcadas: [...this.marcadas] };
  }

  mostrarEvaluacion(evaluacion: Evaluacion): void {
    if (evaluacion.correcta) {
      this.resuelta = true;
      this.lanzar.setVisible(false);
      this.opciones.forEach((b, i) => {
        if (this.marcadas.has(i)) this.scene.tweens.add({ targets: b, scale: 1.08, duration: 200, yoyo: true, ease: 'Back.out' });
      });
      return;
    }
    const marcadas = [...this.marcadas].map((i) => this.opciones[i]!);
    this.scene.tweens.add({ targets: marcadas, x: '+=14', duration: 60, yoyo: true, repeat: 3 });
    if (this.reto.modo === 'unica') this.scene.time.delayedCall(500, () => this.active && this.limpiar());
  }

  /** El Cuervo Guía enseña las opciones correctas y el Reto queda cerrado. */
  mostrarSolucion(): void {
    this.resuelta = true;
    this.lanzar.setVisible(false);
    this.opciones.forEach((b, i) => {
      const correcta = this.reto.correctas.includes(i);
      b.pintar(correcta ? COLOR_SOLUCION : COLOR_OPCION);
      b.setAlpha(correcta ? 1 : 0.45);
      if (correcta) b.etiqueta.setText(`✓ ${b.etiqueta.text}`);
    });
  }
}

export const presentacionElegir: PresentacionMecanica<ParametrosElegir, RetoElegir, RespuestaElegir> = {
  mecanica: elegir,
  crearVista: (escena, x, y, reto) => new VistaElegir(escena, x, y, reto),
};
