import Phaser from 'phaser';
import { destinos, irA, siguiente, type DatosBaul } from './navegacion';
import { RANURAS, type Accesorio, type Criatura, type Isla, type Ranura } from '../contenido';
import { MISIONES_PARA_ECLOSIONAR } from '../domain/criaturas';
import { ANCHO, ALTO, PALETA } from './estilo';
import type { Partida } from '../partida';
import { nombreAprendiz } from '../domain/perfil';
import { cargarArte, claveArteGrimorio } from './recursos';
import { albumDeRincones, type PaginaAlbum } from '../domain/rincones';
import { acotarPagina, paginaDe, paginar } from './ui/paginar';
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
const ANCHO_ETIQUETA = 200;
const GAP_FICHA = 10;
/** Accesorios que caben en una fila; con más, la fila se pagina con ◀ ▶. */
const POR_FILA = 3;
const ANCHO_FLECHA = 70;
const GAP_FLECHA = 8;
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
  { id: 'album', titulo: '📖 Álbum', pintar: (e, z) => e.pintarAlbum(z) },
];
const LADO_ESTAMPA = 200;

/** El Baúl del Aprendiz: lo que tiene, y qué lleva puesto. */
export class EscenaBaul extends Phaser.Scene {
  private datos: DatosBaul = {};
  private partida!: Partida;
  private aprendiz!: AprendizVisual;
  private bici!: BicicletaVisual;
  private zona?: Phaser.GameObjects.Container;
  private compa?: Phaser.GameObjects.GameObject;
  private seccion: SeccionBaul = SECCIONES[0]!;
  /** Página visible de cada fila de Accesorios; sobrevive a equipar y quitar. */
  private paginasFila = new Map<Ranura, number>();
  /** Isla visible en Criaturas (una por página); sobrevive a elegir acompañante. */
  private paginaCriaturas?: number;

  constructor() {
    super('Baul');
  }

  init(datos: DatosBaul): void {
    this.datos = datos;
    this.seccion = SECCIONES.find((s) => s.id === datos.seccion) ?? SECCIONES[0]!;
    this.paginasFila = new Map();
  }

