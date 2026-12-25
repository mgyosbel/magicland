/**
 * PROTOTIPO (épica #100, rama desechable `prototipo/100-transformacion`): NO FUSIONAR.
 *
 * Tres variantes de «el hechizo hace algo en el mundo» dentro de la escena de Misión real,
 * elegidas con `?variante=A|B|C`. La Transformación avanza un paso por Reto resuelto.
 *  A: Parada grande a la derecha (entre Reto y Teclado), Aprendiz pequeño abajo a la izquierda, rayo cruzando.
 *  B: diorama: la Parada enorme al centro, detrás de un panel translúcido del Reto; todo el fondo se aclara paso a paso.
 *  C: franja-escenario arriba: Aprendiz y Parada frente a frente en una tira; el Reto y el Teclado no se tocan.
 */
import Phaser from 'phaser';
import type { Apariencia } from '../../domain/perfil';
import { ANCHO, ALTO, PALETA } from '../estilo';
import { texturaChispa } from '../recursos';
import { AprendizVisual } from '../ui/AprendizVisual';
import { estiloTexto } from '../ui/base';
import type { CuervoGuia } from '../ui/CuervoGuia';

export type TipoTransformacion = 'abrir' | 'construir' | 'despertar' | 'iluminar' | 'crecer';
export type Variante = 'A' | 'B' | 'C';
export const VARIANTES: readonly Variante[] = ['A', 'B', 'C'];
export const NOMBRES_VARIANTE: Record<Variante, string> = { A: 'Parada a la derecha', B: 'Diorama', C: 'Franja-escenario' };

/** PROTOTIPO: en el diseño real cada Parada declararía su tipo en el Grimorio. */
export const TRANSFORMACION_DE_PARADA: Record<string, TipoTransformacion> = {
  cofre: 'abrir',
  puente: 'construir',
  puerta: 'abrir',
  braquiosaurio: 'despertar',
  triceratops: 'despertar',
  nido: 'crecer',
  volcan: 'despertar',
  cartel: 'construir',
  'puente-colgante': 'construir',
  caldero: 'iluminar',
  'maquina-tiempo': 'despertar',
  farol: 'iluminar',
  tejado: 'construir',
  'arbol-hueco': 'crecer',
};

export function variantePedida(): Variante | null {
  const v = new URLSearchParams(location.search).get('variante')?.toUpperCase();
  return v === 'A' || v === 'B' || v === 'C' ? v : null;
}

/** `?transformacion=abrir|construir|despertar|iluminar|crecer` fuerza el tipo en cualquier Parada (para probarlos todos). */
export function transformacionPedida(): TipoTransformacion | null {
  const t = new URLSearchParams(location.search).get('transformacion');
  return t === 'abrir' || t === 'construir' || t === 'despertar' || t === 'iluminar' || t === 'crecer' ? t : null;
}

/** Barra flotante ◀ etiqueta ▶ (HTML, fuera del lienzo). Solo existe si la URL trae `?variante=`. */
export function montarSelectorVariantes(actual: Variante): void {
  if (document.getElementById('prototipo-variantes')) return;
  const barra = document.createElement('div');
  barra.id = 'prototipo-variantes';
  barra.style.cssText =
    'position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:9999;display:flex;gap:12px;align-items:center;' +
    'background:#111;color:#fff;font:600 16px system-ui;padding:6px 14px;border-radius:999px;box-shadow:0 4px 16px #0008;border:2px solid #ff0';
  const ir = (paso: number): void => {
    const i = (VARIANTES.indexOf(actual) + paso + VARIANTES.length) % VARIANTES.length;
    const url = new URL(location.href);
    url.searchParams.set('variante', VARIANTES[i]!);
    location.replace(url.toString());
  };
  const boton = (t: string, paso: number): HTMLButtonElement => {
    const b = document.createElement('button');
    b.textContent = t;
    b.style.cssText = 'background:none;border:0;color:#ff0;font:inherit;font-size:20px;cursor:pointer';
    b.onclick = () => ir(paso);
    return b;
  };
  const etiqueta = document.createElement('span');
  etiqueta.textContent = `PROTOTIPO ${actual} (${NOMBRES_VARIANTE[actual]})`;
  barra.append(boton('◀', -1), etiqueta, boton('▶', 1));
  document.body.append(barra);
  window.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement | null;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.key === 'ArrowLeft') ir(-1);
    if (e.key === 'ArrowRight') ir(1);
  });
}

