import Phaser from 'phaser';
import { estiloTexto, sonar } from '../../escenas/ui/base';
import { BotonLeer } from '../../escenas/ui/BotonLeer';
import type { PresentacionMecanica } from '../../escenas/vistas';
import { EVENTO_RESPONDER, type Evaluacion, type VistaReto } from '../contrato';
import { corregir, type ParametrosCorregir, type RespuestaCorregir, type RetoCorregir } from './generador';

const ANCHO_CARTEL = 1180;
const ALTO_CARTEL = 520;
const MADERA = 0x8a5a2e;
const MADERA_OSCURA = 0x5a3a1c;
const TAMANO = 88;
const COLOR_TEXTO = '#fff4dc';
const COLOR_CORREGIDA = '#ffd45e';

/** Corregir: un cartel de madera con una oración; tocar una palabra con mayúscula indebida la pasa a minúscula. */
export class VistaCorregir extends Phaser.GameObjects.Container implements VistaReto<RespuestaCorregir> {
  readonly entrada = 'toque';
  private tocada: number | null = null;
  private readonly corregidas: number[] = [];
  private fallos = 0;
  private resuelta = false;
  private readonly textos: Phaser.GameObjects.Text[] = [];

  constructor(escena: Phaser.Scene, x: number, y: number, private readonly reto: RetoCorregir) {
    super(escena, x, y);
    this.pintarCartel();
    this.pintarOracion();
    this.add(new BotonLeer(escena, ANCHO_CARTEL / 2 - 40, -ALTO_CARTEL / 2 - 40, { texto: reto.palabras.join(' '), idioma: 'es' }));
    escena.add.existing(this);
  }

