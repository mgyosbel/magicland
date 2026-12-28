import Phaser from 'phaser';
import { Boton, estiloTexto, panel, sonar } from '../../escenas/ui/base';
import { BotonLeer } from '../../escenas/ui/BotonLeer';
import { texturaChispa } from '../../escenas/recursos';
import type { PresentacionMecanica } from '../../escenas/vistas';
import { EVENTO_RESPONDER, type Evaluacion, type VistaReto } from '../contrato';
import { frioCalor, type Accion, type ParametrosFrioCalor, type RespuestaFrioCalor, type RetoFrioCalor, type Sustancia } from './generador';

const ANCHO_PANEL = 1180;
const Y_CONSIGNA = -260;
const Y_SUSTANCIA = -60;
const Y_SUSTANCIA_PREDECIR = -100;
const COLOR_FRIO = 0x3f8ad0;
const COLOR_CALOR = 0xd0583f;
const COLOR_OPCION = 0x4b2f8f;
const COLOR_ACIERTO = 0xe0a21e;
const EMOJI: Record<Accion, string> = { frio: '❄️', calor: '🔥' };

/** Frío o calor: una sustancia en un estado; se aplica ❄️ o 🔥 (convertir) o se elige el resultado (predecir) y se ve el cambio. */
export class VistaFrioCalor extends Phaser.GameObjects.Container implements VistaReto<RespuestaFrioCalor> {
  readonly entrada = 'toque';
  private accion: Accion | null = null;
  private opcion: number | null = null;
  private resuelta = false;
  private readonly sustancia: Phaser.GameObjects.Text;
  private readonly nombre: Phaser.GameObjects.Text;
  private readonly xSustancia: number;
  private readonly ySustancia: number;
  private incognita?: Phaser.GameObjects.Text;
  private readonly botones: Boton[] = [];

