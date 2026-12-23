import Phaser from 'phaser';
import { EcoDelMago } from '../audio/eco';
import { locucionDePagina, locucionesDelPrologo, PAGINAS_PROLOGO, type PaginaPrologo } from '../contenido/prologo';
import { completarPrimeraVez, resolverGenero, type Apariencia } from '../domain/perfil';
import { ARCHIPIELAGO, type Destino } from './flujo';
import { ANCHO, ALTO, PALETA } from './estilo';
import type { Partida } from '../partida';
import { cargadorDeAudio, cargarArte, cargarLocuciones, claveLocucion, texturaChispa, type ClaveArte } from './recursos';
import { AprendizVisual, cargarAprendiz } from './ui/AprendizVisual';
import { Boton, estiloTexto, panel } from './ui/base';

export interface DatosPrologo {
  /** Adónde ir al terminar o saltar; por defecto, el Archipiélago. */
  despues?: Destino;
}

const CARPETA_AUDIO = 'prologo';

/** El Prólogo: páginas ilustradas y narradas; se avanza tocando y se puede saltar. */
export class EscenaPrologo extends Phaser.Scene {
  private datos: DatosPrologo = {};
  private indice = 0;
  private eco?: EcoDelMago;
  private pagina?: Phaser.GameObjects.Container;
  private terminando = false;

  constructor() {
    super('Prologo');
  }

  init(datos: DatosPrologo): void {
    this.datos = datos;
    this.indice = 0;
    this.terminando = false;
  }

  preload(): void {
    cargarArte(this, [...PAGINAS_PROLOGO.map((p) => p.arte as ClaveArte), 'bicicleta']);
    cargarAprendiz(this);
    cargarLocuciones(this, locucionesDelPrologo(), CARPETA_AUDIO);
  }

  create(): void {
    this.cameras.main.setBackgroundColor(PALETA.noche);
    const contexto = (this.sound as Phaser.Sound.WebAudioSoundManager).context as AudioContext | undefined;
    if (contexto) this.eco = new EcoDelMago(contexto, cargadorDeAudio(this));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.eco?.callar());

    this.input.on('pointerdown', (_p: Phaser.Input.Pointer, sobre: Phaser.GameObjects.GameObject[]) => {
      if (sobre.length === 0) this.avanzar();
    });
    this.mostrar();

    new Boton(this, ANCHO - 150, 70, { ancho: 240, alto: 96, texto: 'Saltar ⏭', tamano: 40, color: 0x4b2f8f, alPulsar: () => this.terminar() }).setDepth(10);
  }

  private mostrar(): void {
    const datos = PAGINAS_PROLOGO[this.indice]!;
    const anterior = this.pagina;
    if (anterior) this.tweens.add({ targets: anterior, alpha: 0, duration: 500, onComplete: () => anterior.destroy() });
    const pagina = this.construir(datos);
    pagina.setAlpha(0);
    this.tweens.add({ targets: pagina, alpha: 1, duration: 600 });
    this.pagina = pagina;

    const { genero } = (this.registry.get('partida') as Partida).perfil.aprendiz.apariencia;
    const locucion = locucionDePagina(datos, genero);
    void this.eco?.decir({ texto: locucion.texto, idioma: 'es', fragmentos: [claveLocucion(locucion, CARPETA_AUDIO)] });
  }

  private construir(datos: PaginaPrologo): Phaser.GameObjects.Container {
    const aprendiz = (this.registry.get('partida') as Partida).perfil.aprendiz;
    const c = this.add.container(0, 0);
    const fondo = this.add.image(ANCHO / 2, ALTO / 2, datos.arte).setDisplaySize(ANCHO * 1.04, ALTO * 1.04);
    c.add(fondo);
    // Ken Burns suave.
    this.tweens.add({ targets: fondo, scale: fondo.scale * 1.05, duration: 14000, ease: 'Sine.inOut', yoyo: true, repeat: -1 });

    if (datos.animacion === 'bicicleta') {
      c.add(this.bicicleta(datos.aprendiz ? aprendiz.apariencia : undefined));
    } else if (datos.aprendiz) {
      c.add(new AprendizVisual(this, 380, 800, aprendiz.apariencia, 420));
    }
    c.add(this.particulas(datos.animacion === 'chispas' ? [0xc39cf0, 0x7ae0e0, 0xffd45e] : [PALETA.luciernaga, PALETA.luzCalida]));

    const texto = resolverGenero(datos.texto, aprendiz.apariencia.genero);
    const altoPanel = 230;
    const y = ALTO - altoPanel / 2 - 30;
    c.add(panel(this, ANCHO / 2, y, 1640, altoPanel));
    c.add(this.add.text(ANCHO / 2, y, texto, { ...estiloTexto(44), align: 'center', wordWrap: { width: 1520 }, lineSpacing: 2 }).setOrigin(0.5));
    if (datos.nombre) {
      const nombre = this.add.text(ANCHO / 2, 110, `¡${aprendiz.nombre}!`, estiloTexto(110, '#ffd45e')).setOrigin(0.5);
      this.tweens.add({ targets: nombre, scale: 1.06, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      c.add(nombre);
    }
    const pista = this.add.text(ANCHO / 2 + 780, y + altoPanel / 2 - 34, this.indice < PAGINAS_PROLOGO.length - 1 ? '▶' : '✦', estiloTexto(40, '#ffd45e')).setOrigin(0.5);
    this.tweens.add({ targets: pista, x: pista.x + 10, duration: 600, yoyo: true, repeat: -1 });
    c.add(pista);
    return c;
  }

  private particulas(colores: number[]): Phaser.GameObjects.Particles.ParticleEmitter {
    return this.add.particles(0, 0, texturaChispa(this), {
      x: { min: 0, max: ANCHO },
      y: { min: 80, max: ALTO - 300 },
      lifespan: 4000,
      speedX: { min: -20, max: 20 },
      speedY: { min: -25, max: 5 },
      scale: { start: 0.6, end: 0.1 },
      alpha: { start: 0, end: 0, ease: (t: number) => Math.sin(t * Math.PI) },
      tint: colores,
      blendMode: 'ADD',
      frequency: 160,
    });
  }

  /** La Bicicleta Voladora cruza el cielo, con el Aprendiz montado si aparece en la página. */
  private bicicleta(apariencia?: Apariencia): Phaser.GameObjects.Container {
    const bici = this.add.container(-300, 420);
    if (apariencia) bici.add(new AprendizVisual(this, -10, 70, apariencia, 210));
    bici.add(this.add.image(0, 0, 'bicicleta').setDisplaySize(300, 300 * (this.textures.getFrame('bicicleta').height / this.textures.getFrame('bicicleta').width)));
    this.tweens.add({ targets: bici, x: 820, duration: 3500, ease: 'Sine.out' });
    this.tweens.add({ targets: bici, y: 380, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return bici;
  }

  private avanzar(): void {
    if (this.terminando) return;
    if (this.indice >= PAGINAS_PROLOGO.length - 1) {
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
    const destino = this.datos.despues ?? ARCHIPIELAGO;
    const partida = this.registry.get('partida') as Partida;
    if (partida.perfil.aprendiz.porPersonalizar) partida.guardar(completarPrimeraVez(partida.perfil));
    this.cameras.main.fadeOut(400);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.start(destino.escena, destino.datos));
  }
}