type Visual = Phaser.GameObjects.Image | Phaser.GameObjects.Text;

/** Lo que hay en el mundo: una Parada (con su tipo), el Jefe, o el Rincón / Libro que se ilumina. */
export interface Escenario {
  /** Crea una copia del arte (para `construir` hacen falta varias). */
  crear: () => Visual;
  tipo: TipoTransformacion | 'jefe';
  /** Retos del plan (= pasos de la Transformación) o aciertos para vencer al Jefe. */
  pasos: number;
}

/**
 * La Transformación sobre un arte: `paso()` la avanza (nunca retrocede), `tambalear()` en un fallo.
 * `pleno` = acierto (a la primera o con pistas); `false` = Solución mostrada: avanza igual, con menos brillo.
 */
class Transformacion {
  readonly cont: Phaser.GameObjects.Container;
  private hecho = 0;
  private brillo = 0;
  private readonly principal: Visual;
  private readonly halo: Phaser.GameObjects.Image;
  private readonly glow?: Phaser.FX.Glow;
  private readonly extras: Phaser.GameObjects.GameObject[] = [];
  private trozos: Visual[] = [];
  private zetas?: Phaser.GameObjects.Text;

  constructor(
    private readonly escena: Phaser.Scene,
    x: number,
    y: number,
    private readonly alto: number,
    private readonly e: Escenario,
  ) {
    this.cont = escena.add.container(x, y);
    this.halo = escena.add.image(0, -alto * 0.5, texturaChispa(escena)).setBlendMode(Phaser.BlendModes.ADD).setTint(PALETA.luzCalida).setAlpha(0);
    this.halo.setScale((alto * 1.6) / 32);
    this.principal = this.ajustar(e.crear());
    this.cont.add([this.halo, this.principal]);
    this.glow = (this.principal as Phaser.GameObjects.Image).preFX?.addGlow(e.tipo === 'jefe' ? 0xb36bff : PALETA.luzCalida, 0, 0, false, 0.1, 12);
    this.preparar();
  }

  private ajustar(v: Visual): Visual {
    v.setOrigin(0.5, 1);
    v.setScale(this.alto / v.height);
    return v;
  }

  get progreso(): number {
    return Math.min(1, this.hecho / this.e.pasos);
  }

