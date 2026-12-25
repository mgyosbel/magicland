import Phaser from 'phaser';
import { destinos, irA, siguiente, type DatosLibro } from './navegacion';
import type { Habilidad } from '../contenido';
import { capitulosDelLibro, type EntradaCapitulos } from '../domain/capitulos';
import { de } from '../domain/gramatica';
import { gradoActual } from '../domain/grados';
import { calcularEstados, crearArbol, type EstadoHabilidad } from '../domain/habilidades';
import { nombreAprendiz } from '../domain/perfil';
import { nivelAprendiz } from '../domain/recompensas';
import { ANCHO, ALTO, PALETA } from './estilo';
import type { Partida } from '../partida';
import { cargarArte } from './recursos';
import { Boton, estiloTexto, panel } from './ui/base';
import { forma } from './ui/forma';
import { crearBotonBaul } from './ui/BotonBaul';
import { acotarPagina, paginar } from './ui/paginar';


const ANCHO_CARTA = 760;
const ALTO_CARTA = 230;
const SEPARACION = 18;
const POR_PAGINA = 3;
const Y_PRIMERA_CARTA = 250 + ALTO_CARTA / 2;
/** Las cartas de Capítulo son más bajas para no quedar bajo el botón del Baúl. */
const ALTO_CAPITULO = 196;
const Y_PRIMER_CAPITULO = 250 + ALTO_CAPITULO / 2;
const PAGINAS = { dominados: ANCHO / 2 - 435, aprendiendo: ANCHO / 2 + 435, capitulos: ANCHO / 2 - 435 } as const;

type LadoLibro = keyof typeof PAGINAS;
type Elemento = Habilidad | EntradaCapitulos;

interface Lado {
  readonly x: number;
  readonly paginas: Elemento[][];
  indice: number;
  cartas: Phaser.GameObjects.Container;
  girando: boolean;
  anterior?: Boton;
  siguiente?: Boton;
  puntos: Phaser.GameObjects.Arc[];
}

/** El Libro de Hechizos: las Habilidades Dominadas brillan; las demás muestran cuánto falta. */
export class EscenaLibro extends Phaser.Scene {
  private datos: DatosLibro = {};
  private partida!: Partida;
  private estados = new Map<string, EstadoHabilidad>();

  constructor() {
    super('Libro');
  }

  init(datos: DatosLibro): void {
    this.datos = { ...datos, paginas: { dominados: 0, aprendiendo: 0, capitulos: 0, ...datos.paginas } };
  }

  preload(): void {
    cargarArte(this, ['fondoArchipielago', 'baul']);
  }

  create(): void {
    const partida = (this.partida = this.registry.get('partida') as Partida);
    this.add.image(ANCHO / 2, ALTO / 2, 'fondoArchipielago').setDisplaySize(ANCHO, ALTO);
    this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, 0x0b0620, 0.6);

    forma(this, 0, 0, 'libro', { x: 70, y: 130, ancho: ANCHO - 140, alto: ALTO - 170 }, (libro) => {
      libro.fillStyle(0x3a1f12, 1).fillRoundedRect(70, 130, ANCHO - 140, ALTO - 170, 40);
      libro.fillStyle(0xf5e6c4, 1).fillRoundedRect(100, 150, ANCHO / 2 - 110, ALTO - 210, 24);
      libro.fillStyle(0xf5e6c4, 1).fillRoundedRect(ANCHO / 2 + 10, 150, ANCHO / 2 - 110, ALTO - 210, 24);
      libro.fillStyle(0x000000, 0.18).fillRect(ANCHO / 2 - 14, 150, 28, ALTO - 210);
    });

    this.add.text(ANCHO / 2, 66, '📖  Libro de Hechizos', estiloTexto(72, '#ffd45e')).setOrigin(0.5);
    const { aprendiz, tesoro } = partida.perfil;
    const titulo = nombreAprendiz(partida.genero);
    const quien = aprendiz.porPersonalizar ? titulo : `${titulo} ${aprendiz.nombre}`;
    this.add.text(ANCHO / 2, 112, `${quien} · Nivel ${nivelAprendiz(tesoro.xp).nivel}`, estiloTexto(30, PALETA.texto)).setOrigin(0.5);

    if (this.datos.seccion === 'capitulos') this.capitulos();
    else this.hechizos();

