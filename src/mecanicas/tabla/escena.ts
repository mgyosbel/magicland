import Phaser from 'phaser';
import { EcoDelMago } from '../../audio/eco';
import { PALETA } from '../../escenas/estilo';
import { cargadorDeAudio } from '../../escenas/recursos';
import { Boton, estiloTexto, panel } from '../../escenas/ui/base';
import { cajaCentrada, cambiarForma } from '../../escenas/ui/forma';
import type { PresentacionMecanica } from '../../escenas/vistas';
import type { Evaluacion, VistaReto } from '../contrato';
import { tabla, type ParametrosTabla, type RespuestaTabla, type RetoTabla } from './generador';

const TAMANO = 150;
const SEPARACION = 36;
const ALTO_CAJA = 200;

/** Tablas Mágicas: `7 × 3 = ?` (o `3 × ? = 21`) y la niña escribe el número que falta con el Teclado. */
export class VistaTabla extends Phaser.GameObjects.Container implements VistaReto<RespuestaTabla> {
  private escrito = '';
  private resuelta = false;
  private readonly texto: Phaser.GameObjects.Text;
  private readonly caja: Phaser.GameObjects.Image;
  private readonly anchoCaja: number;
  private readonly maxCifras: number;
  private readonly eco?: EcoDelMago;

  constructor(escena: Phaser.Scene, x: number, y: number, private readonly reto: RetoTabla) {
    super(escena, x, y);
    this.add(panel(escena, 0, -20, 900, 640));
    this.add(escena.add.text(0, -250, '¡Carga la varita!', estiloTexto(56, '#ffd45e')).setOrigin(0.5));

    const esperado = reto.incognita === 'producto' ? reto.producto : reto.factor;
    this.maxCifras = String(esperado).length + 1;
    this.anchoCaja = 110 + 80 * Math.max(2, String(esperado).length);
    const piezas: (string | 'hueco')[] =
      reto.incognita === 'producto'
        ? [String(reto.tabla), '×', String(reto.factor), '=', 'hueco']
        : [String(reto.tabla), '×', 'hueco', '=', String(reto.producto)];

    const textos = piezas.map((p) => (p === 'hueco' ? null : escena.add.text(0, 0, p, estiloTexto(TAMANO, p === '×' || p === '=' ? '#ffd45e' : '#ffffff')).setOrigin(0.5)));
    const anchos = textos.map((t) => (t ? t.width : this.anchoCaja));
    let cursor = -(anchos.reduce((a, b) => a + b, 0) + SEPARACION * (piezas.length - 1)) / 2;
    let xHueco = 0;
    piezas.forEach((_, i) => {
      const centro = cursor + anchos[i]! / 2;
      const t = textos[i];
      if (t) this.add(t.setPosition(centro, 40));
      else xHueco = centro;
      cursor += anchos[i]! + SEPARACION;
    });

    this.caja = escena.add.image(xHueco, 40, '__WHITE');
    this.texto = escena.add.text(xHueco, 40, '', estiloTexto(TAMANO, '#ffffff')).setOrigin(0.5);
    this.add([this.caja, this.texto]);
    this.pintar('activa');

    const contexto = (escena.sound as Phaser.Sound.WebAudioSoundManager).context as AudioContext | undefined;
    const cargar = cargadorDeAudio(escena);
    const voz = globalThis.speechSynthesis as SpeechSynthesis | undefined;
    const tienePregrabado = Boolean(contexto) && reto.fragmentos.every((id) => cargar(id) !== undefined);
    if (tienePregrabado || voz) {
      this.eco = new EcoDelMago(contexto!, cargar, voz);
      this.add(new Boton(escena, 0, -140, { ancho: 380, alto: 100, texto: '🔊 Escuchar', tamano: 44, color: 0x3f6bb0, alPulsar: () => this.escuchar() }));
    }
    escena.add.existing(this);
    this.once(Phaser.GameObjects.Events.DESTROY, () => this.eco?.callar());
  }

  private escuchar(): void {
    if (!this.eco || !this.active) return;
    void this.eco.decir(this.reto);
  }

  private pintar(estado: 'activa' | 'revisar' | 'bien'): void {
    const colores = { activa: [0x3a2580, PALETA.luzCalida], revisar: [0x5a2a6e, 0xff9ad5], bien: [0x2f6b3f, PALETA.luzCalida] } as const;
    const [relleno, borde] = colores[estado];
    const w = this.anchoCaja;
    cambiarForma(this.caja, `tabla:${w}:${estado}`, cajaCentrada(w, ALTO_CAJA), (g) => {
      g.fillStyle(relleno, 1).fillRoundedRect(-w / 2, -ALTO_CAJA / 2, w, ALTO_CAJA, 28);
      g.lineStyle(8, borde, 1).strokeRoundedRect(-w / 2, -ALTO_CAJA / 2, w, ALTO_CAJA, 28);
    });
  }

  private mostrar(): void {
    this.texto.setText(this.escrito);
    this.scene.tweens.add({ targets: this.texto, scale: { from: 1.15, to: 1 }, duration: 160, ease: 'Back.out' });
  }

  cifra(n: number): void {
    if (this.resuelta || this.escrito.length >= this.maxCifras) return;
    this.escrito = this.escrito === '0' ? String(n) : this.escrito + n;
    this.pintar('activa');
    this.mostrar();
  }

  borrar(): void {
    if (this.resuelta) return;
    this.escrito = this.escrito.slice(0, -1);
    this.mostrar();
  }

  limpiar(): void {
    if (this.resuelta) return;
    this.escrito = '';
    this.mostrar();
  }

  respuesta(): RespuestaTabla {
    return { numero: this.escrito === '' ? null : Number(this.escrito) };
  }

  mostrarEvaluacion(evaluacion: Evaluacion): void {
    if (evaluacion.correcta) {
      this.resuelta = true;
      this.pintar('bien');
      this.scene.tweens.add({ targets: this.texto, y: this.texto.y - 24, duration: 160, yoyo: true, ease: 'Quad.out' });
      return;
    }
    this.pintar('revisar');
    this.scene.tweens.add({ targets: [this.caja, this.texto], angle: { from: -4, to: 4 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => { this.caja.setAngle(0); this.texto.setAngle(0); } });
  }

  mostrarSolucion(): void {
    this.resuelta = true;
    const solucion = this.reto.incognita === 'producto' ? this.reto.producto : this.reto.factor;
    this.texto.setText(String(solucion)).setColor('#ffd45e');
    this.pintar('bien');
    this.scene.tweens.add({ targets: this.texto, scale: { from: 1.5, to: 1 }, duration: 260, ease: 'Back.out' });
  }
}

export const presentacionTabla: PresentacionMecanica<ParametrosTabla, RetoTabla, RespuestaTabla> = {
  mecanica: tabla,
  crearVista: (escena, x, y, reto) => new VistaTabla(escena, x, y, reto),
};
