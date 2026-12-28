import Phaser from 'phaser';
import { EcoDelMago } from '../audio/eco';
import type { Trozos } from '../contenido';
import { textoDeTrozos, listaDeTrozos } from '../contenido/locuciones';
import { ANCHO, ALTO, PALETA } from './estilo';
import { cargadorDeAudio, cargarLocuciones, claveArteGrimorio, texturaChispa } from './recursos';
import { Boton, estiloTexto, panel } from './ui/base';

export interface PaginaNarrada {
  /** Archivo en public/arte. */
  arte: string;
  frase: Trozos;
}

/**
 * Historia ilustrada narrada página a página por el Eco del Mago, al estilo del Prólogo:
 * un toque avanza, «Salir» termina. Las subclases dan las páginas y adónde se sale.
 */
export abstract class EscenaNarrada extends Phaser.Scene {
  protected paginas: PaginaNarrada[] = [];
  /** Se muestra sobre la primera página. */
  protected titulo?: string;
  private indice = 0;
  private eco?: EcoDelMago;
  private pagina?: Phaser.GameObjects.Container;
  private terminando = false;

  protected abstract salir(): void;

  /** Prepara la narración; llamar desde `init` de la subclase. */
  protected narrar(paginas: PaginaNarrada[], titulo?: string): void {
    this.indice = 0;
    this.terminando = false;
    this.pagina = undefined;
    this.paginas = paginas;
    this.titulo = titulo;
  }

  /** Se llama al empezar a narrar (con al menos una página). */
  protected alEmpezar(): void {}

  preload(): void {
    for (const e of this.paginas) {
      const clave = claveArteGrimorio(e.arte);
      if (!this.textures.exists(clave)) this.load.image(clave, clave);
    }
    cargarLocuciones(this, this.paginas.flatMap((e) => listaDeTrozos(e.frase)));
  }

  create(): void {
    if (this.paginas.length === 0) {
      this.salir();
      return;
    }
    this.alEmpezar();
    this.cameras.main.setBackgroundColor(PALETA.noche);
    const contexto = (this.sound as Phaser.Sound.WebAudioSoundManager).context as AudioContext | undefined;
    if (contexto) this.eco = new EcoDelMago(contexto, cargadorDeAudio(this));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.eco?.callar());
    this.input.on('pointerdown', (_p: Phaser.Input.Pointer, sobre: Phaser.GameObjects.GameObject[]) => {
      if (sobre.length === 0) this.avanzar();
    });
    this.add.particles(0, 0, texturaChispa(this), {
      x: { min: 0, max: ANCHO }, y: { min: 80, max: ALTO - 300 }, lifespan: 4000,
      speedX: { min: -20, max: 20 }, speedY: { min: -25, max: 5 }, scale: { start: 0.6, end: 0.1 },
      alpha: { start: 0, end: 0, ease: (t: number) => Math.sin(t * Math.PI) },
      tint: [PALETA.luciernaga, PALETA.luzCalida], blendMode: 'ADD', frequency: 160,
    }).setDepth(5);
    this.mostrar();
    new Boton(this, ANCHO - 150, 70, { ancho: 240, alto: 96, texto: 'Salir ⏭', tamano: 40, color: 0x4b2f8f, alPulsar: () => this.terminar() }).setDepth(10);
    this.cameras.main.fadeIn(400, 11, 6, 32);
  }

  private mostrar(): void {
    const actual = this.paginas[this.indice]!;
    const titulo = this.indice === 0 ? this.titulo : undefined;
    const anterior = this.pagina;
    if (anterior) this.tweens.add({ targets: anterior, alpha: 0, duration: 500, onComplete: () => anterior.destroy() });
    const c = this.add.container(0, 0).setAlpha(0);
    const clave = claveArteGrimorio(actual.arte);
    if (this.textures.exists(clave)) {
      // Con título, la imagen baja y encoge para dejarle su franja (y.30–120); con el zoom lento sigue sin tocar el texto (y>820).
      const img = this.add.image(ANCHO / 2, this.titulo ? 470 : 440, clave);
      img.setScale(Math.min(1500 / img.width, (this.titulo ? 620 : 720) / img.height));
      c.add(img);
      this.tweens.add({ targets: img, scale: img.scale * 1.05, duration: 14000, ease: 'Sine.inOut', yoyo: true, repeat: -1 });
    }
    const altoPanel = 230;
    const y = ALTO - altoPanel / 2 - 30;
    c.add(panel(this, ANCHO / 2, y, 1640, altoPanel));
    c.add(this.add.text(ANCHO / 2, y, textoDeTrozos(actual.frase), { ...estiloTexto(44), align: 'center', wordWrap: { width: 1520 }, lineSpacing: 2 }).setOrigin(0.5));
    const ultima = this.indice === this.paginas.length - 1;
    const pista = this.add.text(ANCHO / 2 + 780, y + altoPanel / 2 - 34, ultima ? '✦' : '▶', estiloTexto(40, '#ffd45e')).setOrigin(0.5);
    this.tweens.add({ targets: pista, x: pista.x + 10, duration: 600, yoyo: true, repeat: -1 });
    c.add(pista);
    if (titulo) c.add(this.add.text(ANCHO / 2, 75, titulo, estiloTexto(56, '#ffd45e')).setOrigin(0.5));
    c.add(this.add.text(60, 40, `${this.indice + 1} / ${this.paginas.length}`, estiloTexto(36, '#ffd45e')));
    this.tweens.add({ targets: c, alpha: 1, duration: 600 });
    this.pagina = c;
    void this.eco?.decir(actual.frase);
  }

  private avanzar(): void {
    if (this.terminando) return;
    if (this.indice >= this.paginas.length - 1) {
      this.terminar();
      return;
    }
    this.indice += 1;
    this.mostrar();
  }

  private terminar(): void {
    if (this.terminando) return;
    this.terminando = true;
    this.eco?.callar();
    this.cameras.main.fadeOut(400);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.salir());
  }

}
