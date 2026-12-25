import Phaser from 'phaser';
import { EcoDelMago } from '../audio/eco';
import { MAXIMO_PERFILES, type ResumenPerfil } from '../domain/perfil/perfiles';
import type { Partida } from '../partida';
import { ANCHO, ALTO, PALETA } from './estilo';
import { destinoAlEntrar, destinos, irA } from './navegacion';
import { cargadorDeAudio, cargarArte, texturaChispa } from './recursos';
import { AprendizVisual, cargarAprendiz } from './ui/AprendizVisual';
import { estiloTexto, panel, sonar } from './ui/base';

const ANCHO_TARJETA = 330;
const ALTO_TARJETA = 600;
const SEPARACION = 40;
/** Lo que se espera como mucho a que el Eco del Mago termine de decir el nombre antes de entrar. */
const ESPERA_MAXIMA = 2200;
const ESPERA_MINIMA = 900;

/** Selector de Perfiles: el retrato de cada Aprendiz; al tocarlo, el Eco del Mago dice su nombre y se entra. */
export class EscenaSelector extends Phaser.Scene {
  private partida!: Partida;
  private eco?: EcoDelMago;
  private eligiendo = false;

  constructor() {
    super('Selector');
  }

  init(): void {
    this.eligiendo = false;
  }

  preload(): void {
    cargarArte(this, ['fondoArchipielago']);
    cargarAprendiz(this);
  }

  create(): void {
    this.partida = this.registry.get('partida') as Partida;
    const contexto = (this.sound as Phaser.Sound.WebAudioSoundManager).context;
    if (contexto || globalThis.speechSynthesis) this.eco = new EcoDelMago(contexto ?? ({} as AudioContext), cargadorDeAudio(this));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.eco?.callar());

    this.add.image(ANCHO / 2, ALTO / 2, 'fondoArchipielago').setDisplaySize(ANCHO * 1.04, ALTO * 1.04);
    this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, PALETA.nocheProfunda, 0.55);
    this.add.text(ANCHO / 2, 130, '¿Quién juega?', estiloTexto(88)).setOrigin(0.5);
    this.cameras.main.fadeIn(400, 11, 6, 32);
    void this.partida.listarPerfiles().then((perfiles) => this.scene.isActive() && this.pintar(perfiles));
  }

  private pintar(perfiles: ResumenPerfil[]): void {
    const nuevo = perfiles.length < MAXIMO_PERFILES;
    const total = perfiles.length + (nuevo ? 1 : 0);
    const inicio = ANCHO / 2 - ((total - 1) * (ANCHO_TARJETA + SEPARACION)) / 2;
    const y = ALTO / 2 + 70;
    perfiles.forEach((p, i) => this.tarjetaPerfil(inicio + i * (ANCHO_TARJETA + SEPARACION), y, p, i));
    if (nuevo) this.tarjetaNuevo(inicio + perfiles.length * (ANCHO_TARJETA + SEPARACION), y, perfiles.length);
  }

  private tarjeta(x: number, y: number, indice: number, alPulsar: (t: Phaser.GameObjects.Container) => void): Phaser.GameObjects.Container {
    const t = this.add.container(x, y, [panel(this, 0, 0, ANCHO_TARJETA, ALTO_TARJETA)]);
    t.setSize(ANCHO_TARJETA, ALTO_TARJETA).setInteractive({ useHandCursor: true });
    t.on('pointerdown', () => {
      if (this.eligiendo) return;
      this.eligiendo = true;
      this.tweens.add({ targets: t, scale: 1.08, duration: 160, yoyo: true, ease: 'Quad.out' });
      alPulsar(t);
    });
    this.tweens.add({ targets: t, y: y - 10, duration: 1800 + indice * 230, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    return t;
  }

  private tarjetaPerfil(x: number, y: number, perfil: ResumenPerfil, indice: number): void {
    const t = this.tarjeta(x, y, indice, (tarjeta) => void this.elegir(perfil, tarjeta));
    const retrato = new AprendizVisual(this, 0, ALTO_TARJETA / 2 - 110, perfil.apariencia, 420, perfil.accesoriosEquipados);
    const nombre = this.add.text(0, ALTO_TARJETA / 2 - 60, perfil.nombre, estiloTexto(48)).setOrigin(0.5);
    if (nombre.width > ANCHO_TARJETA - 40) nombre.setScale((ANCHO_TARJETA - 40) / nombre.width);
    t.add([retrato, nombre]);
  }

  private tarjetaNuevo(x: number, y: number, indice: number): void {
    const t = this.tarjeta(x, y, indice, () => void this.crear());
    t.add([
      this.add.circle(0, -60, 110, PALETA.luzCalida, 0.25),
      this.add.text(0, -66, '＋', estiloTexto(170, PALETA.texto, 14)).setOrigin(0.5),
      this.add.text(0, ALTO_TARJETA / 2 - 60, 'Nuevo', estiloTexto(48)).setOrigin(0.5),
    ]);
  }

  private async elegir(perfil: ResumenPerfil, tarjeta: Phaser.GameObjects.Container): Promise<void> {
    sonar(this, 'acierto');
    this.add.particles(tarjeta.x, tarjeta.y, texturaChispa(this), { lifespan: 700, speed: { min: 80, max: 320 }, scale: { start: 1.6, end: 0 }, blendMode: Phaser.BlendModes.ADD, tint: [PALETA.luzCalida, 0xffffff], quantity: 30, emitting: false }).explode(30);
    const inicio = Date.now();
    const dicho = this.eco?.decir({ texto: perfil.nombre, fragmentos: [] }) ?? Promise.resolve();
    await Promise.race([dicho, new Promise((r) => setTimeout(r, ESPERA_MAXIMA))]);
    await new Promise((r) => setTimeout(r, Math.max(0, ESPERA_MINIMA - (Date.now() - inicio))));
    if (!this.scene.isActive()) return;
    if (perfil.id !== this.partida.perfil.id) this.registry.remove('ultimaIsla');
    const elegido = await this.partida.elegirPerfil(perfil.id);
    if (!elegido) {
      this.eligiendo = false;
      return;
    }
    irA(this, destinoAlEntrar(this.partida.aprendiz.porPersonalizar));
  }

  private async crear(): Promise<void> {
    sonar(this, 'acierto');
    const resultado = await this.partida.crearPerfil();
    if (!resultado.ok) {
      this.eligiendo = false;
      return;
    }
    this.registry.remove('ultimaIsla');
    irA(this, destinos.personalizacion(destinos.prologo(destinos.archipielago())));
  }
}
