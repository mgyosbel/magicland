import Phaser from 'phaser';
import type { Isla, Mision, Parada } from '../contenido';
import { gradoActual } from '../domain/grados';
import { crearArbol, estadoDe, type EstadoHabilidad } from '../domain/habilidades';
import { nivelAprendiza } from '../domain/recompensas';
import { disponibilidadJefe, dominadasDeIsla } from '../domain/sesion';
import { ANCHO, ALTO, PALETA } from './estilo';
import type { Partida } from './partida';
import { instalarAccesoFamilia } from './ui/accesoFamilia';
import { cargarArte, type ClaveArte } from './recursos';
import { Boton, estiloTexto, panel, sonar } from './ui/base';
import { CuervoGuia } from './ui/CuervoGuia';
import { tieneVista } from './vistas';

export interface DatosIsla {
  isla?: string;
}

type EstadoParada =
  | { tipo: 'jugable'; grado: number }
  | { tipo: 'dominada' }
  | { tipo: 'sellada'; faltan: string[] }
  | { tipo: 'proximamente' };

const SPRITE: Record<Parada, ClaveArte> = {
  cofre: 'cofre',
  puente: 'puente',
  puerta: 'puertaRunica',
  dinosaurio: 'braquiosaurio',
};
const ALTURA_SPRITE: Record<Parada, number> = { cofre: 120, puente: 120, puerta: 150, dinosaurio: 190 };
const CLAVE_ULTIMA = 'ultimaMision';

/** Isla del Archipiélago: camino de Misiones con su estado, la Aprendiza y el Cuervo Guía. */
export class EscenaIsla extends Phaser.Scene {
  private partida!: Partida;
  private isla!: Isla;
  private aprendiza!: Phaser.GameObjects.Image;
  private cuervo!: CuervoGuia;
  private viajando = false;

  constructor() {
    super('Isla');
  }

  init(): void {
    this.viajando = false;
  }

  preload(): void {
    cargarArte(this, ['fondoIsla', 'cuervo', 'aprendiza', 'braquiosaurio', 'triceratops', 'cofre', 'puertaRunica', 'puente', 'medallon']);
  }