  preload(): void {
    cargarArte(this, ['fondoArchipielago', 'bicicleta', 'cuervo']);
    cargarAprendiz(this);
    const partida = this.registry.get('partida') as Partida;
    void cargarAccesorios(this, partida.genero, partida.accesoriosEquipados);
    cargarMiniaturas(this, partida.genero, partida.accesorios);
    cargarCriaturas(this, partida.islas);
    for (const { rincon } of albumDeRincones(partida.perfil.tesoro, partida.islas)) {
      for (const archivo of [rincon.llave.arte, ...rincon.estampas.map((e) => e.arte)]) {
        const clave = claveArteGrimorio(archivo);
        if (!this.textures.exists(clave)) this.load.image(clave, clave);
      }
    }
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
      const deRanura = accesorios.filter((a) => a.ranura === ranura);
      const paginas = paginar(deRanura, POR_FILA);
      const n = acotarPagina(this.paginasFila.get(ranura) ?? paginaDe(deRanura, POR_FILA, (a) => a.id === equipados[ranura]), paginas.length);
      this.paginasFila.set(ranura, n);
      const x0 = ZONA.x + ANCHO_ETIQUETA + ANCHO_FLECHA + GAP_FLECHA;
      paginas[n]!.forEach((a, i) => {
        const x = x0 + ANCHO_FICHA / 2 + i * (ANCHO_FICHA + GAP_FICHA);
        zona.add(this.ficha(a, x, y, equipados[ranura] === a.id));
      });
      if (paginas.length > 1) {
        const cambiar = (d: number) => () => {
          sonar(this, 'tecla');
          this.paginasFila.set(ranura, acotarPagina(n + d, paginas.length));
          this.pintarSeccion();
        };
        const flecha = (x: number, texto: string, activa: boolean, d: number) => {
          const b = new Boton(this, x, y, { ancho: ANCHO_FLECHA, alto: ALTO_FICHA, texto, tamano: 50, color: 0x3f6fa0, alPulsar: cambiar(d) });
          b.habilitar(activa);
          zona.add(b);
        };
        flecha(x0 - GAP_FLECHA - ANCHO_FLECHA / 2, '◀', n > 0, -1);
        flecha(x0 + POR_FILA * (ANCHO_FICHA + GAP_FICHA) - GAP_FICHA + GAP_FLECHA + ANCHO_FLECHA / 2, '▶', n < paginas.length - 1, 1);
      }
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

  /** La colección de una Isla por página, con siluetas de las que faltan; tocar una la elige como acompañante. */
  pintarCriaturas(zona: Phaser.GameObjects.Container): void {
    const islas = this.partida.islas.filter((i) => i.criaturas?.length);
    const tiene = new Set(this.partida.perfil.tesoro.criaturas ?? []);
    const acompanante = this.partida.acompanante?.id;
    const huevo = this.partida.perfil.tesoro.huevo;
    const n = acotarPagina(
      this.paginaCriaturas ??
        paginaDe(islas, 1, (i) => i.id === huevo?.isla || (i.criaturas ?? []).some((c) => c.id === acompanante)),
      islas.length,
    );
    this.paginaCriaturas = n;
    const isla = islas[n];
    let y = ZONA.y;
    if (isla) {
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
    if (tiene.size === 0 && !huevo) {
      zona.add(
        this.add
          .text(ZONA.x, y + 30, 'Compra un Huevo en la Tienda del Club: tras 3 Misiones, ¡nacerá una Criatura!', {
            ...estiloTexto(32, '#c8bff0'),
            wordWrap: { width: ZONA.ancho },
          })
          .setOrigin(0, 0.5),
      );
    }
    if (islas.length > 1) {
      const yb = ALTO - 100;
      const cambiar = (d: number) => () => {
        this.paginaCriaturas = acotarPagina(n + d, islas.length);
        this.pintarSeccion();
      };
      if (n > 0) zona.add(new Boton(this, ZONA.x + 70, yb, { ancho: 120, alto: 110, texto: '◀', tamano: 50, color: 0x3f6fa0, alPulsar: cambiar(-1) }));
      if (n < islas.length - 1) zona.add(new Boton(this, ZONA.x + ZONA.ancho - 70, yb, { ancho: 120, alto: 110, texto: '▶', tamano: 50, color: 0x3f6fa0, alPulsar: cambiar(1) }));
      zona.add(this.add.text(ZONA.x + 220, yb, `${n + 1} / ${islas.length}`, estiloTexto(36, '#c8bff0')).setOrigin(0.5));
    }
    if (acompanante) {
      zona.add(
        new Boton(this, ZONA.x + ZONA.ancho / 2 + 60, ALTO - 100, {
          ancho: 320, alto: 110, texto: 'Ninguna', tamano: 40, color: 0x2a1a5e,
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

  /** Una página por Rincón Secreto: sus Estampas (huecos las que faltan), su Llave Mágica y, completa, su historia. */
  pintarAlbum(zona: Phaser.GameObjects.Container): void {
    const paginas = paginar(albumDeRincones(this.partida.perfil.tesoro, this.partida.islas), 1);
    const n = acotarPagina(this.datos.pagina ?? 0, paginas.length);
    const pagina = paginas[n]![0];
    if (!pagina) {
      zona.add(this.add.text(ZONA.x, ZONA.y + 40, 'Aún no hay Rincones Secretos en tu Archipiélago.', estiloTexto(34, '#c8bff0')).setOrigin(0, 0.5));
      return;
    }
    this.paginaAlbum(zona, pagina, n);
    if (paginas.length > 1) {
      const y = ALTO - 100;
      const cambiar = (d: number) => () => this.scene.restart({ ...this.datos, seccion: 'album', pagina: acotarPagina(n + d, paginas.length) });
      if (n > 0) zona.add(new Boton(this, ZONA.x + 70, y, { ancho: 120, alto: 110, texto: '◀', tamano: 50, color: 0x3f6fa0, alPulsar: cambiar(-1) }));
      if (n < paginas.length - 1) zona.add(new Boton(this, ZONA.x + ZONA.ancho - 70, y, { ancho: 120, alto: 110, texto: '▶', tamano: 50, color: 0x3f6fa0, alPulsar: cambiar(1) }));
      zona.add(this.add.text(ZONA.x + ZONA.ancho / 2, ZONA.y + 110 + 2 * (LADO_ESTAMPA + 30) + 10, `${n + 1} / ${paginas.length}`, estiloTexto(36, '#c8bff0')).setOrigin(0.5));
    }
  }

  private paginaAlbum(zona: Phaser.GameObjects.Container, p: PaginaAlbum, n: number): void {
    const visto = p.llave || p.ganadas > 0;
    zona.add(this.add.text(ZONA.x, ZONA.y + 10, visto ? p.rincon.nombre : 'Rincón Secreto ???', estiloTexto(40, '#ffd45e')).setOrigin(0, 0.5));
    zona.add(this.add.text(ZONA.x, ZONA.y + 60, `${p.isla.nombre} · Estampas: ${p.ganadas} de ${p.estampas.length}`, estiloTexto(28, '#c8bff0')).setOrigin(0, 0.5));

    // La Llave Mágica, como recuerdo.
    const xl = ZONA.x + ZONA.ancho - 110;
    zona.add(panel(this, xl, ZONA.y + 40, 200, 120, p.llave ? 0x6b3fa0 : 0x2a1a5e));
    const claveLlave = claveArteGrimorio(p.rincon.llave.arte);
    if (p.llave && this.textures.exists(claveLlave)) {
      const img = this.add.image(xl - 50, ZONA.y + 40, claveLlave);
      img.setScale(Math.min(90 / img.width, 90 / img.height));
      zona.add(img);
    } else {
      zona.add(this.add.text(xl - 50, ZONA.y + 40, '🗝️', { fontSize: '64px' }).setOrigin(0.5).setAlpha(p.llave ? 1 : 0.3));
    }
    zona.add(this.add.text(xl + 40, ZONA.y + 40, p.llave ? 'abierta' : '¿?', estiloTexto(28, p.llave ? '#d8ff7a' : '#8f86b8')).setOrigin(0.5));

    const paso = LADO_ESTAMPA + 30;
    const x0 = ZONA.x + ZONA.ancho / 2 - paso;
    const y0 = ZONA.y + 130 + LADO_ESTAMPA / 2;
    p.estampas.forEach(({ estampa, ganada }, i) => {
      const x = x0 + (i % 3) * paso;
      const y = y0 + Math.floor(i / 3) * paso;
      zona.add(panel(this, x, y, LADO_ESTAMPA, LADO_ESTAMPA, ganada ? 0x6b3fa0 : 0x2a1a5e));
      const clave = claveArteGrimorio(estampa.arte);
      if (ganada && this.textures.exists(clave)) {
        const img = this.add.image(x, y, clave);
        img.setScale(Math.min((LADO_ESTAMPA - 20) / img.width, (LADO_ESTAMPA - 20) / img.height));
        zona.add(img);
      } else {
        zona.add(this.add.text(x, y, '?', estiloTexto(100, '#8f7fc8')).setOrigin(0.5).setAlpha(0.6));
      }
    });

    if (p.completa) {
      zona.add(
        new Boton(this, ZONA.x + ZONA.ancho / 2, ALTO - 100, {
          ancho: 420, alto: 110, texto: '📖 Historia', tamano: 48, color: 0xe08a1e,
          alPulsar: () => irA(this, destinos.historiaRincon(p.isla.id, { escena: 'Baul', datos: { ...this.datos, seccion: 'album', pagina: n } })),
        }),
      );
    }
  }

  private volver(): void {
    irA(this, siguiente(this.datos.volver));
  }
}
