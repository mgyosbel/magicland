import Phaser from 'phaser';
import type { DatosPruebaMecanica } from './navegacion';
import grimorio0 from '../contenido/grimorios/grimorio-0.json';
import type { Grado, Isla } from '../contenido';
import { crearRng } from '../mecanicas/azar';
import { ANCHO, ALTO } from './estilo';
import { cargarArte, cargarArteIsla, cargarLocuciones, claveArteGrimorio, texturaChispa } from './recursos';
import { locucionesDeGrado } from '../contenido/locuciones';
import { Boton, estiloTexto, sonar } from './ui/base';
import { CuervoGuia } from './ui/CuervoGuia';
import { Teclado } from './ui/Teclado';
import { presentarRetoDeGrado, type VistaDeReto } from './vistas';
import { EVENTO_RESPONDER, type Evaluacion } from '../mecanicas/contrato';
import { GRADOS_MUESTRA as MUESTRA_CLASIFICAR } from '../mecanicas/clasificar/muestra';
import { GRADOS_MUESTRA as MUESTRA_CORREGIR } from '../mecanicas/corregir/muestra';
import { GRADOS_MUESTRA as MUESTRA_ELEGIR } from '../mecanicas/elegir/muestra';
import { GRADOS_MUESTRA as MUESTRA_FRIO_CALOR } from '../mecanicas/frio-calor/muestra';

type Tipo = NonNullable<DatosPruebaMecanica['tipo']>;

const MUESTRAS: Partial<Record<Tipo, { nombre: string; grados: Grado[] }>> = {
  clasificar: { nombre: 'Clasificar', grados: MUESTRA_CLASIFICAR },
  corregir: { nombre: 'Corregir', grados: MUESTRA_CORREGIR },
  elegir: { nombre: 'Elegir', grados: MUESTRA_ELEGIR },
  'frio-calor': { nombre: 'Frío o calor', grados: MUESTRA_FRIO_CALOR },
};

const ISLA = grimorio0.islas[0] as Isla;
const ELOGIOS = ['¡Hechizo perfecto!', '¡Lo has conseguido!', '¡Qué magia tan precisa!', '¡Brillante!'];

/** Escena aislada para probar una Mecánica: ?prueba=suma, ?prueba=resta, ?prueba=clasificar, ?prueba=corregir, ?prueba=elegir o ?prueba=frio-calor; o los Grados de una Habilidad del Grimorio: ?habilidad=ingles.greetings. */
export class PruebaMecanica extends Phaser.Scene {
  private tipo: Tipo = 'suma';
  private delGrimorio?: { nombre: string; grados: Grado[] };
  private grado = 1;
  private semilla = Date.now();
  private vista?: VistaDeReto;
  private comprobar?: () => Evaluacion;
  private cuervo!: CuervoGuia;
  private estrellas = 0;
  private marcador!: Phaser.GameObjects.Text;
  private botonesGrado: Boton[] = [];
  private teclado!: Teclado;

  constructor() {
    super('PruebaMecanica');
  }

  init(datos: DatosPruebaMecanica): void {
    this.tipo = datos.tipo ?? 'suma';
    const h = datos.habilidad ? grimorio0.habilidades.find((x) => x.id === datos.habilidad) : undefined;
    this.delGrimorio = h && { nombre: h.nombre, grados: h.grados as Grado[] };
  }

  preload(): void {
    cargarArte(this, ['cuervo']);
    cargarArteIsla(this, ISLA);
    cargarLocuciones(this, ((this.delGrimorio ?? MUESTRAS[this.tipo])?.grados ?? []).flatMap(locucionesDeGrado));
  }

  create(): void {
    this.add.image(ANCHO / 2, ALTO / 2, claveArteGrimorio(ISLA.tema.fondo)).setDisplaySize(ANCHO, ALTO);
    this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, 0x0b0620, 0.55);

    const habilidad =
      this.delGrimorio ??
      MUESTRAS[this.tipo] ??
      grimorio0.habilidades.find((h) => h.grados[0]?.mecanica === `${this.tipo}-vertical`)!;
    const titulo = this.add.text(60, 50, habilidad.nombre, estiloTexto(56, '#ffd45e')).setOrigin(0, 0.5);
    const inicioGrados = Math.max(550, titulo.x + titulo.width + 90);
    habilidad.grados.forEach((g, i) => {
      const b = new Boton(this, inicioGrados + i * 130, 50, {
        ancho: 110, alto: 80, texto: `G${g.numero}`, tamano: 44, color: 0x4b2f8f,
        alPulsar: () => { this.grado = g.numero; this.nuevoReto(habilidad.grados as Grado[]); },
      });
      this.botonesGrado.push(b);
    });
    this.marcador = this.add.text(ANCHO - 60, 50, '★ 0', estiloTexto(60, '#ffd45e')).setOrigin(1, 0.5);

    this.teclado = new Teclado(this, 1560, 460, {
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
    const reto = presentarRetoDeGrado(this, 700, 480, grado, rng);
    this.vista = reto.vista;
    this.comprobar = reto.comprobar;
    this.vista.on(EVENTO_RESPONDER, () => this.lanzar(grados));
    this.teclado.setVisible(this.vista.entrada !== 'toque');
    this.vista.setScale(0.9).setAlpha(0);
    this.tweens.add({ targets: this.vista, scale: 1, alpha: 1, duration: 350, ease: 'Back.out' });
    this.cuervo.decir(grado.descripcion, null);
  }

  private lanzar(grados: Grado[]): void {
    if (!this.comprobar) return;
    const evaluacion = this.comprobar();
    if (evaluacion.parcial) return;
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