  constructor(escena: Phaser.Scene, x: number, y: number, private readonly reto: RetoFrioCalor) {
    super(escena, x, y);
    this.add(panel(escena, 0, -40, ANCHO_PANEL, 600));
    const consigna = escena.add.text(0, Y_CONSIGNA, reto.consigna, estiloTexto(60, '#ffd45e')).setOrigin(0.5);
    consigna.setScale(Math.min(1, (ANCHO_PANEL - 300) / consigna.width));
    this.add(consigna);
    this.add(new BotonLeer(escena, ANCHO_PANEL / 2 - 90, Y_CONSIGNA - 10, { texto: reto.consigna, idioma: 'es' }));

    this.xSustancia = reto.modo === 'convertir' ? -220 : -320;
    this.ySustancia = reto.modo === 'convertir' ? Y_SUSTANCIA : Y_SUSTANCIA_PREDECIR;
    this.sustancia = escena.add.text(this.xSustancia, this.ySustancia, reto.desde.emoji ?? '', estiloTexto(190, '#ffffff', 0)).setOrigin(0.5);
    // Sin emoji, el nombre ocupa su sitio: centrado y grande, sin hueco encima.
    const conEmoji = reto.desde.emoji !== undefined;
    const yNombre = conEmoji ? this.ySustancia + (reto.modo === 'convertir' ? 150 : 130) : this.ySustancia;
    const tamanoNombre = conEmoji ? (reto.modo === 'convertir' ? 56 : 44) : 80;
    this.nombre = escena.add.text(this.xSustancia, yNombre, reto.desde.nombre, estiloTexto(tamanoNombre)).setOrigin(0.5);
    if (!conEmoji) this.nombre.setAlign('center').setWordWrapWidth(reto.modo === 'convertir' ? 600 : 380);
    this.add([this.sustancia, this.nombre]);
    escena.tweens.add({ targets: conEmoji ? this.sustancia : this.nombre, y: (conEmoji ? this.ySustancia : yNombre) - 12, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    if (reto.modo === 'convertir') this.pintarAcciones();
    else this.pintarOpciones();
    escena.add.existing(this);
  }

  private pintarAcciones(): void {
    (['frio', 'calor'] as const).forEach((a, i) => {
      const b = new Boton(this.scene, 300, -140 + i * 210, {
        ancho: 360, alto: 180, texto: `${EMOJI[a]} ${a === 'frio' ? 'Frío' : 'Calor'}`, tamano: 64,
        color: a === 'frio' ? COLOR_FRIO : COLOR_CALOR, alPulsar: () => this.aplicar(a),
      });
      this.botones.push(b);
      this.add(b);
    });
  }

  private pintarOpciones(): void {
    const accion = this.scene.add.text(-40, Y_SUSTANCIA_PREDECIR - 10, `${EMOJI[this.reto.accion]}\n➜`, { ...estiloTexto(100, '#ffffff', 0), align: 'center' }).setOrigin(0.5);
    this.incognita = this.scene.add.text(260, Y_SUSTANCIA_PREDECIR, '?', estiloTexto(190, '#ffd45e')).setOrigin(0.5);
    this.add([accion, this.incognita]);
    const n = this.reto.opciones.length;
    const hueco = 30;
    const ancho = Math.min(340, (ANCHO_PANEL - 80 - hueco * (n - 1)) / n);
    this.reto.opciones.forEach((s, i) => {
      const b = new Boton(this.scene, (i - (n - 1) / 2) * (ancho + hueco), 170, {
        ancho, alto: 130, texto: s.emoji === undefined ? s.nombre : `${s.emoji} ${s.nombre}`, tamano: 52, color: COLOR_OPCION, alPulsar: () => this.elegir(i),
      });
      this.botones.push(b);
      this.add(b);
    });
  }

  private aplicar(a: Accion): void {
    if (this.resuelta) return;
    sonar(this.scene, 'tecla');
    this.accion = a;
    this.emit(EVENTO_RESPONDER);
  }

  private elegir(i: number): void {
    if (this.resuelta) return;
    sonar(this.scene, 'tecla');
    this.opcion = i;
    this.emit(EVENTO_RESPONDER);
  }

  /** Copos que caen o llamas que suben alrededor de la sustancia. */
  private particulas(a: Accion): void {
    const frio = a === 'frio';
    const emisor = this.scene.add.particles(this.xSustancia, frio ? this.ySustancia - 160 : this.ySustancia + 110, texturaChispa(this.scene), {
      x: { min: -130, max: 130 }, speedY: frio ? { min: 120, max: 260 } : { min: -320, max: -160 }, speedX: { min: -40, max: 40 },
      scale: { start: frio ? 1 : 1.3, end: 0 }, lifespan: 1000, frequency: 25, quantity: 2,
      tint: frio ? [0xbfe6ff, 0xffffff, 0x7fc8ff] : [0xffd45e, 0xff8a3c, 0xff4a2a], blendMode: Phaser.BlendModes.ADD,
    });
    this.add(emisor);
    this.scene.time.delayedCall(700, () => emisor.stop());
    this.scene.time.delayedCall(1800, () => emisor.destroy());
  }

  /** La sustancia se encoge y reaparece en su nuevo estado. */
  private transformar(hacia: Sustancia): void {
    this.scene.time.delayedCall(250, () => {
      if (!this.active) return;
      this.scene.tweens.add({
        targets: [this.sustancia, this.nombre], scale: 0, angle: 180, duration: 200, ease: 'Cubic.in',
        onComplete: () => {
          this.sustancia.setText(hacia.emoji ?? '');
          this.nombre.setText(hacia.nombre).setColor('#ffd45e');
          this.scene.tweens.add({ targets: [this.sustancia, this.nombre], scale: 1, angle: 360, duration: 320, ease: 'Back.out' });
          this.incognita?.setText(hacia.emoji ?? hacia.nombre).setStroke('#000000', 0);
          if (hacia.emoji === undefined) this.incognita?.setFontSize(80).setAlign('center').setWordWrapWidth(420);
        },
      });
    });
  }

  private sacudir(t: Phaser.GameObjects.GameObject): void {
    this.scene.tweens.add({ targets: t, angle: { from: -8, to: 8 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => (t as Phaser.GameObjects.Text).setAngle(0) });
  }

  private resolver(): void {
    this.resuelta = true;
    const i = this.reto.modo === 'convertir' ? (this.reto.accion === 'frio' ? 0 : 1) : this.reto.correcta;
    this.botones[i]!.pintar(COLOR_ACIERTO);
    this.particulas(this.reto.accion);
    this.transformar(this.reto.hacia);
  }

  cifra(): void {}
  borrar(): void {}
  limpiar(): void {}

  respuesta(): RespuestaFrioCalor {
    return { accion: this.accion, opcion: this.opcion };
  }

  mostrarEvaluacion(evaluacion: Evaluacion): void {
    if (evaluacion.correcta) return this.resolver();
    if (this.reto.modo === 'convertir' && this.accion) {
      this.particulas(this.accion);
      this.scene.time.delayedCall(500, () => this.active && this.sacudir(this.sustancia));
    } else if (this.opcion !== null) this.sacudir(this.botones[this.opcion]!);
  }

  /** El Cuervo Guía aplica la acción buena y enseña el cambio; el Reto queda cerrado. */
  mostrarSolucion(): void {
    this.scene.time.delayedCall(600, () => this.active && this.resolver());
    this.resuelta = true;
  }
}

export const presentacionFrioCalor: PresentacionMecanica<ParametrosFrioCalor, RetoFrioCalor, RespuestaFrioCalor> = {
  mecanica: frioCalor,
  crearVista: (escena, x, y, reto) => new VistaFrioCalor(escena, x, y, reto),
};