    new Boton(this, 170, 66, { ancho: 240, alto: 100, texto: '← Volver', tamano: 44, color: 0xe08a1e, alPulsar: () => this.volver() });
    crearBotonBaul(this, 170, ALTO - 66, { escena: 'Libro', datos: this.datos });
    new Boton(this, ANCHO - 440, 66, {
      ancho: 250, alto: 100, texto: '🪞 Espejo', tamano: 40, color: 0x2a6a8e,
      alPulsar: () => irA(this, destinos.personalizacion({ escena: 'Libro', datos: this.datos })),
    });
    const enCapitulos = this.datos.seccion === 'capitulos';
    new Boton(this, ANCHO - 170, 66, {
      ancho: 260, alto: 100, texto: enCapitulos ? '✨ Hechizos' : '📜 Capítulos', tamano: 40, color: 0x4b2f8f,
      alPulsar: () => irA(this, { escena: 'Libro', datos: { ...this.datos, seccion: enCapitulos ? 'hechizos' : 'capitulos' } }),
    });
  }

  private hechizos(): void {
    const arbol = crearArbol(this.partida.catalogo.grimorios);
    const estados = (this.estados = calcularEstados(arbol, this.partida.perfil.habilidades));
    const habilidades = [...arbol.habilidades.values()];
    const dominadas = habilidades.filter((h) => estados.get(h.id)?.estado === 'dominada').length;
    this.add
      .text(ANCHO / 2, ALTO - 20, `${dominadas} de ${habilidades.length} hechizos dominados`, estiloTexto(32))
      .setOrigin(0.5);

    const dominadasLista = habilidades.filter((h) => estados.get(h.id)?.estado === 'dominada');
    const resto = habilidades
      .filter((h) => estados.get(h.id)?.estado !== 'dominada')
      .sort((a, b) => Number(estados.get(a.id)?.estado === 'sellada') - Number(estados.get(b.id)?.estado === 'sellada'));
    this.pagina('dominados', '✦ Hechizos dominados ✦', dominadasLista, 'Aquí brillarán los hechizos que domines.');
    this.pagina('aprendiendo', 'Aprendiendo', resto, '¡Lo has dominado todo!');
  }

  private capitulos(): void {
    const entradas = capitulosDelLibro(this.partida.perfil.tesoro, this.partida.islas);
    const islas = entradas.filter((e) => e.tipo === 'isla');
    const descubiertos = islas.filter((e) => e.estado !== 'bloqueado').length;
    this.add.text(ANCHO / 2, ALTO - 20, `${descubiertos} de ${islas.length} Capítulos descubiertos`, estiloTexto(32)).setOrigin(0.5);
    this.pagina('capitulos', '📜 Capítulos', entradas, '');
    const x = PAGINAS.aprendiendo;
    this.add.text(x, 200, 'Las historias del Club', estiloTexto(44, '#6b3fa0', 0)).setOrigin(0.5);
    this.add
      .text(x, 520, 'Aquí se guardan las historias que ya has vivido.\n\nCada vez que venzas al Jefe de una Isla, descubrirás un Capítulo nuevo.\n\n¡Tócalas para volver a escucharlas!', {
        ...estiloTexto(36, '#4b2f8f', 0), align: 'center', wordWrap: { width: 640 },
      })
      .setOrigin(0.5);
  }

  private pagina(clave: LadoLibro, titulo: string, lista: Elemento[], vacio: string): void {
    const x = PAGINAS[clave];
    this.add.text(x, 200, titulo, estiloTexto(44, '#6b3fa0', 0)).setOrigin(0.5);
    if (lista.length === 0) {
      this.add.text(x, 480, vacio, { ...estiloTexto(36, '#8a7aa8', 0), align: 'center', wordWrap: { width: 600 } }).setOrigin(0.5);
      return;
    }
    const paginas = paginar(lista, POR_PAGINA);
    const indice = acotarPagina(this.datos.paginas![clave] ?? 0, paginas.length);
    this.datos.paginas![clave] = indice;
    const lado: Lado = { x, paginas, indice, cartas: this.add.container(x, 0), girando: false, puntos: [] };
    this.llenar(lado);
    lado.cartas.list.forEach((carta, i) => {
      const c = carta as Phaser.GameObjects.Container;
      c.setAlpha(0).setScale(0.85);
      this.tweens.add({ targets: c, alpha: 1, scale: 1, delay: 120 * i, duration: 350, ease: 'Back.out' });
    });
    if (paginas.length > 1) this.controles(clave, lado);
  }

  /** Flechas, puntos de página y deslizar con el dedo; solo aparecen si el lado tiene más de una página. */
  private controles(clave: LadoLibro, lado: Lado): void {
    const { x } = lado;
    const zona = this.add.zone(x, 615, ANCHO_CARTA + 60, 760).setInteractive().setDepth(-1);
    let inicioX: number | null = null;
    zona.on('pointerdown', (p: Phaser.Input.Pointer) => (inicioX = p.x));
    zona.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (inicioX === null) return;
      const dx = p.x - inicioX;
      inicioX = null;
      if (Math.abs(dx) > 80) this.girar(clave, lado, dx < 0 ? 1 : -1);
    });
    zona.on('pointerout', () => (inicioX = null));

    const flecha = (dx: number, texto: string, dir: 1 | -1) =>
      new Boton(this, x + dx, 200, { ancho: 90, alto: 80, texto, tamano: 40, color: 0x6b3fa0, alPulsar: () => this.girar(clave, lado, dir) });
    lado.anterior = flecha(-345, '◀', -1);
    lado.siguiente = flecha(345, '▶', 1);

    const total = lado.paginas.length;
    for (let i = 0; i < total; i++) {
      lado.puntos.push(this.add.circle(x + (i - (total - 1) / 2) * 34, 998, 9, 0x6b3fa0));
    }
    this.marcarPagina(lado, false);
  }

  private llenar(lado: Lado): void {
    const elementos = lado.paginas[lado.indice]!;
    elementos.forEach((e, i) => {
      const carta = 'tipo' in e
        ? this.cartaCapitulo(e)
        : this.carta(e, this.estados.get(e.id)!, gradoActual(this.partida.perfil.habilidades[e.id]), this.partida);
      carta.setPosition(0, 'tipo' in e ? Y_PRIMER_CAPITULO + i * (ALTO_CAPITULO + SEPARACION) : Y_PRIMERA_CARTA + i * (ALTO_CARTA + SEPARACION));
      lado.cartas.add(carta);
    });
  }

  /** Pasa la página: las cartas actuales salen hacia un lado y las nuevas entran desde el otro. */
  private girar(clave: LadoLibro, lado: Lado, dir: 1 | -1): void {
    const destino = lado.indice + dir;
    if (lado.girando || destino < 0 || destino >= lado.paginas.length) return;
    lado.girando = true;
    lado.indice = destino;
    this.datos.paginas![clave] = destino;
    this.marcarPagina(lado, true);

    const salientes = lado.cartas;
    const salen = salientes.list as Phaser.GameObjects.Container[];
    salen.forEach((carta, i) => {
      this.tweens.add({
        targets: carta,
        x: -dir * 160,
        alpha: 0,
        scaleX: 0.8,
        angle: -dir * 3,
        delay: 45 * i,
        duration: 220,
        ease: 'Cubic.in',
      });
    });
    const salida = 220 + 45 * Math.max(0, salen.length - 1);

    lado.cartas = this.add.container(lado.x, 0);
    this.llenar(lado);
    const entran = lado.cartas.list as Phaser.GameObjects.Container[];
    entran.forEach((carta, i) => {
      carta.setAlpha(0).setScale(0.92).setAngle(dir * 3).setX(dir * 160);
      this.tweens.add({
        targets: carta,
        x: 0,
        alpha: 1,
        scale: 1,
        angle: 0,
        delay: salida * 0.6 + 70 * i,
        duration: 380,
        ease: 'Back.out',
        onComplete: i === entran.length - 1 ? () => (lado.girando = false) : undefined,
      });
    });
    if (entran.length === 0) lado.girando = false;

    this.time.delayedCall(salida + 20, () => {
      salientes.each((carta: Phaser.GameObjects.Container) => {
        this.tweens.killTweensOf(carta);
        carta.each((hijo: Phaser.GameObjects.GameObject) => this.tweens.killTweensOf(hijo));
      });
      salientes.destroy();
    });
  }

  private marcarPagina(lado: Lado, animar: boolean): void {
    const ultima = lado.paginas.length - 1;
    lado.anterior?.habilitar(lado.indice > 0);
    lado.siguiente?.habilitar(lado.indice < ultima);
    lado.puntos.forEach((punto, i) => {
      const activo = i === lado.indice;
      punto.setFillStyle(activo ? 0x6b3fa0 : 0xc9b8e0);
      this.tweens.killTweensOf(punto);
      if (animar) this.tweens.add({ targets: punto, scale: activo ? 1.4 : 1, duration: 260, ease: activo ? 'Back.out' : 'Quad.out' });
      else punto.setScale(activo ? 1.4 : 1);
    });
  }

  private carta(h: Habilidad, estado: EstadoHabilidad, grado: number, partida: Partida): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0);
    const total = h.grados.length;
    if (estado.estado === 'dominada') {
      c.add(panel(this, 0, 0, ANCHO_CARTA, ALTO_CARTA, 0x4b2f8f));
      const brillo = this.add.circle(0, 0, 200, PALETA.luzCalida, 0.12);
      this.tweens.add({ targets: brillo, alpha: 0.03, scale: 1.2, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      c.add(brillo);
      c.add(this.add.text(0, -68, `✦ ${h.nombre} ✦`, estiloTexto(46, '#ffd45e')).setOrigin(0.5));
      c.add(this.add.text(0, 8, h.efecto, { ...estiloTexto(30, PALETA.texto, 0), wordWrap: { width: ANCHO_CARTA - 70 }, align: 'center' }).setOrigin(0.5));
      c.add(this.add.text(0, 78, '★ Dominado', estiloTexto(34, '#ffd45e')).setOrigin(0.5));
      return c;
    }
    if (estado.estado === 'en-aprendizaje') {
      c.add(panel(this, 0, 0, ANCHO_CARTA, ALTO_CARTA, 0x2a1a5e));
      c.add(this.add.text(-ANCHO_CARTA / 2 + 50, -62, h.nombre, estiloTexto(44)).setOrigin(0, 0.5));
      c.add(this.add.text(ANCHO_CARTA / 2 - 50, -62, `Grado ${grado} de ${total}`, estiloTexto(32, '#d8ff7a')).setOrigin(1, 0.5));
      for (let g = 1; g <= total; g++) {
        const x = (g - (total + 1) / 2) * 90;
        const lleno = g < grado;
        const actual = g === grado;
        c.add(this.add.circle(x, 10, 30, lleno ? PALETA.luzCalida : PALETA.contornoHex).setStrokeStyle(6, PALETA.luzCalida, actual ? 1 : 0.5));
        c.add(this.add.text(x, 8, `${g}`, estiloTexto(30, lleno ? '#1a0f3d' : '#fff6dc', lleno ? 0 : 4)).setOrigin(0.5));
      }
      c.add(this.add.text(0, 78, h.grados[grado - 1]?.descripcion ?? '', { ...estiloTexto(26, PALETA.texto, 0), wordWrap: { width: ANCHO_CARTA - 60 }, align: 'center' }).setOrigin(0.5).setAlpha(0.85));
      return c;
    }
    c.add(panel(this, 0, 0, ANCHO_CARTA, ALTO_CARTA, 0x1a0f3d));
    c.setAlpha(0.8);
    c.add(this.add.text(0, -55, '🔒 ???', estiloTexto(48, '#9a8fc8')).setOrigin(0.5));
    const faltan = [...estado.motivo.pendientes, ...estado.motivo.ausentes].map((id) => partida.catalogo.habilidad(id)?.nombre ?? id);
    c.add(
      this.add
        .text(0, 35, `Se abrirá al dominar:\n${faltan.join(', ')}`, { ...estiloTexto(30, '#c8bff0', 0), align: 'center', wordWrap: { width: ANCHO_CARTA - 60 } })
        .setOrigin(0.5),
    );
    return c;
  }

  private cartaCapitulo(e: EntradaCapitulos): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0);
    if (e.tipo === 'isla' && e.estado === 'bloqueado') {
      c.add(panel(this, 0, 0, ANCHO_CARTA, ALTO_CAPITULO, 0x1a0f3d));
      c.setAlpha(0.8);
      c.add(this.add.text(0, -50, '🔒 ???', estiloTexto(48, '#9a8fc8')).setOrigin(0.5));
      c.add(
        this.add
          .text(0, 40, `Vence al Jefe ${de(e.nombreIsla)} para descubrirlo`, { ...estiloTexto(30, '#c8bff0', 0), align: 'center', wordWrap: { width: ANCHO_CARTA - 60 } })
          .setOrigin(0.5),
      );
      return c;
    }
    const aqui = { escena: 'Libro' as const, datos: this.datos };
    const titulo = e.tipo === 'prologo' ? '🌙 Prólogo' : `📜 ${e.titulo}`;
    const subtitulo = e.tipo === 'prologo' ? 'Cómo empezó todo' : e.nombreIsla;
    const destino = e.tipo === 'prologo' ? destinos.prologo(aqui) : destinos.capitulo(e.isla, aqui);
    c.add(new Boton(this, 0, 0, { ancho: ANCHO_CARTA, alto: ALTO_CAPITULO, texto: '', color: 0x4b2f8f, alPulsar: () => irA(this, destino) }));
    c.add(this.add.text(0, -40, titulo, { ...estiloTexto(44, '#ffd45e'), align: 'center', wordWrap: { width: ANCHO_CARTA - 120 } }).setOrigin(0.5));
    c.add(this.add.text(0, 40, subtitulo, estiloTexto(32, PALETA.texto)).setOrigin(0.5));
    c.add(this.add.text(ANCHO_CARTA / 2 - 50, 75, '▶', estiloTexto(40, '#ffd45e')).setOrigin(0.5));
    if (e.tipo === 'isla' && e.estado === 'nuevo') {
      const nuevo = this.add
        .text(ANCHO_CARTA / 2 - 90, -ALTO_CAPITULO / 2 + 10, '¡Nuevo!', { ...estiloTexto(34, '#1a0f3d', 0), backgroundColor: '#ffd45e', padding: { x: 14, y: 6 } })
        .setOrigin(0.5)
        .setAngle(8);
      this.tweens.add({ targets: nuevo, scale: 1.12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      c.add(nuevo);
    }
    return c;
  }

  private volver(): void {
    irA(this, siguiente(this.datos.volver));
  }
}
