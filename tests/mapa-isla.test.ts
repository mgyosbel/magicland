import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { posicionRepaso, type Isla } from '../src/contenido';
import { cargarGrimorioBase } from '../src/partida';

// Cajas aproximadas (píxeles sobre 1920×1080) de lo que dibuja src/escenas/Isla.ts, medidas en el navegador.
// Rincón, Jefe, Desafío de Repaso, botones y Marcador no pueden tapar nada; las Paradas entre sí quedan fuera (su arte ya está compuesto).
const ANCHO = 1920;
const ALTO = 1080;
const MARGEN = 8;

interface Caja {
  nombre: string;
  izq: number;
  der: number;
  arriba: number;
  abajo: number;
}

interface Elemento {
  libre: boolean;
  cajas: Caja[];
}

/** Proporción ancho/alto de un WebP de public/arte (VP8, VP8L o VP8X). */
function proporcion(arte: string): number {
  const b = readFileSync(`public/arte/${arte}`);
  const tipo = b.toString('ascii', 12, 16);
  const [w, h] =
    tipo === 'VP8X'
      ? [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]
      : tipo === 'VP8L'
        ? [1 + (b.readUInt32LE(21) & 0x3fff), 1 + ((b.readUInt32LE(21) >> 14) & 0x3fff)]
        : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  return w / h;
}

const anchoTexto = (texto: string, tamano: number): number => [...texto].length * tamano * 0.5;

function caja(nombre: string, cx: number, cy: number, w: number, h: number): Caja {
  return { nombre, izq: cx - w / 2, der: cx + w / 2, arriba: cy - h / 2, abajo: cy + h / 2 };
}

/** Líneas que ocupa `texto` partido por palabras en un ancho dado (ancho de letra estimado con `anchoTexto`). */
function lineas(texto: string, tamano: number, ancho: number): number {
  let n = 1;
  let actual = 0;
  const espacio = anchoTexto(' ', tamano);
  for (const palabra of texto.split(' ')) {
    const w = anchoTexto(palabra, tamano);
    if (actual > 0 && actual + espacio + w > ancho) {
      n++;
      actual = w;
    } else actual += (actual > 0 ? espacio : 0) + w;
  }
  return n;
}

// Botones Libro/Volar/Baúl (x 150; y 190/310/430; 240×96 con su sombra) y Marcador (src/escenas/ui/Marcador.ts).
const FIJOS: Caja[] = [
  { nombre: 'Botones Libro/Volar/Baúl', izq: 30, der: 270, arriba: 142, abajo: 486 },
  { nombre: 'Título de la Isla', izq: 30, der: 630, arriba: 15, abajo: 125 },
  { nombre: 'Marcador', izq: ANCHO - 790, der: ANCHO - 30, arriba: 15, abajo: 125 },
];

/** Cuervo Guía (x ANCHO-140, y ALTO+22) con su bocadillo de 600 px (texto de 40 px en 540 px, ~42 px por línea) a la izquierda, centrado 190 px por encima. */
function cajaCuervo(bienvenida: string): Caja {
  const alto = Math.max(120, lineas(bienvenida, 40, 540) * 42 + 50);
  return { nombre: 'Cuervo Guía', izq: 1040, der: ANCHO, arriba: ALTO + 22 - 190 - alto / 2 - 6, abajo: ALTO };
}

const px = (p: { x: number; y: number }) => ({ x: p.x * ANCHO, y: p.y * ALTO });

