import Phaser from 'phaser';
import { destinos, irA, siguiente, type DatosLibro } from './navegacion';
import type { Habilidad } from '../contenido';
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


const ANCHO_CARTA = 760;
const ALTO_CARTA = 230;
const PAGINAS = { izquierda: ANCHO / 2 - 435, derecha: ANCHO / 2 + 435 } as const;

/** El Libro de Hechizos: las Habilidades Dominadas brillan; las demás muestran cuánto falta. */
export class EscenaLibro extends Phaser.Scene {
  private datos: DatosLibro = {};

  constructor() {
    super('Libro');
  }

  init(datos: DatosLibro): void {
    this.datos = datos;
  }

  preload(): void {
    cargarArte(this, ['fondoArchipielago', 'cofre']);
  }

  create(): void {
    const partida = this.registry.get('partida') as Partida;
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

    const arbol = crearArbol(partida.catalogo.grimorios);
    const estados = calcularEstados(arbol, partida.perfil.habilidades);
    const habilidades = [...arbol.habilidades.values()];
    const dominadas = habilidades.filter((h) => estados.get(h.id)?.estado === 'dominada').length;
    this.add
      .text(ANCHO / 2, ALTO - 20, `${dominadas} de ${habilidades.length} hechizos dominados`, estiloTexto(32))
      .setOrigin(0.5);

    const dominadasLista = habilidades.filter((h) => estados.get(h.id)?.estado === 'dominada');
    const resto = habilidades
      .filter((h) => estados.get(h.id)?.estado !== 'dominada')
      .sort((a, b) => Number(estados.get(a.id)?.estado === 'sellada') - Number(estados.get(b.id)?.estado === 'sellada'));
    this.pagina(PAGINAS.izquierda, '✦ Hechizos dominados ✦', dominadasLista, estados, partida, 'Aquí brillarán los hechizos que domines.');
    this.pagina(PAGINAS.derecha, 'Aprendiendo', resto, estados, partida, '¡Lo has dominado todo!');

    new Boton(this, 170, 66, { ancho: 240, alto: 100, texto: '← Volver', tamano: 44, color: 0xe08a1e, alPulsar: () => this.volver() });
    crearBotonBaul(this, 170, ALTO - 66, destinos.libro(this.datos.volver));
    new Boton(this, ANCHO - 440, 66, {
      ancho: 250, alto: 100, texto: '🪞 Espejo', tamano: 40, color: 0x2a6a8e,
      alPulsar: () => irA(this, destinos.personalizacion({ escena: 'Libro', datos: this.datos })),
    });
    new Boton(this, ANCHO - 170, 66, {
      ancho: 260, alto: 100, texto: '🌙 Prólogo', tamano: 40, color: 0x4b2f8f,
      alPulsar: () => irA(this, destinos.prologo({ escena: 'Libro', datos: this.datos })),
    });
  }

  private pagina(
    x: number,
    titulo: string,
    lista: Habilidad[],
    estados: Map<string, EstadoHabilidad>,
    partida: Partida,
    vacio: string,
  ): void {
    this.add.text(x, 200, titulo, estiloTexto(44, '#6b3fa0', 0)).setOrigin(0.5);
    if (lista.length === 0) {
      this.add.text(x, 480, vacio, { ...estiloTexto(36, '#8a7aa8', 0), align: 'center', wordWrap: { width: 600 } }).setOrigin(0.5);
      return;
    }
    lista.forEach((h, i) => {
      const carta = this.carta(h, estados.get(h.id)!, gradoActual(partida.perfil.habilidades[h.id]), partida);
      carta.setPosition(x, 250 + ALTO_CARTA / 2 + i * (ALTO_CARTA + 24)).setAlpha(0).setScale(0.85);
      this.tweens.add({ targets: carta, alpha: 1, scale: 1, delay: 120 * i, duration: 350, ease: 'Back.out' });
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

  private volver(): void {
    irA(this, siguiente(this.datos.volver));
  }
}