  create(datos: DatosIsla): void {
    this.partida = this.registry.get('partida') as Partida;
    const islas = this.partida.catalogo.grimorios.flatMap((g) => g.islas);
    this.isla = islas.find((i) => i.id === datos.isla) ?? islas[0]!;

    const fondo = (this.isla.tema.fondo ?? 'fondoIsla') as ClaveArte;
    this.add.image(ANCHO / 2, ALTO / 2, fondo).setDisplaySize(ANCHO, ALTO);
    this.luciernagas();

    const arbol = crearArbol(this.partida.catalogo.grimorios);
    const progreso = this.partida.perfil.habilidades;
    const estados = this.isla.misiones.map((m) => this.estadoParada(m, estadoDe(arbol, progreso, m.habilidad), gradoActual(progreso[m.habilidad])));

    this.isla.misiones.forEach((m, i) => this.crearParada(m, estados[i]!, i));
    this.crearJefe();
    this.crearRepaso();

    const ultima = this.registry.get(CLAVE_ULTIMA) as string | undefined;
    const inicio =
      this.isla.misiones.find((m) => m.id === ultima) ??
      this.isla.misiones.find((_, i) => estados[i]!.tipo === 'jugable') ??
      this.isla.misiones[0]!;
    const p = this.pos(inicio);
    this.aprendiza = this.add.image(p.x - 70, p.y + 10, 'aprendiza').setOrigin(0.5, 1).setDisplaySize(120, 158).setDepth(14);
    this.tweens.add({ targets: this.aprendiza, scaleY: this.aprendiza.scaleY * 1.03, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.crearMarcador();
    this.cuervo = new CuervoGuia(this, ANCHO - 140, ALTO + 22, 600, 'izquierda').setDepth(30);
    const jugables = estados.filter((e) => e.tipo === 'jugable').length;
    this.cuervo.decir(
      jugables > 0 ? '¡Bienvenida a la Isla de los Dinosaurios! Toca una parada que brille.' : '¡Has dominado todo lo que hay aquí!',
      null,
    );
    this.cameras.main.fadeIn(400, 11, 6, 32);
  }

  private pos(m: { posicion?: { x: number; y: number } }, i = 0): { x: number; y: number } {
    return m.posicion ? { x: m.posicion.x * ANCHO, y: m.posicion.y * ALTO } : { x: 250 + i * 330, y: ALTO * 0.7 };
  }

  private estadoParada(m: Mision, e: EstadoHabilidad, grado: number): EstadoParada {
    const habilidad = this.partida.catalogo.habilidad(m.habilidad);
    if (!habilidad) return { tipo: 'proximamente' };
    if (e.estado === 'sellada') {
      const faltan = [...e.motivo.pendientes, ...e.motivo.ausentes].map((id) => this.partida.catalogo.habilidad(id)?.nombre ?? id);
      return { tipo: 'sellada', faltan };
    }
    if (e.estado === 'dominada') return { tipo: 'dominada' };
    if (!habilidad.grados.every((g) => tieneVista(g.mecanica))) return { tipo: 'proximamente' };
    return { tipo: 'jugable', grado };
  }

  private crearParada(m: Mision, estado: EstadoParada, indice: number): void {
    const { x, y } = this.pos(m, indice);
    const jugable = estado.tipo === 'jugable' || estado.tipo === 'dominada';

    const brillo = this.add.ellipse(x, y + 4, 190, 70, PALETA.luzCalida, jugable ? 0.35 : 0.08).setDepth(1);
    if (estado.tipo === 'jugable') {
      this.tweens.add({ targets: brillo, alpha: 0.1, scaleX: 1.2, scaleY: 1.2, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    const clave = m.parada === 'dinosaurio' && /tricer/i.test(m.id + m.nombre) ? 'triceratops' : SPRITE[m.parada];
    const sprite = this.add.image(x, y + 18, clave).setOrigin(0.5, 1).setDepth(2 + y / ALTO);
    sprite.setScale(ALTURA_SPRITE[m.parada] / sprite.height);
    if (m.parada === 'dinosaurio' && x > ANCHO / 2) sprite.setFlipX(true);
    if (!jugable) sprite.setTint(0x6a5f96);
    if (estado.tipo === 'jugable') {
      this.tweens.add({ targets: sprite, y: sprite.y - 8, duration: 900 + indice * 120, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    const insignia =
      estado.tipo === 'dominada' ? '★' : estado.tipo === 'jugable' ? `G${estado.grado}` : estado.tipo === 'sellada' ? '🔒' : '…';
    const etiqueta = this.add.container(x, y + 62).setDepth(15);
    const nombre = this.add.text(0, 0, m.nombre, estiloTexto(30)).setOrigin(0.5);
    const chapa = this.add.text(nombre.width / 2 + 34, 0, insignia, estiloTexto(30, estado.tipo === 'dominada' ? '#ffd45e' : '#d8ff7a')).setOrigin(0.5);
    const fondo = this.add.graphics();
    const ancho = nombre.width + 110;
    fondo.fillStyle(PALETA.contornoHex, 0.82).fillRoundedRect(-ancho / 2 - 6, -28, ancho + 30, 56, 28);
    etiqueta.add([fondo, nombre, chapa]);
    etiqueta.setAlpha(jugable ? 1 : 0.75);

    const zona = this.add.zone(x, y - 40, 230, 230).setInteractive({ useHandCursor: true }).setDepth(25);
    zona.on('pointerdown', () => this.tocarParada(m, estado, sprite));
  }

  private tocarParada(m: Mision, estado: EstadoParada, sprite: Phaser.GameObjects.Image): void {
    if (this.viajando) return;
    this.tweens.add({ targets: sprite, scaleX: sprite.scaleX * 1.1, scaleY: sprite.scaleY * 1.1, duration: 90, yoyo: true });
    switch (estado.tipo) {
      case 'sellada':
        this.cuervo.decir(`Esta parada está sellada. Para abrirla, domina antes: ${estado.faltan.join(', ')}.`);
        return;
      case 'proximamente':
        this.cuervo.decir('Este hechizo aún se está preparando. ¡Muy pronto podrás probarlo!');
        return;
      default:
        this.viajar(m);
    }
  }

  private viajar(m: Mision): void {
    this.registry.set(CLAVE_ULTIMA, m.id);
    this.entrar(this.pos(m), { mision: m.id });
  }

  /** La Aprendiza salta hasta el punto y entra en la Misión (normal, Jefe o Repaso). */
  private entrar({ x, y }: { x: number; y: number }, datos: { mision?: string; jefe?: string; repaso?: string }): void {
    this.viajando = true;
    sonar(this, 'acierto');
    const destino = { x: x - 70, y: y + 10 };
    const origen = { x: this.aprendiza.x, y: this.aprendiza.y };
    const arco = { t: 0 };
    this.aprendiza.setFlipX(destino.x < origen.x);
    this.tweens.add({
      targets: arco,
      t: 1,
      duration: Math.min(1100, 300 + Phaser.Math.Distance.BetweenPoints(origen, destino) * 0.8),
      ease: 'Sine.inOut',
      onUpdate: () => {
        this.aprendiza.x = Phaser.Math.Linear(origen.x, destino.x, arco.t);
        this.aprendiza.y = Phaser.Math.Linear(origen.y, destino.y, arco.t) - Math.sin(arco.t * Math.PI) * 120;
      },
      onComplete: () => {
        this.cameras.main.fadeOut(350, 11, 6, 32);
        this.cameras.main.once('camerafadeoutcomplete', () =>
          this.scene.start('Mision', { ...datos, volver: { escena: 'Isla', datos: { isla: this.isla.id } } }),
        );
      },
    });
  }

  private crearJefe(): void {
    const { jefe } = this.isla;
    if (!jefe.posicion) return;
    const { x, y } = this.pos(jefe);
    const estado = disponibilidadJefe(this.partida.catalogo, this.partida.perfil, this.isla);
    const abierto = estado.tipo === 'abierto';
    const halo = this.add.circle(x, y, 110, abierto ? PALETA.luciernaga : PALETA.luzCalida, abierto ? 0.3 : 0.12).setDepth(1);
    this.tweens.add({ targets: halo, scale: abierto ? 1.4 : 1.25, alpha: 0.03, duration: abierto ? 900 : 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const insignia = estado.tipo === 'vencido' ? ' ★' : abierto ? ' ⚔' : ' 🔒';
    const etiqueta = this.add.text(x, y + 120, `${jefe.nombre}${insignia}`, estiloTexto(30, abierto ? '#d8ff7a' : PALETA.texto)).setOrigin(0.5).setDepth(15);
    etiqueta.setBackgroundColor('#1a0f3dcc').setPadding(18, 6, 18, 8).setAlpha(abierto ? 1 : 0.85);
    if (abierto) this.tweens.add({ targets: etiqueta, scale: 1.06, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.add.zone(x, y, 220, 260).setInteractive({ useHandCursor: true }).setDepth(25).on('pointerdown', () => {
      if (this.viajando) return;
      if (estado.tipo === 'cerrado') {
        this.cuervo.decir(`El Guardián del Templo espera a que tu ${estado.habilidad} llegue al Grado ${estado.gradoNecesario}. ¡Ahora estás en el ${estado.gradoActual}!`);
      } else {
        if (estado.tipo === 'vencido') this.cuervo.decir('¡Ya venciste al Guardián! Puedes volver a retarlo cuando quieras.', null);
        this.entrar({ x, y: y + 60 }, { jefe: this.isla.id });
      }
    });
  }

  /** Desafío de Repaso: aparece cuando ya hay algún hechizo Dominado en la Isla. */
  private crearRepaso(): void {
    if (dominadasDeIsla(this.partida.catalogo, this.partida.perfil, this.isla).length === 0) return;
    const x = 0.82 * ANCHO;
    const y = 0.3 * ALTO;
    const medallon = this.add.image(x, y, 'medallon').setDisplaySize(110, 110).setDepth(3);
    this.tweens.add({ targets: medallon, angle: 360, duration: 8000, repeat: -1 });
    const etiqueta = this.add.text(x, y + 82, 'Desafío de Repaso', estiloTexto(28)).setOrigin(0.5).setDepth(15);
    etiqueta.setBackgroundColor('#1a0f3dcc').setPadding(16, 6, 16, 8);
    this.add.zone(x, y, 180, 180).setInteractive({ useHandCursor: true }).setDepth(25).on('pointerdown', () => {
      if (!this.viajando) this.entrar({ x, y }, { repaso: this.isla.id });
    });
  }

  private crearMarcador(): void {
    const { tesoro } = this.partida.perfil;
    const nivel = nivelAprendiza(tesoro.xp);
    const c = this.add.container(0, 0).setDepth(40);
    c.add(panel(this, 330, 70, 600, 110));
    c.add(this.add.text(60, 70, this.isla.nombre, { ...estiloTexto(34, '#ffd45e'), wordWrap: { width: 560 } }).setOrigin(0, 0.5));
    instalarAccesoFamilia(this, this.add.zone(330, 70, 600, 110).setDepth(41));

    c.add(panel(this, ANCHO - 330, 70, 600, 110));
    c.add(this.add.text(ANCHO - 600, 52, `Nivel ${nivel.nivel}`, estiloTexto(36)).setOrigin(0, 0.5));
    const barra = this.add.graphics();
    barra.fillStyle(PALETA.contornoHex, 1).fillRoundedRect(ANCHO - 600, 80, 240, 22, 11);
    barra.fillStyle(PALETA.luciernaga, 1).fillRoundedRect(ANCHO - 600, 80, Math.max(22, 240 * nivel.progreso), 22, 11);
    c.add(barra);
    c.add(this.add.text(ANCHO - 330, 70, `★ ${tesoro.azules}`, estiloTexto(44, '#7ab8ff')).setOrigin(0, 0.5));
    c.add(this.add.text(ANCHO - 170, 70, `★ ${tesoro.rojas}`, estiloTexto(44, '#ff7a8a')).setOrigin(0, 0.5));
    c.add(new Boton(this, 150, 310, {
      ancho: 240, alto: 96, texto: '🚲 Volar', tamano: 40, color: 0x3f6fa0,
      alPulsar: () => !this.viajando && this.scene.start('Archipielago'),
    }));
    c.add(new Boton(this, 150, 190, {
      ancho: 240, alto: 96, texto: '📖 Libro', tamano: 40, color: 0x6b3fa0,
      alPulsar: () => !this.viajando && this.scene.start('Libro', { volver: { escena: 'Isla', datos: { isla: this.isla.id } } }),
    }));
  }

  private luciernagas(): void {
    for (let i = 0; i < 18; i++) {
      const x = Phaser.Math.Between(0, ANCHO);
      const y = Phaser.Math.Between(ALTO * 0.3, ALTO);
      const luz = this.add.circle(x, y, 5, PALETA.luciernaga).setDepth(18).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: luz,
        x: x + Phaser.Math.Between(-140, 140),
        y: y + Phaser.Math.Between(-100, 100),
        alpha: { from: 0.15, to: 1 },
        duration: Phaser.Math.Between(2500, 5000),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
    }
  }
}