function elementos(isla: Isla): Elemento[] {
  const lista: Elemento[] = [];
  for (const m of isla.misiones) {
    if (!m.posicion) continue;
    const { x, y } = px(m.posicion);
    const parada = isla.paradas.find((p) => p.id === m.parada)!;
    const altura = parada.altura;
    // Medido: ~12 px por letra (Baloo 30 px) más la chapa del Grado y los márgenes.
    const etiqueta = anchoTexto(m.nombre, 24) + 180;
    lista.push({
      libre: true,
      cajas: [caja(`Parada ${m.nombre}`, x, y + 18 - altura / 2, altura * proporcion(parada.arte), altura), caja(`Etiqueta ${m.nombre}`, x + 12 + (m.etiqueta?.x ?? 0), y + 62 + (m.etiqueta?.y ?? 0), etiqueta, 56)],
    });
  }
  const { jefe } = isla;
  if (jefe.posicion) {
    const { x, y } = px(jefe.posicion);
    // Sin `altura`, la puerta del Jefe está pintada en el fondo y su caja es el halo: puede asomar bajo el Marcador.
    const cajas = [caja(`${jefe.altura ? 'Jefe' : 'Halo del Jefe'} ${jefe.nombre}`, x, y, 220, 220), caja(`Etiqueta ${jefe.nombre}`, x, y + 120, anchoTexto(`${jefe.nombre} ★`, 30) + 36, 50)];
    if (jefe.altura) cajas.push(caja(`Puerta ${jefe.nombre}`, x, y + 60 - jefe.altura / 2, jefe.altura * proporcion(jefe.arte), jefe.altura));
    lista.push({ libre: false, cajas });
  }
  lista.push({ libre: false, cajas: [cajaCuervo(isla.bienvenida), cajaCuervo('¡Has dominado todo lo que hay aquí!')] });
  lista.push({ libre: false, cajas: FIJOS });
  const r = px(posicionRepaso(isla));
  lista.push({
    libre: false,
    cajas: [caja('Desafío de Repaso', r.x, r.y, 140, 140), caja('Etiqueta Desafío de Repaso', r.x, r.y + 82, anchoTexto('Desafío de Repaso', 28) + 32, 47)],
  });
  if (isla.rincon) {
    const { x, y } = px(isla.rincon.posicion);
    const lineas = Math.ceil(anchoTexto(`${isla.rincon.nombre} 🔒`, 28) / 240);
    const ancho = 220 * Math.max(proporcion(isla.rincon.arte.sellado), proporcion(isla.rincon.arte.abierto));
    lista.push({
      libre: false,
      cajas: [
        caja(`Rincón ${isla.rincon.nombre}`, x, y, ancho, 220),
        caja(`Etiqueta ${isla.rincon.nombre}`, x, y + 135, Math.min(272, anchoTexto(isla.rincon.nombre, 28) + 70), lineas * 34 + 12), // wordWrap 240 + relleno 16·2
      ],
    });
  }
  return lista;
}

const separadas = (a: Caja, b: Caja): boolean =>
  a.der + MARGEN <= b.izq || b.der + MARGEN <= a.izq || a.abajo + MARGEN <= b.arriba || b.abajo + MARGEN <= a.arriba;

describe('mapa de cada Isla del Juego Base', () => {
  for (const isla of cargarGrimorioBase().islas) {
    it(`${isla.nombre}: Rincón, Jefe, Desafío de Repaso, Cuervo, botones, Marcador y etiquetas no tapan nada`, () => {
      const lista = elementos(isla);
      const solapes: string[] = [];
      lista.forEach((e, i) =>
        lista.slice(i + 1).forEach((f) => {
          for (const a of e.cajas)
            for (const b of f.cajas) {
              // Entre Paradas, sus sprites pueden tocarse (el arte ya está compuesto), pero no las etiquetas.
              if (e.libre && f.libre && !a.nombre.startsWith('Etiqueta') && !b.nombre.startsWith('Etiqueta')) continue;
              if ((e.cajas === FIJOS && b.nombre.startsWith('Halo')) || (f.cajas === FIJOS && a.nombre.startsWith('Halo'))) continue;
              if (!separadas(a, b)) solapes.push(`${a.nombre} ↔ ${b.nombre}`);
            }
        }),
      );
      expect(solapes.join('\n')).toBe('');
    });

    it(`${isla.nombre}: las etiquetas quedan dentro de la pantalla`, () => {
      const fuera = elementos(isla)
        .flatMap((e) => e.cajas)
        .filter((c) => c.nombre.startsWith('Etiqueta') && (c.izq < 0 || c.der > ANCHO || c.arriba < 0 || c.abajo > ALTO))
        .map((c) => c.nombre);
      expect(fuera.join('\n')).toBe('');
    });
  }
});
