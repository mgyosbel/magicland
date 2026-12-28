import Phaser from 'phaser';
import { estiloTexto, panel, sonar, Boton } from '../../escenas/ui/base';
import { BotonLeer } from '../../escenas/ui/BotonLeer';
import type { PresentacionMecanica } from '../../escenas/vistas';
import { EVENTO_RESPONDER, type Evaluacion, type VistaReto } from '../contrato';
import { clasificar, segmentosIniciales, segmentosPista, type ParametrosClasificar, type RespuestaClasificar, type RetoClasificar, type Segmento } from './generador';

const ANCHO_PANEL = 1180;
const Y_TEXTO = -200;
const Y_COLUMNAS = 110;
const COLORES_COLUMNA = [0x3f6bb0, 0x8a3f6b, 0x3f8a6b, 0xb0723f];
const COLOR_MARCA: Record<Segmento['marca'], string> = {
  normal: '#ffffff', silaba: '#ffffff', tonica: '#ffd45e', abierta: '#ff9a3c', cerrada: '#6fc8ff', verbo: '#ffd45e',
};

/** Clasificar: una palabra u oración grande y una columna-botón por categoría; se responde tocando la columna. */
export class VistaClasificar extends Phaser.GameObjects.Container implements VistaReto<RespuestaClasificar> {
  readonly entrada = 'toque';
  private elegida: number | null = null;
  private resuelta = false;
  private fallos = 0;
  private palabra: Phaser.GameObjects.Container;
  private readonly columnas: Boton[] = [];

  constructor(escena: Phaser.Scene, x: number, y: number, private readonly reto: RetoClasificar) {
    super(escena, x, y);
    this.add(panel(escena, 0, -40, ANCHO_PANEL, 600));
    this.palabra = this.pintarTexto(segmentosIniciales(reto), reto.resaltarTonica === true);
    this.add(new BotonLeer(escena, ANCHO_PANEL / 2 - 90, -270, { texto: reto.texto, idioma: reto.idioma }));

    const n = reto.columnas.length;
    const hueco = 30;
    const ancho = Math.min(420, (ANCHO_PANEL - 80 - hueco * (n - 1)) / n);
    reto.columnas.forEach((nombre, i) => {
      const b = new Boton(escena, (i - (n - 1) / 2) * (ancho + hueco), Y_COLUMNAS, {
        ancho, alto: 200, texto: nombre, tamano: nombre.length > 10 ? 40 : 52, color: COLORES_COLUMNA[i % COLORES_COLUMNA.length]!,
        alPulsar: () => this.tocar(i),
      });
      this.columnas.push(b);
      this.add(b);
    });
    escena.add.existing(this);
  }

  /** Dibuja el texto como una fila de segmentos centrada; las sílabas van separadas para poder contarlas. */
  private pintarTexto(segmentos: Segmento[], separar = false): Phaser.GameObjects.Container {
    const tamano = this.reto.texto.length > 12 ? 76 : 130;
    const hueco = separar ? tamano * 0.35 : 0;
    const textos = segmentos.map((s) => {
      const t = this.scene.add.text(0, 0, s.texto, estiloTexto(s.marca === 'tonica' ? tamano * 1.2 : tamano, COLOR_MARCA[s.marca])).setOrigin(0, 0.5);
      if (s.marca === 'verbo' || s.marca === 'tonica') t.setStroke('#a0522d', Math.round(tamano / 5));
      return t;
    });
    const total = textos.reduce((a, t) => a + t.width, 0) + hueco * (textos.length - 1);
    let x = -total / 2;
    textos.forEach((t) => { t.x = x; x += t.width + hueco; });
    const c = this.scene.add.container(0, Y_TEXTO, textos);
    c.setScale(Math.min(1, (ANCHO_PANEL - 80) / total));
    this.add(c);
    return c;
  }

  private tocar(i: number): void {
    if (this.resuelta) return;
    sonar(this.scene, 'tecla');
    this.elegida = i;
    this.emit(EVENTO_RESPONDER);
  }

  private volarA(i: number, volver: boolean): void {
    const destino = this.columnas[i]!;
    const { x, y, scale } = { x: 0, y: Y_TEXTO, scale: this.palabra.scale };
    this.scene.tweens.killTweensOf(this.palabra);
    this.scene.tweens.add({
      targets: this.palabra, x: destino.x, y: destino.y - 20, scale: scale * 0.45, duration: 380, ease: 'Cubic.out',
      yoyo: volver, hold: volver ? 250 : 0,
      onComplete: () => { if (volver) this.palabra.setPosition(x, y).setScale(scale); },
    });
  }

  /** Cambia el texto por su versión con la pista del Cuervo Guía (palmadas, tónica, vocales o verbo). */
  private mostrarPista(): void {
    this.palabra.destroy();
    const separar = this.reto.pista === 'palmadas' || this.reto.pista === 'tonica';
    this.palabra = this.pintarTexto(segmentosPista(this.reto), separar);
    if (this.reto.pista === 'palmadas') {
      (this.palabra.list as Phaser.GameObjects.Text[]).forEach((t, i) =>
        this.scene.tweens.add({ targets: t, scale: { from: 1, to: 1.35 }, duration: 180, yoyo: true, delay: 300 + i * 520, onStart: () => sonar(this.scene, 'tecla') }),
      );
    }
  }

  cifra(): void {}
  borrar(): void {}
  limpiar(): void {}

  respuesta(): RespuestaClasificar {
    return { columna: this.elegida };
  }

  mostrarEvaluacion(evaluacion: Evaluacion): void {
    if (this.elegida === null) return;
    if (evaluacion.correcta) {
      this.resuelta = true;
      this.columnas[this.elegida]!.pintar(0xe0a21e);
      this.volarA(this.elegida, false);
      return;
    }
    this.fallos += 1;
    this.volarA(this.elegida, true);
    if (this.fallos === 1) this.scene.time.delayedCall(800, () => this.active && this.mostrarPista());
  }

  /** El Cuervo Guía enseña la pista y lleva la palabra a su columna; el Reto queda cerrado. */
  mostrarSolucion(): void {
    this.resuelta = true;
    if (this.fallos === 0) this.mostrarPista();
    this.scene.time.delayedCall(900, () => {
      if (!this.active) return;
      this.columnas[this.reto.correcta]!.pintar(0xe0a21e);
      this.volarA(this.reto.correcta, false);
    });
  }
}

export const presentacionClasificar: PresentacionMecanica<ParametrosClasificar, RetoClasificar, RespuestaClasificar> = {
  mecanica: clasificar,
  crearVista: (escena, x, y, reto) => new VistaClasificar(escena, x, y, reto),
};
