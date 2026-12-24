import Phaser from 'phaser';
import { irA, siguiente, type DatosBaul } from './navegacion';
import { RANURAS, type Accesorio, type Criatura, type Isla, type Ranura } from '../contenido';
import { MISIONES_PARA_ECLOSIONAR } from '../domain/criaturas';
import { ANCHO, ALTO, PALETA } from './estilo';
import type { Partida } from '../partida';
import { nombreAprendiz } from '../domain/perfil';
import { cargarArte } from './recursos';
import { AprendizVisual, cargarAccesorios, cargarAprendiz } from './ui/AprendizVisual';
import { Boton, estiloTexto, panel, sonar } from './ui/base';
import { CuervoGuia } from './ui/CuervoGuia';
import { cargarMiniaturas, miniaturaAccesorio } from './ui/MiniaturaAccesorio';
import { BicicletaVisual } from './ui/BicicletaVisual';
import { cargarCriaturas, claveCriatura, claveHuevo, imagenCriatura } from './ui/arteCriaturas';

const NOMBRE_RANURA: Record<Ranura, string> = { sombrero: 'Sombreros', capa: 'Capas', varita: 'Varitas', bicicleta: 'Bicicleta' };
const ORDEN_RANURAS: readonly Ranura[] = ['sombrero', 'capa', 'varita', 'bicicleta'];
const ANCHO_FICHA = 220;
const ALTO_FICHA = 160;
const ANCHO_ETIQUETA = 230;
const LADO_CRIATURA = 240;

/** Zona de la derecha donde se pinta la sección elegida. */
const ZONA = { x: 820, y: 290, ancho: ANCHO - 820 - 60, alto: ALTO - 290 - 40 } as const;

/** Una sección del Baúl; Criaturas y Llaves añadirán la suya a la lista. */
interface SeccionBaul {
  id: string;
  titulo: string;
  pintar(escena: EscenaBaul, zona: Phaser.GameObjects.Container): void;
}

const SECCIONES: readonly SeccionBaul[] = [
  { id: 'accesorios', titulo: '✨ Accesorios', pintar: (e, z) => e.pintarAccesorios(z) },
  { id: 'criaturas', titulo: '🦕 Criaturas', pintar: (e, z) => e.pintarCriaturas(z) },
];

/** El Baúl del Aprendiz: lo que tiene, y qué lleva puesto. */
export class EscenaBaul extends Phaser.Scene {
  private datos: DatosBaul = {};
  private partida!: Partida;
  private aprendiz!: AprendizVisual;
  private bici!: BicicletaVisual;
  private zona?: Phaser.GameObjects.Container;
  private compa?: Phaser.GameObjects.GameObject;
  private seccion: SeccionBaul = SECCIONES[0]!;

  constructor() {
    super('Baul');
  }

  init(datos: DatosBaul): void {
    this.datos = datos;
    this.seccion = SECCIONES.find((s) => s.id === datos.seccion) ?? SECCIONES[0]!;
  }

  preload(): void {
    cargarArte(this, ['fondoArchipielago', 'bicicleta', 'cuervo']);
    cargarAprendiz(this);
    const partida = this.registry.get('partida') as Partida;
    void cargarAccesorios(this, partida.genero, partida.accesoriosEquipados);
    cargarMiniaturas(this, partida.genero, partida.accesorios);
    cargarCriaturas(this, partida.islas);
  }

  create(): void {
    this.partida = this.registry.get('partida') as Partida;
    this.add.image(ANCHO / 2, ALTO / 2, 'fondoArchipielago').setDisplaySize(ANCHO, ALTO);
    this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, 0x0b0620, 0.6);

    new Boton(this, 170, 76, { ancho: 260, alto: 120, texto: '← Volver', tamano: 44, color: 0xe08a1e, alPulsar: () => this.volver() });
    this.add.text(ANCHO / 2, 76, `🧳  Baúl del ${nombreAprendiz(this.partida.genero)}`, estiloTexto(72, '#ffd45e')).setOrigin(0.5);

    this.add.existing(panel(this, 400, 590, 680, 860, 0x2a1a5e));
    const equipados = this.partida.accesoriosEquipados;
    this.aprendiz = new AprendizVisual(this, 360, 880, this.partida.aprendiz.apariencia, 600, equipados);
    this.bici = new BicicletaVisual(this, 600, 920, 220, equipados);
    this.pintarCompa();