  private preparar(): void {
    const { escena, principal: img, alto } = this;
    switch (this.e.tipo) {
      case 'abrir': {
        img.setTint(0x7d73a8);
        const g = escena.add.container(0, -alto * 0.5);
        const n = this.e.pasos;
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n - 0.5;
          const eslabon = escena.add.text(t * alto * 0.9, t * alto * 0.5 * (i % 2 ? 1 : -1), '⛓', { fontSize: `${Math.round(alto * 0.16)}px` }).setOrigin(0.5);
          g.add(eslabon);
          this.trozos.push(eslabon);
        }
        const candado = escena.add.text(0, 0, '🔒', { fontSize: `${Math.round(alto * 0.25)}px` }).setOrigin(0.5);
        g.add(candado);
        this.extras.push(candado);
        this.cont.add(g);
        break;
      }
      case 'construir': {
        // Fantasma del objeto terminado + piezas (franjas verticales) que llegan una por paso.
        img.setAlpha(0.22).setTint(0x9a8fd0);
        const n = this.e.pasos;
        for (let i = 0; i < n; i++) {
          const pieza = this.ajustar(this.e.crear());
          const w = pieza.width / n;
          pieza.setCrop(i * w, 0, w + 1, pieza.height).setVisible(false);
          this.cont.add(pieza);
          this.trozos.push(pieza);
        }
        break;
      }
      case 'despertar': {
        img.setTint(0x6d6a96).setAngle(-6);
        this.zetas = escena.add.text(alto * 0.3, -alto * 0.95, 'Z z z', estiloTexto(Math.round(alto * 0.14), '#d8d0ff')).setOrigin(0.5);
        this.cont.add(this.zetas);
        escena.tweens.add({ targets: this.zetas, y: this.zetas.y - 20, alpha: 0.5, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        escena.tweens.add({ targets: img, scaleY: img.scaleY * 0.97, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        break;
      }
      case 'iluminar':
        img.setTint(0x3a3260);
        break;
      case 'crecer':
        img.setScale(img.scale * 0.35).setTint(0xa0b090);
        break;
      case 'jefe':
        if (this.glow) this.glow.outerStrength = 8;
        this.halo.setTint(0xb36bff).setAlpha(0.6);
        escena.tweens.add({ targets: this.halo, alpha: 0.35, duration: 900, yoyo: true, repeat: -1 });
        break;
    }
  }

  /** Tinte que va de «dormido» a blanco según el progreso. */
  private tinte(desde: number): number {
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.ValueToColor(desde),
      Phaser.Display.Color.ValueToColor(0xffffff),
      100,
      Math.round(this.progreso * 100),
    );
    return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
  }

  paso(pleno: boolean): void {
    if (this.hecho >= this.e.pasos) return;
    if (this.e.tipo === 'jefe' && !pleno) return;
    const i = this.hecho++;
    this.brillo += pleno ? 1 : 0.4;
    const { escena, principal: img, alto } = this;
    const p = this.progreso;
    const ultimo = this.hecho === this.e.pasos;
    switch (this.e.tipo) {
      case 'abrir': {
        const e = this.trozos[i];
        if (e) escena.tweens.add({ targets: e, y: e.y + 300, angle: 200, alpha: 0, duration: 700, ease: 'Quad.in' });
        img.setTint(this.tinte(0x7d73a8));
        if (ultimo) {
          const candado = this.extras[0] as Phaser.GameObjects.Text;
          candado.setText('🔓');
          escena.tweens.add({ targets: candado, y: -alto * 0.6, alpha: 0, duration: 900, delay: 300 });
          escena.tweens.add({ targets: img, scaleY: img.scaleY * 1.12, scaleX: img.scaleX * 0.94, duration: 220, yoyo: true, delay: 400, ease: 'Quad.out' });
          const haz = escena.add.triangle(0, -alto * 0.35, 0, 0, -alto * 0.35, -alto * 1.4, alto * 0.35, -alto * 1.4, PALETA.luzCalida, 0).setOrigin(0.5, 1).setBlendMode(Phaser.BlendModes.ADD);
          this.cont.addAt(haz, 0);
          escena.tweens.add({ targets: haz, alpha: pleno ? 0.45 : 0.2, duration: 800, delay: 500 });
        }
        break;
      }
      case 'construir': {
        const pieza = this.trozos[i];
        if (pieza) {
          const y0 = pieza.y;
          pieza.setVisible(true).setY(y0 + 260).setAlpha(0).setAngle(i % 2 ? 25 : -25);
          escena.tweens.add({ targets: pieza, y: y0, alpha: 1, angle: 0, duration: 650, ease: 'Back.out' });
          if (!pleno) pieza.setTint(0xc8c0e8);
        }
        if (ultimo) escena.tweens.add({ targets: this.cont, scale: 1.06, duration: 200, yoyo: true, delay: 700 });
        break;
      }
      case 'despertar': {
        img.setTint(this.tinte(0x6d6a96));
        escena.tweens.add({ targets: img, angle: -6 * (1 - p), duration: 500, ease: 'Sine.out' });
        escena.tweens.add({ targets: img, x: { from: -6, to: 6 }, duration: 70, yoyo: true, repeat: 3, onComplete: () => img.setX(0) });
        this.zetas?.setText('Z z z'.slice(0, Math.max(0, 5 - Math.ceil(p * 5)))).setAlpha(1 - p);
        if (ultimo) {
          this.zetas?.destroy();
          escena.tweens.add({ targets: img, y: -alto * 0.25, duration: 260, yoyo: true, repeat: 1, ease: 'Quad.out', delay: 400 });
          const exclama = escena.add.text(alto * 0.25, -alto * 1.05, '!', estiloTexto(Math.round(alto * 0.3), '#ffd45e')).setOrigin(0.5).setScale(0);
          this.cont.add(exclama);
          escena.tweens.add({ targets: exclama, scale: 1, duration: 300, ease: 'Back.out', delay: 400 });
        }
        break;
      }
      case 'iluminar': {
        img.setTint(this.tinte(0x3a3260));
        if (ultimo) this.luciernagas();
        break;
      }
      case 'crecer': {
        const objetivo = (this.alto / img.height) * (0.35 + 0.65 * p);
        img.setTint(this.tinte(0xa0b090));
        escena.tweens.add({ targets: img, scale: objetivo, duration: 700, ease: 'Back.out' });
        this.hojas(pleno ? 18 : 6);
        break;
      }
      case 'jefe':
        return this.golpe();
    }
    // Brillo acumulado: menos si fue con la Solución mostrada.
    const b = this.brillo / this.e.pasos;
    escena.tweens.add({ targets: this.halo, alpha: Math.min(0.85, b * (this.e.tipo === 'iluminar' ? 0.95 : 0.55)), duration: 600 });
    if (this.glow) escena.tweens.add({ targets: this.glow, outerStrength: b * (this.e.tipo === 'iluminar' ? 10 : 5), duration: 600 });
    this.chispas(pleno ? (ultimo ? 80 : 30) : 8);
  }

  /** Jefe: cada acierto a la primera le golpea y pierde brillo. Fallar no cuesta nada. */
  private golpe(): void {
    const { escena, principal: img } = this;
    const restante = Math.max(0, 1 - this.hecho / this.e.pasos);
    escena.tweens.add({ targets: this.cont, x: this.cont.x + 18, duration: 50, yoyo: true, repeat: 5 });
    img.setTintFill(0xffffff);
    escena.time.delayedCall(110, () => img.setTint(this.tinte(0xffffff)));
    if (this.glow) escena.tweens.add({ targets: this.glow, outerStrength: 8 * restante, duration: 500 });
    escena.tweens.killTweensOf(this.halo);
    escena.tweens.add({ targets: this.halo, alpha: 0.6 * restante, duration: 500 });
    this.chispas(25, 0xb36bff);
    const pum = escena.add.text(0, -this.alto * 0.7, '¡Pum!', estiloTexto(Math.round(this.alto * 0.16), '#ffd45e')).setOrigin(0.5);
    this.cont.add(pum);
    escena.tweens.add({ targets: pum, y: pum.y - 80, alpha: 0, duration: 900, onComplete: () => pum.destroy() });
    if (restante === 0) escena.tweens.add({ targets: img, angle: 8, scaleY: img.scaleY * 0.9, duration: 600, ease: 'Bounce.out', delay: 300 });
  }

  /** Un fallo: el mundo nunca retrocede, solo se tambalea un poco. */
  tambalear(): void {
    this.escena.tweens.add({ targets: this.principal, angle: { from: this.principal.angle - 4, to: this.principal.angle + 4 }, duration: 90, yoyo: true, repeat: 2, onComplete: () => this.principal.setAngle(this.e.tipo === 'despertar' ? -6 * (1 - this.progreso) : 0) });
  }

  private chispas(n: number, tinte: number = PALETA.luzCalida): void {
    if (n <= 0) return;
    const m = this.cont.getWorldTransformMatrix();
    const em = this.escena.add
      .particles(m.tx, m.ty - this.alto * 0.5 * this.cont.scale, texturaChispa(this.escena), {
        speed: { min: 100, max: 500 }, scale: { start: 1.2, end: 0 }, lifespan: 900, tint: [tinte, 0xffffff], blendMode: Phaser.BlendModes.ADD, emitting: false,
      })
      .setDepth(this.cont.depth + 1);
    em.explode(n);
    this.escena.time.delayedCall(1000, () => em.destroy());
  }

  private hojas(n: number): void {
    const m = this.cont.getWorldTransformMatrix();
    const em = this.escena.add
      .particles(m.tx, m.ty - 20, texturaChispa(this.escena), {
        speedY: { min: -500, max: -200 }, speedX: { min: -200, max: 200 }, gravityY: 500, scale: { start: 1, end: 0.2 }, lifespan: 1100, tint: [0x7ad86b, 0xd8ff7a], emitting: false,
      })
      .setDepth(this.cont.depth + 1);
    em.explode(n);
    this.escena.time.delayedCall(1200, () => em.destroy());
  }

  private luciernagas(): void {
    const m = this.cont.getWorldTransformMatrix();
    this.escena.add
      .particles(m.tx, m.ty - this.alto * 0.5, texturaChispa(this.escena), {
        x: { min: -this.alto * 0.7, max: this.alto * 0.7 }, y: { min: -this.alto * 0.6, max: this.alto * 0.4 },
        speed: { min: 10, max: 40 }, scale: { start: 0.7, end: 0 }, lifespan: 2400, frequency: 120, tint: [0xd8ff7a, PALETA.luzCalida], blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(this.cont.depth + 1);
  }
}

interface Opciones {
  variante: Variante;
  escenario: Escenario;
  apariencia: Apariencia;
  equipados: Partial<Record<string, string>>;
  cuervo: CuervoGuia;
  /** El velo oscuro que la escena pone sobre el fondo (B lo aclara paso a paso). */
  velo: Phaser.GameObjects.Rectangle;
}

/** PROTOTIPO: monta el mundo de la variante elegida y expone los ganchos que llama la escena de Misión. */
export class MundoPrototipo {
  private readonly t: Transformacion;
  private readonly aprendiz: AprendizVisual;
  private readonly varita: () => { x: number; y: number };
  private readonly objetivo: { x: number; y: number };

  constructor(
    private readonly escena: Phaser.Scene,
    private readonly o: Opciones,
  ) {
    const { variante, escenario, apariencia, equipados, cuervo, velo } = o;
    if (variante === 'A') {
      // Parada grande entre Reto y Teclado; Aprendiz abajo-izquierda, Cuervo a su derecha.
      this.t = new Transformacion(escena, 1150, 800, 300, escenario);
      this.ajusteReto = { dx: -110, dy: -20, escala: 0.8, alpha: 1 };
      this.aprendiz = new AprendizVisual(escena, 130, ALTO - 20, apariencia, 260, equipados).setDepth(4);
      cuervo.setPosition(360, ALTO + 22);
      this.objetivo = { x: 1150, y: 800 - 150 };
    } else if (variante === 'B') {
      // Diorama: la Parada ocupa el centro, detrás de un panel translúcido del Reto.
      this.t = new Transformacion(escena, ANCHO / 2 - 120, ALTO - 30, 820, escenario);
      this.t.cont.setDepth(-1);
      velo.setAlpha(0.85).setDepth(-2);
      this.ajusteReto = { dx: 0, dy: 0, escala: 0.92, alpha: 0.82 };
      this.aprendiz = new AprendizVisual(escena, 1215, ALTO - 25, apariencia, 230, equipados).setDepth(4);
      this.aprendiz.mirarIzquierda(true);
      this.objetivo = { x: ANCHO / 2 - 120, y: ALTO - 450 };
    } else {
      // Franja-escenario arriba, bajo el título: Aprendiz a la izquierda, Parada a la derecha, cara a cara.
      const y = 285;
      const tira = escena.add.container(0, 0).setDepth(-0.5);
      tira.add(escena.add.rectangle(830, y - 80, 940, 190, 0x0b0620, 0.6).setStrokeStyle(4, PALETA.luzCalida, 0.6));
      tira.add(escena.add.rectangle(830, y + 4, 940, 8, PALETA.luzCalida, 0.4));
      this.aprendiz = new AprendizVisual(escena, 430, y, apariencia, 160, equipados);
      this.t = new Transformacion(escena, 1180, y, 160, escenario);
      // Camino de pasos entre ambos: marca cuánto falta.
      for (let i = 0; i < escenario.pasos; i++) {
        tira.add(escena.add.circle(540 + (i + 0.5) * (520 / escenario.pasos), y - 20, 8, PALETA.luzCalida, 0.25).setName(`huella-${i}`));
      }
      this.huellas = tira;
      this.objetivo = { x: 1180, y: y - 85 };
      // El Reto baja para dejar sitio a la franja.
      this.ajusteReto = { dx: 0, dy: 95, escala: 0.74, alpha: 1 };
    }
    this.varita = () => ({ x: this.aprendiz.x + (this.aprendiz.miraIzquierda ? -1 : 1) * this.altoAprendiz() * 0.32, y: this.aprendiz.y - this.altoAprendiz() * 0.55 });
  }

  private huellas?: Phaser.GameObjects.Container;
  /** Dónde y cómo se coloca el Reto en cada variante. */
  ajusteReto = { dx: 0, dy: 0, escala: 1, alpha: 1 };
  private pasosDados = 0;

  private altoAprendiz(): number {
    return this.o.variante === 'A' ? 260 : this.o.variante === 'B' ? 230 : 160;
  }

  /** Rayo de la Varita a la Parada; al llegar, avanza la Transformación. */
  lanzar(pleno: boolean, alLlegar?: () => void): void {
    const { escena } = this;
    const desde = this.varita();
    const hasta = this.objetivo;
    escena.tweens.add({ targets: this.aprendiz, angle: this.aprendiz.miraIzquierda ? -8 : 8, duration: 120, yoyo: true });
    const g = escena.add.graphics().setDepth(8).setBlendMode(Phaser.BlendModes.ADD);
    const avance = { t: 0 };
    const color = pleno ? PALETA.luzCalida : 0xc8c0e8;
    escena.tweens.add({
      targets: avance, t: 1, duration: 320, ease: 'Quad.in',
      onUpdate: () => {
        g.clear();
        const x = Phaser.Math.Linear(desde.x, hasta.x, avance.t);
        const y = Phaser.Math.Linear(desde.y, hasta.y, avance.t) - Math.sin(avance.t * Math.PI) * 120;
        g.lineStyle(pleno ? 18 : 8, color, 0.35).lineBetween(desde.x, desde.y, x, y);
        g.lineStyle(pleno ? 6 : 3, 0xffffff, 0.9).lineBetween(desde.x, desde.y, x, y);
        g.fillStyle(color, 0.8).fillCircle(x, y, pleno ? 26 : 14);
      },
      onComplete: () => {
        escena.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.destroy() });
        this.t.paso(pleno);
        this.pasoDelMundo(pleno);
        alLlegar?.();
      },
    });
  }

  /** Lo que cambia además de la Parada según la variante. */
  private pasoDelMundo(pleno: boolean): void {
    const i = this.pasosDados++;
    const p = this.t.progreso;
    if (this.o.variante === 'B') {
      // Todo el diorama se aclara: el velo pierde opacidad y la Parada gana presencia.
      this.escena.tweens.add({ targets: this.o.velo, alpha: 0.85 - 0.6 * p * (pleno ? 1 : 0.9), duration: 900 });
    }
    if (this.o.variante === 'C') {
      const h = this.huellas?.getByName(`huella-${i}`) as Phaser.GameObjects.Arc | null;
      if (h) {
        h.setFillStyle(pleno ? PALETA.luzCalida : 0xc8c0e8, 1);
        this.escena.tweens.add({ targets: h, scale: { from: 2, to: 1 }, duration: 400, ease: 'Back.out' });
      }
      // El Aprendiz avanza un poco hacia la Parada en cada paso.
      this.escena.tweens.add({ targets: this.aprendiz, x: 430 + 480 * p, duration: 600, ease: 'Sine.inOut' });
    }
  }

  fallo(): void {
    this.t.tambalear();
  }
}
