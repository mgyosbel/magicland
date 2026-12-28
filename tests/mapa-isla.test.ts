import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { posicionRepaso, type Isla } from '../src/contenido';
import { cargarGrimorioBase } from '../src/partida';

// Cajas aproximadas (píxeles sobre 1920×1080) de lo que dibuja src/escenas/Isla.ts, medidas en el navegador.
// Rincón, Jefe y Desafío de Repaso no pueden tapar nada; las Paradas entre sí quedan fuera (su arte ya está compuesto).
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
    const cajas = [caja(`Jefe ${jefe.nombre}`, x, y, 220, 220), caja(`Etiqueta ${jefe.nombre}`, x, y + 120, anchoTexto(`${jefe.nombre} ★`, 30) + 36, 50)];
    if (jefe.altura) cajas.push(caja(`Puerta ${jefe.nombre}`, x, y + 60 - jefe.altura / 2, jefe.altura * proporcion(jefe.arte), jefe.altura));
    lista.push({ libre: false, cajas });
  }
  // Cuervo Guía con su burbuja de bienvenida, abajo a la derecha.
  lista.push({ libre: false, cajas: [{ nombre: 'Cuervo Guía', izq: 1040, der: ANCHO, arriba: 815, abajo: ALTO }] });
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
        caja(`Etiqueta ${isla.rincon.nombre}`, x, y + 135, Math.min(274, anchoTexto(isla.rincon.nombre, 28) + 70), lineas * 34 + 12),
      ],
    });
  }
  return lista;
}

const separadas = (a: Caja, b: Caja): boolean =>
  a.der + MARGEN <= b.izq || b.der + MARGEN <= a.izq || a.abajo + MARGEN <= b.arriba || b.abajo + MARGEN <= a.arriba;

describe('mapa de cada Isla del Juego Base', () => {
  for (const isla of cargarGrimorioBase().islas) {
    it(`${isla.nombre}: Rincón, Jefe, Desafío de Repaso, Cuervo y etiquetas no tapan nada`, () => {
      const lista = elementos(isla);
      const solapes: string[] = [];
      lista.forEach((e, i) =>
        lista.slice(i + 1).forEach((f) => {
          for (const a of e.cajas)
            for (const b of f.cajas) {
              // Entre Paradas, sus sprites pueden tocarse (el arte ya está compuesto), pero no las etiquetas.
              if (e.libre && f.libre && !a.nombre.startsWith('Etiqueta') && !b.nombre.startsWith('Etiqueta')) continue;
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
