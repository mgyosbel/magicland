import Phaser from 'phaser';
import type { DatosPruebaMecanica } from './navegacion';
import grimorio0 from '../contenido/grimorios/grimorio-0.json';
import type { Grado } from '../contenido';
import { crearRng } from '../mecanicas/azar';
import { restaVertical } from '../mecanicas/resta-vertical/generador';
import { crearVistaResta } from '../mecanicas/resta-vertical/escena';
import { sumaVertical } from '../mecanicas/suma-vertical/generador';
import { crearVistaSuma } from '../mecanicas/suma-vertical/escena';
import { ANCHO, ALTO } from './estilo';
import { cargarArte, texturaChispa } from './recursos';
import { Boton, estiloTexto, sonar } from './ui/base';
import { CuervoGuia } from './ui/CuervoGuia';
import type { OperacionVertical } from './ui/OperacionVertical';
import { Teclado } from './ui/Teclado';

type Tipo = 'suma' | 'resta';

const ELOGIOS = ['¡Hechizo perfecto!', '¡Lo has conseguido!', '¡Qué magia tan precisa!', '¡Brillante!'];

/** Escena aislada para probar una Mecánica vertical: ?prueba=suma o ?prueba=resta. */
export class PruebaMecanica extends Phaser.Scene {
  private tipo: Tipo = 'suma';
  private grado = 1;
  private semilla = Date.now();
  private vista?: OperacionVertical;
  private cuervo!: CuervoGuia;
  private estrellas = 0;
  private marcador!: Phaser.GameObjects.Text;
  private botonesGrado: Boton[] = [];

  constructor() {
    super('PruebaMecanica');
  }

  init(datos: DatosPruebaMecanica): void {
    this.tipo = datos.tipo ?? 'suma';
  }

  preload(): void {
    cargarArte(this, ['fondoIsla', 'cuervo']);
  }

  create(): void {
    this.add.image(ANCHO / 2, ALTO / 2, 'fondoIsla').setDisplaySize(ANCHO, ALTO);
    this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, 0x0b0620, 0.55);

    const habilidad = grimorio0.habilidades.find((h) => h.grados[0]?.mecanica === `${this.tipo}-vertical`)!;
    this.add.text(60, 50, habilidad.nombre, estiloTexto(56, '#ffd45e')).setOrigin(0, 0.5);
    habilidad.grados.forEach((g, i) => {
      const b = new Boton(this, 120 + i * 130 + 430, 50, {
        ancho: 110, alto: 80, texto: `G${g.numero}`, tamano: 44, color: 0x4b2f8f,
        alPulsar: () => { this.grado = g.numero; this.nuevoReto(habilidad.grados as Grado[]); },
      });
      this.botonesGrado.push(b);
    });
    this.marcador = this.add.text(ANCHO - 60, 50, '★ 0', estiloTexto(60, '#ffd45e')).setOrigin(1, 0.5);

    new Teclado(this, 1560, 460, {
      cifra: (n) => this.vista?.cifra(n),
      borrar: () => this.vista?.borrar(),
      lanzar: () => this.lanzar(habilidad.grados as Grado[]),
    }).on('limpiar', () => this.vista?.limpiar());

    this.cuervo = new CuervoGuia(this, 150, ALTO - 10);
    this.nuevoReto(habilidad.grados as Grado[]);
  }

  private nuevoReto(grados: Grado[]): void {
    this.vista?.destroy();
    this.botonesGrado.forEach((b, i) => b.pintar(i + 1 === this.grado ? 0xe08a1e : 0x4b2f8f));
    const grado = grados[this.grado - 1]!;
    const rng = crearRng(this.semilla++);
    if (this.tipo === 'suma') {
      const p = sumaVertical.leerParametros(grado.parametros);
      if (!p.ok) throw new Error(p.errores.join('; '));
      this.vista = crearVistaSuma(this, 700, 480, sumaVertical.generar(p.parametros, rng));
    } else {
      const p = restaVertical.leerParametros(grado.parametros);
      if (!p.ok) throw new Error(p.errores.join('; '));
      this.vista = crearVistaResta(this, 700, 480, restaVertical.generar(p.parametros, rng));
    }
    this.vista.setScale(0.9).setAlpha(0);
    this.tweens.add({ targets: this.vista, scale: 1, alpha: 1, duration: 350, ease: 'Back.out' });
    this.cuervo.decir(grado.descripcion, null);
  }

  private lanzar(grados: Grado[]): void {
    if (!this.vista) return;
    const evaluacion = this.vista.comprobar();
    if (!evaluacion.correcta) {
      this.cuervo.decir(evaluacion.pista ?? '¡Casi! Prueba otra vez.');
      return;
    }
    this.cuervo.decir(Phaser.Utils.Array.GetRandom(ELOGIOS), 'acierto');
    this.celebrar();
    this.time.delayedCall(1800, () => this.nuevoReto(grados));
  }

  private celebrar(): void {
    const chispa = texturaChispa(this);
    const emisor = this.add.particles(700, 680, chispa, {
      speed: { min: 300, max: 900 }, angle: { min: 200, max: 340 }, gravityY: 900,
      scale: { start: 1.4, end: 0 }, lifespan: 1200, tint: [0xffd45e, 0xffe9a8, 0xd8ff7a, 0xff9ad5],
      blendMode: Phaser.BlendModes.ADD, emitting: false,
    });
    emisor.explode(80);
    this.time.delayedCall(1500, () => emisor.destroy());

    const estrella = this.add.text(700, 600, '★', estiloTexto(140, '#ffd45e')).setOrigin(0.5);
    this.tweens.add({
      targets: estrella, x: this.marcador.x - 60, y: this.marcador.y, scale: 0.4, duration: 800, ease: 'Cubic.in',
      onComplete: () => {
        estrella.destroy();
        this.estrellas += 1;
        this.marcador.setText(`★ ${this.estrellas}`);
        sonar(this, 'estrella');
        this.tweens.add({ targets: this.marcador, scale: { from: 1.3, to: 1 }, duration: 250, ease: 'Back.out' });
      },
    });
  }
}
