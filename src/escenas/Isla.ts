import Phaser from 'phaser';
import { a } from '../domain/gramatica';
import { destinos, irA, type DatosIsla } from './navegacion';
import { posicionRepaso, type Isla, type Mision, type Parada } from '../contenido';
import { gradoActual } from '../domain/grados';
import { crearArbol, estadoDe, type EstadoHabilidad } from '../domain/habilidades';
import { disponibilidadJefe, dominadasDeIsla, enumerar, misionDominada } from '../domain/sesion';
import { ANCHO, ALTO, PALETA } from './estilo';
import type { Partida } from '../partida';
import { cargarArte, cargarArteIsla, claveArteGrimorio } from './recursos';
import { Boton, estiloTexto, sonar } from './ui/base';
import { forma } from './ui/forma';
import { AprendizVisual, cargarAccesorios, cargarAprendiz } from './ui/AprendizVisual';
import { cargarCriaturas, crearAcompanante } from './ui/arteCriaturas';
import { CuervoGuia } from './ui/CuervoGuia';
import { mostrarAvisoVersion } from './ui/AvisoVersion';
import { crearMarcador } from './ui/Marcador';
import { crearBotonBaul } from './ui/BotonBaul';
import { tieneVista } from './vistas';


type EstadoParada =
  | { tipo: 'jugable'; grado: number }
  | { tipo: 'dominada' }
  | { tipo: 'sellada'; faltan: string[] }
  | { tipo: 'proximamente' };

const CLAVE_ULTIMA = 'ultimaMision';

/** Isla del Archipiélago: camino de Misiones con su estado, el Aprendiz y el Cuervo Guía. */
export class EscenaIsla extends Phaser.Scene {
  private partida!: Partida;
  private isla!: Isla;
  private aprendiz!: AprendizVisual;
  private cuervo!: CuervoGuia;
  private viajando = false;

  constructor() {
    super('Isla');
  }

  init(): void {
    this.viajando = false;
  }

  preload(): void {
    cargarArte(this, ['cuervo', 'baul', 'medallon']);
    cargarAprendiz(this);
    const partida = this.registry.get('partida') as Partida;
    cargarArteIsla(this, this.islaElegida(partida, this.sys.settings.data as DatosIsla), { paradas: true });
    void cargarAccesorios(this, partida.genero, partida.accesoriosEquipados);
    cargarCriaturas(this, partida.islas);
    const isla = this.islaElegida(partida, this.sys.settings.data as DatosIsla);
    const estado = partida.estadoRincon(isla.id);
    if (isla.rincon && estado !== 'oculto') {
      const clave = claveArteGrimorio(isla.rincon.arte[estado]);
      if (!this.textures.exists(clave)) this.load.image(clave, clave);
    }
  }

  create(datos: DatosIsla): void {
    this.partida = this.registry.get('partida') as Partida;
    this.isla = this.islaElegida(this.partida, datos);

    this.add.image(ANCHO / 2, ALTO / 2, claveArteGrimorio(this.isla.tema.fondo)).setDisplaySize(ANCHO, ALTO);
    this.luciernagas();

    const arbol = crearArbol(this.partida.catalogo.grimorios);
    const progreso = this.partida.perfil.habilidades;
    const estados = this.isla.misiones.map((m) => this.estadoParada(m, estadoDe(arbol, progreso, m.habilidad), gradoActual(progreso[m.habilidad])));

    this.isla.misiones.forEach((m, i) => this.crearParada(m, estados[i]!, i));
    this.crearJefe();
    this.crearRepaso();
    this.crearRincon();

    const ultima = this.registry.get(CLAVE_ULTIMA) as string | undefined;
    const inicio =
      this.isla.misiones.find((m) => m.id === ultima) ??
      this.isla.misiones.find((_, i) => estados[i]!.tipo === 'jugable') ??
      this.isla.misiones[0]!;
    const p = this.pos(inicio);
    this.aprendiz = new AprendizVisual(this, p.x - 70, p.y + 10, this.partida.aprendiz.apariencia, 165, this.partida.accesoriosEquipados).setDepth(14);
    crearAcompanante(this, this.partida, this.aprendiz, { detras: 100, abajo: 75, tamano: 120, profundidad: 14, mirandoIzquierda: () => this.aprendiz.miraIzquierda });

    this.crearMarcador();
    mostrarAvisoVersion(this, ANCHO / 2, 70);
    this.cuervo = new CuervoGuia(this, ANCHO - 140, ALTO + 22, 600, 'izquierda').setDepth(30);
    const jugables = estados.filter((e) => e.tipo === 'jugable').length;
    this.cuervo.decir(
      jugables > 0 ? this.isla.bienvenida : '¡Has dominado todo lo que hay aquí!',
      null,
    );
    this.cameras.main.fadeIn(400, 11, 6, 32);
  }

