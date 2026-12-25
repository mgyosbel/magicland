import Phaser from 'phaser';
import { Boton, sonar } from './base';

/** Teclado numérico mágico: 1-9, 0, borrar y lanzar el hechizo. */
export class Teclado extends Phaser.GameObjects.Container {
  private readonly lanzar: Boton;

  constructor(
    escena: Phaser.Scene,
    x: number,
    y: number,
    eventos: { cifra: (n: number) => void; borrar: () => void; lanzar: () => void },
  ) {
    super(escena, x, y);
    const t = 150;
    const paso = 168;
    const teclas = [7, 8, 9, 4, 5, 6, 1, 2, 3];
    teclas.forEach((n, i) => {
      const b = new Boton(escena, ((i % 3) - 1) * paso, (Math.floor(i / 3) - 1.5) * paso, {
        ancho: t, alto: t, texto: String(n), tamano: 84, color: 0x4b2f8f,
        alPulsar: () => { sonar(escena, 'tecla'); eventos.cifra(n); },
      });
      this.add(b);
    });
    this.add(new Boton(escena, -paso, 1.5 * paso, {
      ancho: t, alto: t, texto: '⌫', tamano: 72, color: 0x8a3f6b,
      alPulsar: () => { sonar(escena, 'tecla'); eventos.borrar(); },
    }));
    this.add(new Boton(escena, 0, 1.5 * paso, {
      ancho: t, alto: t, texto: '0', tamano: 84, color: 0x4b2f8f,
      alPulsar: () => { sonar(escena, 'tecla'); eventos.cifra(0); },
    }));
    this.lanzar = new Boton(escena, 0, 2.6 * paso, {
      ancho: 3 * paso - 18, alto: 130, texto: '¡Lanzar! ✨', tamano: 64, color: 0xe08a1e,
      alPulsar: () => eventos.lanzar(),
    });
    this.add(this.lanzar);
    this.add(new Boton(escena, paso, 1.5 * paso, {
      ancho: t, alto: t, texto: '↺', tamano: 72, color: 0x3f6b8a,
      alPulsar: () => { sonar(escena, 'tecla'); this.emit('limpiar'); },
    }));
    escena.add.existing(this);
  }

  /** Con `soloLanzar` quedan ocultas las teclas y solo se ve el botón grande (p. ej. «Seguir ➜»). */
  soloLanzar(si: boolean): void {
    this.list.forEach((o) => { if (o !== this.lanzar) (o as Boton).setVisible(!si); });
  }

  habilitar(si: boolean): void {
    this.lanzar.habilitar(si);
  }

  textoLanzar(texto: string, color = 0xe08a1e): void {
    this.lanzar.etiqueta.setText(texto);
    this.lanzar.pintar(color);
  }
}
