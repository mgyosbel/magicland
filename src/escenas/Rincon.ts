import Phaser from 'phaser';
import { destinos, irA, type DatosRincon } from './navegacion';
import type { Isla } from '../contenido';
import { textoDeTrozos } from '../contenido/locuciones';
import { coleccionDelRincon } from '../domain/rincones';
import { ANCHO, ALTO, PALETA } from './estilo';
import type { Partida } from '../partida';
import { cargarArte, cargarArteIsla, claveArteGrimorio } from './recursos';
import { Boton, estiloTexto, panel } from './ui/base';
import { CuervoGuia } from './ui/CuervoGuia';

const LADO = 260;
const CENTRO = ANCHO / 2 - 160;
const COLUMNAS = 3;

/** Pantalla de un Rincón Secreto abierto: sus Estampas (ganadas y por ganar) y la entrada a una Exploración. */
export class EscenaRincon extends Phaser.Scene {
  private partida!: Partida;
  private isla!: Isla;

  constructor() {
    super('Rincon');
  }

  preload(): void {
    cargarArte(this, ['cuervo']);
    const partida = this.registry.get('partida') as Partida;
    const isla = this.islaElegida(partida, this.sys.settings.data as DatosRincon);
    cargarArteIsla(this, isla);
    for (const archivo of [isla.rincon?.arte.abierto, ...(isla.rincon?.estampas ?? []).map((e) => e.arte)]) {
      const clave = archivo && claveArteGrimorio(archivo);
      if (clave && !this.textures.exists(clave)) this.load.image(clave, clave);
    }
  }

  create(datos: DatosRincon): void {
    this.partida = this.registry.get('partida') as Partida;
    this.isla = this.islaElegida(this.partida, datos);
    const rincon = this.isla.rincon;
    if (!rincon || this.partida.estadoRincon(this.isla.id) !== 'abierto') {
      irA(this, destinos.isla(this.isla.id));
      return;
    }

    this.add.image(ANCHO / 2, ALTO / 2, claveArteGrimorio(this.isla.tema.fondo)).setDisplaySize(ANCHO, ALTO);
    this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, 0x0b0620, 0.7);
    this.add.text(CENTRO, 80, rincon.nombre, estiloTexto(56, '#ffd45e')).setOrigin(0.5);

    const coleccion = coleccionDelRincon(this.partida.perfil.tesoro, this.isla);
    const resumen = coleccion.completa
      ? '¡Colección completa!'
      : `Estampas: ${coleccion.ganadas} de ${coleccion.estampas.length}`;
    this.add.text(CENTRO, 160, resumen, estiloTexto(40, coleccion.completa ? '#d8ff7a' : PALETA.texto)).setOrigin(0.5);

    const filas = Math.ceil(coleccion.estampas.length / COLUMNAS);
    const paso = LADO + 40;
    const x0 = CENTRO - ((COLUMNAS - 1) * paso) / 2;
    const y0 = 230 + LADO / 2 + (2 - filas) * (paso / 2);
    coleccion.estampas.forEach(({ estampa, ganada }, i) => {
      const x = x0 + (i % COLUMNAS) * paso;
      const y = y0 + Math.floor(i / COLUMNAS) * paso;
      this.add.existing(panel(this, x, y, LADO + 20, LADO + 20, ganada ? 0x6b3fa0 : 0x2a1a5e));
      const clave = claveArteGrimorio(estampa.arte);
      if (ganada && this.textures.exists(clave)) {
        const img = this.add.image(x, y, clave);
        img.setScale(Math.min((LADO - 20) / img.width, (LADO - 20) / img.height));
        this.add.zone(x, y, LADO, LADO).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.cuervo.decir(textoDeTrozos(estampa.frase), null));
      } else {
        this.add.text(x, y, ganada ? '🖼️' : '?', estiloTexto(140, '#8f7fc8')).setOrigin(0.5).setAlpha(ganada ? 1 : 0.6);
      }
      this.add.text(x - LADO / 2 + 10, y - LADO / 2 + 6, `${i + 1}`, estiloTexto(32, ganada ? '#ffd45e' : '#8f7fc8'));
    });

    new Boton(this, 200, 90, {
      ancho: 260, alto: 96, texto: '⬅ Volver', tamano: 40, color: 0x3f6fa0,
      alPulsar: () => irA(this, destinos.isla(this.isla.id)),
    });
    const xExplorar = coleccion.completa ? CENTRO - 220 : CENTRO;
    if (coleccion.completa) {
      new Boton(this, CENTRO + 220, ALTO - 110, {
        ancho: 400, alto: 120, texto: '📖 Historia', tamano: 56, color: 0x6b3fa0,
        alPulsar: () => irA(this, destinos.historiaRincon(this.isla.id, destinos.rincon(this.isla.id))),
      });
    }
    new Boton(this, xExplorar, ALTO - 110, {
      ancho: coleccion.completa ? 400 : 460, alto: 120, texto: '🔦 Explorar', tamano: 56, color: 0xe08a1e,
      alPulsar: () => irA(this, destinos.mision({ exploracion: this.isla.id }, destinos.rincon(this.isla.id))),
    });

    this.cuervo = new CuervoGuia(this, ANCHO - 140, ALTO + 22, 420, 'izquierda').setDepth(30);
    this.cuervo.decir(
      coleccion.completa
        ? '¡Has encontrado todas las Estampas! Toca Historia para escucharla otra vez.'
        : 'Cada Exploración te da una Estampa nueva. ¡Vamos a buscarla!',
      null,
    );
    this.cameras.main.fadeIn(400, 11, 6, 32);
  }

  private cuervo!: CuervoGuia;

  private islaElegida(partida: Partida, datos: DatosRincon | undefined): Isla {
    const islas = partida.catalogo.grimorios.flatMap((g) => g.islas);
    return islas.find((i) => i.id === datos?.isla) ?? islas[0]!;
  }
}