  private pintarCartel(): void {
    const g = this.scene.add.graphics();
    g.fillStyle(MADERA_OSCURA).fillRect(-ANCHO_CARTEL / 2 + 120, ALTO_CARTEL / 2 - 60, 50, 220).fillRect(ANCHO_CARTEL / 2 - 170, ALTO_CARTEL / 2 - 60, 50, 220);
    g.fillStyle(MADERA_OSCURA).fillRoundedRect(-ANCHO_CARTEL / 2 - 10, -ALTO_CARTEL / 2 - 10, ANCHO_CARTEL + 20, ALTO_CARTEL + 20, 34);
    g.fillStyle(MADERA).fillRoundedRect(-ANCHO_CARTEL / 2, -ALTO_CARTEL / 2, ANCHO_CARTEL, ALTO_CARTEL, 28);
    g.lineStyle(4, MADERA_OSCURA, 0.5);
    for (let y = -ALTO_CARTEL / 2 + ALTO_CARTEL / 4; y < ALTO_CARTEL / 2; y += ALTO_CARTEL / 4) g.lineBetween(-ANCHO_CARTEL / 2 + 20, y, ANCHO_CARTEL / 2 - 20, y);
    g.fillStyle(0xc9c9c9);
    for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) g.fillCircle(cx * (ANCHO_CARTEL / 2 - 30), cy * (ALTO_CARTEL / 2 - 30), 10);
    this.add(g);
  }

  /** Coloca las palabras en líneas centradas que caben en el cartel; cada una se puede tocar. */
  private pintarOracion(): void {
    const max = ANCHO_CARTEL - 120;
    const hueco = TAMANO * 0.35;
    const lineas: Phaser.GameObjects.Text[][] = [[]];
    let ancho = 0;
    this.reto.palabras.forEach((p, i) => {
      const t = this.scene.add.text(0, 0, p, estiloTexto(TAMANO, COLOR_TEXTO)).setOrigin(0.5);
      t.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.tocar(i));
      this.textos.push(t);
      this.add(t);
      if (ancho > 0 && ancho + hueco + t.width > max) {
        lineas.push([]);
        ancho = 0;
      }
      ancho += (ancho > 0 ? hueco : 0) + t.width;
      lineas[lineas.length - 1]!.push(t);
    });
    const altoLinea = TAMANO * 1.5;
    lineas.forEach((linea, n) => {
      const total = linea.reduce((a, t) => a + t.width, 0) + hueco * (linea.length - 1);
      let x = -total / 2;
      const y = (n - (lineas.length - 1) / 2) * altoLinea;
      for (const t of linea) {
        t.setPosition(x + t.width / 2, y);
        x += t.width + hueco;
      }
    });
  }

  private tocar(i: number): void {
    if (this.resuelta || this.corregidas.includes(i)) return;
    sonar(this.scene, 'tecla');
    this.tocada = i;
    this.emit(EVENTO_RESPONDER);
  }

  /** La palabra pasa a minúscula con un destello. */
  private corregirPalabra(i: number): void {
    const t = this.textos[i]!;
    this.corregidas.push(i);
    t.disableInteractive();
    this.scene.tweens.killTweensOf(t);
    t.setScale(1).setAngle(0);
    this.scene.tweens.add({
      targets: t, scale: 0, duration: 140, ease: 'Cubic.in',
      onComplete: () => {
        const { stroke, strokeThickness } = estiloTexto(TAMANO);
        t.setText(this.reto.correccion[i]!).setColor(COLOR_CORREGIDA).setStroke(stroke as string, strokeThickness!);
        this.scene.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.out' });
        this.destello(t);
      },
    });
  }

  private destello(t: Phaser.GameObjects.Text): void {
    const estrella = this.scene.add.text(t.x, t.y, '✦', estiloTexto(TAMANO * 1.6, '#fff1a8')).setOrigin(0.5).setAlpha(0.9).setScale(0.3);
    this.add(estrella);
    this.scene.tweens.add({ targets: estrella, scale: 1.6, alpha: 0, angle: 90, duration: 500, onComplete: () => estrella.destroy() });
  }

  private sacudir(t: Phaser.GameObjects.Text): void {
    this.scene.tweens.add({ targets: t, angle: { from: -8, to: 8 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => t.setAngle(0) });
  }

  /** Pista del Cuervo Guía tras el segundo fallo: una palabra pendiente brilla. */
  private resaltarPendiente(): void {
    const i = this.reto.corregir.find((j) => !this.corregidas.includes(j));
    if (i === undefined) return;
    const t = this.textos[i]!;
    t.setStroke('#e0a21e', Math.round(TAMANO / 4));
    this.scene.tweens.add({ targets: t, scale: { from: 1, to: 1.15 }, duration: 380, yoyo: true, repeat: 3 });
  }

  cifra(): void {}
  borrar(): void {}
  limpiar(): void {}

  respuesta(): RespuestaCorregir {
    return { tocada: this.tocada, corregidas: [...this.corregidas], fallos: this.fallos };
  }

  mostrarEvaluacion(evaluacion: Evaluacion): void {
    if (this.tocada === null) return;
    if (evaluacion.correcta || evaluacion.parcial) {
      this.corregirPalabra(this.tocada);
      if (evaluacion.correcta) this.resuelta = true;
      return;
    }
    this.fallos += 1;
    this.sacudir(this.textos[this.tocada]!);
    if (this.fallos === 2) this.resaltarPendiente();
  }

  /** El Cuervo Guía corrige las palabras que faltan, una tras otra; el Reto queda cerrado. */
  mostrarSolucion(): void {
    this.resuelta = true;
    this.reto.corregir
      .filter((i) => !this.corregidas.includes(i))
      .forEach((i, n) => this.scene.time.delayedCall(500 + n * 600, () => this.active && this.corregirPalabra(i)));
  }
}

export const presentacionCorregir: PresentacionMecanica<ParametrosCorregir, RetoCorregir, RespuestaCorregir> = {
  mecanica: corregir,
  crearVista: (escena, x, y, reto) => new VistaCorregir(escena, x, y, reto),
};