  private islaElegida(partida: Partida, datos: DatosIsla | undefined): Isla {
    const islas = partida.catalogo.grimorios.flatMap((g) => g.islas);
    return islas.find((i) => i.id === datos?.isla) ?? islas[0]!;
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
    if (e.estado === 'dominada' && misionDominada(this.partida.perfil, m)) return { tipo: 'dominada' };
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

    const parada = this.isla.paradas.find((p) => p.id === m.parada) as Parada;
    const sprite = this.add.image(x, y + 18, claveArteGrimorio(parada.arte)).setOrigin(0.5, 1).setDepth(2 + y / ALTO);
    sprite.setScale(parada.altura / sprite.height);
    if (parada.orientable && x > ANCHO / 2) sprite.setFlipX(true);
    if (!jugable) sprite.setTint(0x6a5f96);
    if (estado.tipo === 'jugable') {
      this.tweens.add({ targets: sprite, y: sprite.y - 8, duration: 900 + indice * 120, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    const insignia =
      estado.tipo === 'dominada' ? '★' : estado.tipo === 'jugable' ? `G${estado.grado}` : estado.tipo === 'sellada' ? '🔒' : '…';
    const etiqueta = this.add.container(x + (m.etiqueta?.x ?? 0), y + 62 + (m.etiqueta?.y ?? 0)).setDepth(15);
    const nombre = this.add.text(0, 0, m.nombre, estiloTexto(30)).setOrigin(0.5);
    const chapa = this.add.text(nombre.width / 2 + 34, 0, insignia, estiloTexto(30, estado.tipo === 'dominada' ? '#ffd45e' : '#d8ff7a')).setOrigin(0.5);
    const ancho = Math.round(nombre.width + 110);
    const fondo = forma(this, 0, 0, `etiqueta:${ancho}`, { x: -ancho / 2 - 6, y: -28, ancho: ancho + 30, alto: 56 }, (g) => {
      g.fillStyle(PALETA.contornoHex, 0.82).fillRoundedRect(-ancho / 2 - 6, -28, ancho + 30, 56, 28);
    });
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

  /** El Aprendiz salta hasta el punto y entra en la Misión (normal, Jefe o Repaso). */
  private entrar({ x, y }: { x: number; y: number }, datos: { mision?: string; jefe?: string; repaso?: string }): void {
    this.viajando = true;
    sonar(this, 'acierto');
    const destino = { x: x - 70, y: y + 10 };
    const origen = { x: this.aprendiz.x, y: this.aprendiz.y };
    const arco = { t: 0 };
    this.aprendiz.mirarIzquierda(destino.x < origen.x);
    this.tweens.add({
      targets: arco,
      t: 1,
      duration: Math.min(1100, 300 + Phaser.Math.Distance.BetweenPoints(origen, destino) * 0.8),
      ease: 'Sine.inOut',
      onUpdate: () => {
        this.aprendiz.x = Phaser.Math.Linear(origen.x, destino.x, arco.t);
        this.aprendiz.y = Phaser.Math.Linear(origen.y, destino.y, arco.t) - Math.sin(arco.t * Math.PI) * 120;
      },
      onComplete: () => {
        this.cameras.main.fadeOut(350, 11, 6, 32);
        this.cameras.main.once('camerafadeoutcomplete', () =>
          irA(this, destinos.mision(datos, destinos.isla(this.isla.id))),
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
    if (jefe.altura) {
      const puerta = this.add.image(x, y + 60, claveArteGrimorio(jefe.arte)).setOrigin(0.5, 1).setDepth(2);
      puerta.setScale(jefe.altura / puerta.height);
    }
    const halo = this.add.circle(x, y, 110, abierto ? PALETA.luciernaga : PALETA.luzCalida, abierto ? 0.3 : 0.12).setDepth(1);
    this.tweens.add({ targets: halo, scale: abierto ? 1.4 : 1.25, alpha: 0.03, duration: abierto ? 900 : 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const insignia = estado.tipo === 'vencido' ? ' ★' : abierto ? ' ⚔' : ' 🔒';
    const etiqueta = this.add.text(x, y + 120, `${jefe.nombre}${insignia}`, estiloTexto(30, abierto ? '#d8ff7a' : PALETA.texto)).setOrigin(0.5).setDepth(15);
    etiqueta.setBackgroundColor('#1a0f3dcc').setPadding(18, 6, 18, 8).setAlpha(abierto ? 1 : 0.85);
    if (abierto) this.tweens.add({ targets: etiqueta, scale: 1.06, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.add.zone(x, y, 220, 260).setInteractive({ useHandCursor: true }).setDepth(25).on('pointerdown', () => {
      if (this.viajando) return;
      if (estado.tipo === 'cerrado') {
        this.cuervo.decir(`${jefe.nombre} espera a que domines ${enumerar(estado.faltan)}. ¡Sigue entrenando!`);
      } else {
        if (estado.tipo === 'vencido') this.cuervo.decir(`¡Ya venciste ${a(jefe.nombre)}! Puedes volver a retarlo cuando quieras.`, null);
        this.entrar({ x, y: y + 60 }, { jefe: this.isla.id });
      }
    });
  }

  /** Desafío de Repaso: aparece cuando ya hay algún hechizo Dominado en la Isla. */
  private crearRepaso(): void {
    if (dominadasDeIsla(this.partida.catalogo, this.partida.perfil, this.isla).length === 0) return;
    const { x, y } = this.pos({ posicion: posicionRepaso(this.isla) });
    const medallon = this.add.image(x, y, 'medallon').setDisplaySize(110, 110).setDepth(3);
    this.tweens.add({ targets: medallon, angle: 360, duration: 8000, repeat: -1 });
    const etiqueta = this.add.text(x, y + 82, 'Desafío de Repaso', estiloTexto(28)).setOrigin(0.5).setDepth(15);
    etiqueta.setBackgroundColor('#1a0f3dcc').setPadding(16, 6, 16, 8);
    this.add.zone(x, y, 180, 180).setInteractive({ useHandCursor: true }).setDepth(25).on('pointerdown', () => {
      if (!this.viajando) this.entrar({ x, y }, { repaso: this.isla.id });
    });
  }

  /** Rincón Secreto: oculto antes del Jefe; sellado (con destellos) hasta usar su Llave Mágica; luego abierto. */
  private crearRincon(): void {
    const { rincon } = this.isla;
    const estado = this.partida.estadoRincon(this.isla.id);
    if (!rincon || estado === 'oculto') return;
    const { x, y } = this.pos(rincon);
    const clave = claveArteGrimorio(rincon.arte[estado]);
    const sprite = this.textures.exists(clave)
      ? this.add.image(x, y, clave).setScale(220 / this.textures.get(clave).getSourceImage().height).setDepth(3)
      : this.add.text(x, y, estado === 'sellado' ? '🔒' : '🗝️', { fontSize: '120px' }).setOrigin(0.5).setDepth(3);
    if (estado === 'sellado') this.destellos(x, y);
    else {
      const halo = this.add.circle(x, y, 120, PALETA.luciernaga, 0.25).setDepth(2);
      this.tweens.add({ targets: halo, scale: 1.3, alpha: 0.05, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    const etiqueta = this.add.text(x, y + 135, `${rincon.nombre}${estado === 'sellado' ? ' 🔒' : ''}`, { ...estiloTexto(28), align: 'center', wordWrap: { width: 240 } });
    etiqueta.setOrigin(0.5).setDepth(15).setBackgroundColor('#1a0f3dcc').setPadding(16, 6, 16, 8);
    this.add.zone(x, y, 230, 230).setInteractive({ useHandCursor: true }).setDepth(25).on('pointerdown', () => {
      if (this.viajando) return;
      this.tweens.add({ targets: sprite, scale: sprite.scale * 1.08, duration: 90, yoyo: true });
      if (estado === 'sellado') {
        this.cuervo.decir(`${rincon.nombre} está sellado. Para abrirlo necesitas una Llave Mágica de la Tienda del Club.`);
      } else {
        this.viajando = true;
        sonar(this, 'acierto');
        this.cameras.main.fadeOut(350, 11, 6, 32);
        this.cameras.main.once('camerafadeoutcomplete', () => irA(this, destinos.rincon(this.isla.id)));
      }
    });
  }

  private destellos(x: number, y: number): void {
    for (let i = 0; i < 8; i++) {
      const d = this.add.star(x + Phaser.Math.Between(-110, 110), y + Phaser.Math.Between(-110, 90), 4, 4, 14, 0xfff3a0).setDepth(4).setAlpha(0);
      d.setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: d, alpha: 1, scale: 1.4, angle: 90, duration: 700, delay: i * 260, yoyo: true, repeat: -1, repeatDelay: 900 });
    }
  }

  private crearMarcador(): void {
    const titulo = this.add.text(60, 70, this.isla.nombre, { ...estiloTexto(34, '#ffd45e'), wordWrap: { width: 560 } });
    const c = crearMarcador(this, this.partida.perfil.tesoro, titulo);
    c.add(new Boton(this, 150, 310, {
      ancho: 240, alto: 96, texto: '🚲 Volar', tamano: 40, color: 0x3f6fa0,
      alPulsar: () => !this.viajando && irA(this, destinos.archipielago()),
    }));
    c.add(new Boton(this, 150, 190, {
      ancho: 240, alto: 96, texto: '📖 Libro', tamano: 40, color: 0x6b3fa0,
      alPulsar: () => !this.viajando && irA(this, destinos.libro(destinos.isla(this.isla.id))),
    }));
    c.add(crearBotonBaul(this, 150, 430, destinos.isla(this.isla.id), () => !this.viajando));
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