    SECCIONES.forEach((s, i) => {
      new Boton(this, ZONA.x + 170 + i * 360, 200, {
        ancho: 330, alto: 120, texto: s.titulo, tamano: 40, color: s === this.seccion ? 0x6b3fa0 : 0x2a1a5e,
        alPulsar: () => this.elegir(s),
      });
    });
    this.pintarSeccion();
    this.cameras.main.fadeIn(400, 11, 6, 32);
  }

  private elegir(s: SeccionBaul): void {
    if (s === this.seccion) return;
    this.scene.restart({ ...this.datos, seccion: s.id });
  }

  private pintarSeccion(): void {
    this.zona?.destroy();
    this.zona = this.add.container(0, 0);
    this.seccion.pintar(this, this.zona);
  }

  /** Accesorios del tesoro agrupados por ranura; tocar uno lo Equipa, tocar el Equipado lo quita. */
  pintarAccesorios(zona: Phaser.GameObjects.Container): void {
    const propios = new Set(this.partida.perfil.tesoro.accesorios);
    const accesorios = this.partida.accesorios.filter((a) => propios.has(a.id));
    if (accesorios.length === 0) {
      const cuervo = new CuervoGuia(this, ZONA.x + 140, ZONA.y + 620, 720);
      zona.add(cuervo);
      cuervo.decir('¡Tu Baúl está esperando tesoros! Visita la Tienda del Club con tus Estrellas Azules.', null);
      return;
    }
    const equipados = this.partida.accesoriosEquipados;
    const ranuras = ORDEN_RANURAS.filter((r) => RANURAS.includes(r) && accesorios.some((a) => a.ranura === r));
    const alto = Math.min(ALTO_FICHA + 40, ZONA.alto / ranuras.length);
    ranuras.forEach((ranura, fila) => {
      const y = ZONA.y + ALTO_FICHA / 2 + fila * alto;
      zona.add(this.add.text(ZONA.x, y, NOMBRE_RANURA[ranura], estiloTexto(36, '#ffd45e')).setOrigin(0, 0.5));
      accesorios
        .filter((a) => a.ranura === ranura)
        .forEach((a, i) => {
          const x = ZONA.x + ANCHO_ETIQUETA + ANCHO_FICHA / 2 + i * (ANCHO_FICHA + 20);
          zona.add(this.ficha(a, x, y, equipados[ranura] === a.id));
        });
    });
  }

  private ficha(a: Accesorio, x: number, y: number, puesto: boolean): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    c.add(panel(this, 0, 0, ANCHO_FICHA, ALTO_FICHA, puesto ? 0x6b3fa0 : 0x2a1a5e));
    c.add(miniaturaAccesorio(this, a, 0, -34, 40, this.partida.genero));
    c.add(this.add.text(0, 40, a.nombre, { ...estiloTexto(22), align: 'center', wordWrap: { width: ANCHO_FICHA - 30 } }).setOrigin(0.5));
    if (puesto) {
      const marca = this.add.text(ANCHO_FICHA / 2 - 14, -ALTO_FICHA / 2 + 6, '✓', { ...estiloTexto(44, '#d8ff7a') }).setOrigin(0.5);
      c.add(marca);
      c.add(this.add.rectangle(0, 0, ANCHO_FICHA + 8, ALTO_FICHA + 8).setStrokeStyle(6, PALETA.luzCalida, 1));
    }
    c.setSize(ANCHO_FICHA, ALTO_FICHA).setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => this.alternar(a, puesto));
    return c;
  }

  private alternar(a: Accesorio, puesto: boolean): void {
    if (puesto) this.partida.quitar(a.ranura);
    else this.partida.equipar(a.id);
    sonar(this, puesto ? 'tecla' : 'estrella');
    this.aprendiz.aplicar(this.partida.aprendiz.apariencia, this.partida.accesoriosEquipados);
    this.bici.equipar(this.partida.accesoriosEquipados);
    this.pintarSeccion();
  }

  /** La Criatura acompañante (o el Huevo que se incuba) junto al Aprendiz. */
  private pintarCompa(): void {
    this.compa?.destroy();
    const acompanante = this.partida.acompanante;
    const huevo = this.partida.perfil.tesoro.huevo;
    const clave = acompanante ? claveCriatura(acompanante.id) : huevo ? claveHuevo(huevo.isla) : undefined;
    this.compa = clave ? imagenCriatura(this, clave, 150, 940, 150) : undefined;
  }

  /** La colección de cada Isla con siluetas de las que faltan; tocar una la elige como acompañante. */
  pintarCriaturas(zona: Phaser.GameObjects.Container): void {
    const islas = this.partida.islas.filter((i) => i.criaturas?.length);
    const tiene = new Set(this.partida.perfil.tesoro.criaturas ?? []);
    const acompanante = this.partida.acompanante?.id;
    let y = ZONA.y;
    for (const isla of islas) {
      zona.add(this.add.text(ZONA.x, y + 20, isla.nombre, estiloTexto(36, '#ffd45e')).setOrigin(0, 0.5));
      y += 60;
      isla.criaturas!.forEach((c, i) => {
        const x = ZONA.x + LADO_CRIATURA / 2 + i * (LADO_CRIATURA + 20);
        zona.add(this.fichaCriatura(c, x, y + LADO_CRIATURA / 2, tiene.has(c.id), acompanante === c.id));
      });
      y += LADO_CRIATURA + 30;
      const fila = this.filaHuevo(isla, y);
      if (fila) {
        zona.add(fila);
        y += 110;
      }
    }
    if (tiene.size === 0 && !this.partida.perfil.tesoro.huevo) {
      zona.add(
        this.add
          .text(ZONA.x, y + 30, 'Compra un Huevo en la Tienda del Club: tras 3 Misiones, ¡nacerá una Criatura!', {
            ...estiloTexto(32, '#c8bff0'),
            wordWrap: { width: ZONA.ancho },
          })
          .setOrigin(0, 0.5),
      );
    }
    if (acompanante) {
      zona.add(
        new Boton(this, ZONA.x + ZONA.ancho - 170, ALTO - 110, {
          ancho: 320, alto: 120, texto: 'Ninguna', tamano: 40, color: 0x2a1a5e,
          alPulsar: () => this.acompanar(null),
        }),
      );
    }
  }

  /** El Huevo que se incuba en esta Isla, con su progreso (●●○). */
  private filaHuevo(isla: Isla, y: number): Phaser.GameObjects.Container | undefined {
    const huevo = this.partida.perfil.tesoro.huevo;
    if (!huevo || huevo.isla !== isla.id) return undefined;
    const c = this.add.container(ZONA.x, y + 50);
    c.add(panel(this, 340, 0, 680, 100, 0x2a1a5e));
    c.add(imagenCriatura(this, claveHuevo(isla.id), 60, 0, 80));
    const puntos = '●'.repeat(huevo.misiones) + '○'.repeat(Math.max(0, MISIONES_PARA_ECLOSIONAR - huevo.misiones));
    c.add(this.add.text(120, 0, `${puntos}  ${huevo.misiones} de ${MISIONES_PARA_ECLOSIONAR} Misiones`, estiloTexto(34, '#ffd45e')).setOrigin(0, 0.5));
    return c;
  }

  private fichaCriatura(c: Criatura, x: number, y: number, suya: boolean, elegida: boolean): Phaser.GameObjects.Container {
    const f = this.add.container(x, y);
    f.add(panel(this, 0, 0, LADO_CRIATURA, LADO_CRIATURA, elegida ? 0x6b3fa0 : 0x2a1a5e));
    f.add(imagenCriatura(this, claveCriatura(c.id), 0, -24, 160, { silueta: !suya }));
    f.add(this.add.text(0, LADO_CRIATURA / 2 - 34, suya ? c.nombre : '???', estiloTexto(30, suya ? '#ffffff' : '#8f86b8')).setOrigin(0.5));
    if (elegida) {
      f.add(this.add.text(LADO_CRIATURA / 2 - 20, -LADO_CRIATURA / 2 + 12, '✓', estiloTexto(44, '#d8ff7a')).setOrigin(0.5));
      f.add(this.add.rectangle(0, 0, LADO_CRIATURA + 8, LADO_CRIATURA + 8).setStrokeStyle(6, PALETA.luzCalida, 1));
    }
    if (suya) {
      f.setSize(LADO_CRIATURA, LADO_CRIATURA).setInteractive({ useHandCursor: true });
      f.on('pointerdown', () => this.acompanar(elegida ? null : c.id));
    }
    return f;
  }

  private acompanar(id: string | null): void {
    this.partida.elegirAcompanante(id);
    sonar(this, id ? 'estrella' : 'tecla');
    this.pintarCompa();
    this.pintarSeccion();
  }

  private volver(): void {
    irA(this, siguiente(this.datos.volver));
  }
}
