import { describe, expect, it } from 'vitest';
import type { Habilidad } from '../src/contenido/tipos';
import { crearRng } from '../src/mecanicas/azar';
import { planificarJefe, planificarMision } from '../src/domain/misiones';
import type { ProgresoHabilidades } from '../src/domain/habilidades';

const hab = (id: string, n: number): Habilidad => ({
  id, nombre: id, materia: 'mates', efecto: '', prerrequisitos: [],
  grados: Array.from({ length: n }, (_, i) => ({ numero: i + 1, descripcion: '', mecanica: 'm', parametros: {} })),
});
const suma = hab('suma', 4);
const resta = hab('resta', 3);
const tipos = (r: { tipo: string }[]) => r.map((x) => x.tipo);

describe('planificarMision', () => {
  it('grado 1: sin Grado inferior no hay calentamiento; actuales y sonda en grado 2', () => {
    const plan = planificarMision({ habilidad: suma, progreso: {}, dominadasRepaso: [], rng: crearRng(1) });
    expect(plan.retos).toEqual([
      { habilidad: 'suma', grado: 1, tipo: 'actual' },
      { habilidad: 'suma', grado: 1, tipo: 'actual' },
      { habilidad: 'suma', grado: 1, tipo: 'actual' },
      { habilidad: 'suma', grado: 2, tipo: 'sonda' },
    ]);
  });
  it('grado intermedio: calentamiento en grado-1', () => {
    const plan = planificarMision({ habilidad: suma, progreso: { suma: { dominada: false, grado: 3 } }, dominadasRepaso: [], rng: crearRng(1) });
    expect(plan.retos.map((r) => r.grado)).toEqual([2, 3, 3, 4]);
  });
  it('grado máximo: sin sonda, actual extra', () => {
    const plan = planificarMision({ habilidad: suma, progreso: { suma: { dominada: false, grado: 4 } }, dominadasRepaso: [], rng: crearRng(1) });
    expect(tipos(plan.retos)).toEqual(['calentamiento', 'actual', 'actual', 'actual']);
  });
  it('refuerzo: 2 calentamientos y sin sonda', () => {
    const historial = [1, 2, 3, 4, 5, 6].map((i) => ({ grado: 2, correcta: false, misionId: `m${i % 2}` }));
    const progreso: ProgresoHabilidades = { suma: { dominada: false, grado: 2, historial } };
    const plan = planificarMision({ habilidad: suma, progreso, dominadasRepaso: [], rng: crearRng(1) });
    expect(tipos(plan.retos)).toEqual(['calentamiento', 'calentamiento', 'actual', 'actual']);
  });
  it('repaso a veces, al grado máximo de la Dominada; siempre queda un actual; entre 3 y 5', () => {
    let repasos = 0;
    for (let s = 0; s < 300; s++) {
      const plan = planificarMision({ habilidad: suma, progreso: {}, dominadasRepaso: [resta], rng: crearRng(s) });
      expect(plan.retos.length).toBeGreaterThanOrEqual(3);
      expect(plan.retos.length).toBeLessThanOrEqual(5);
      expect(plan.retos.some((r) => r.tipo === 'actual')).toBe(true);
      expect(plan.retos.at(-1)!.tipo).toBe('sonda');
      const r = plan.retos.find((x) => x.tipo === 'repaso');
      if (r) { repasos++; expect(r).toEqual({ habilidad: 'resta', grado: 3, tipo: 'repaso' }); }
    }
    expect(repasos).toBeGreaterThan(50);
    expect(repasos).toBeLessThan(150);
  });
  it('grado 1 con refuerzo: sin calentamientos, todo al Grado actual', () => {
    const historial = [1, 2, 3, 4, 5, 6].map((i) => ({ grado: 1, correcta: false, misionId: `m${i % 2}` }));
    const progreso: ProgresoHabilidades = { suma: { dominada: false, grado: 1, historial } };
    const plan = planificarMision({ habilidad: suma, progreso, dominadasRepaso: [], rng: crearRng(1) });
    expect(plan.retos).toEqual(Array(4).fill({ habilidad: 'suma', grado: 1, tipo: 'actual' }));
  });
  it('el repaso nunca deja menos de 2 Retos al Grado actual', () => {
    const historial = [1, 2, 3, 4, 5, 6].map((i) => ({ grado: 2, correcta: false, misionId: `m${i % 2}` }));
    const casos: ProgresoHabilidades[] = [{}, { suma: { dominada: false, grado: 2 } }, { suma: { dominada: false, grado: 4 } }, { suma: { dominada: false, grado: 2, historial } }];
    for (const progreso of casos)
      for (let s = 0; s < 100; s++) {
        const plan = planificarMision({ habilidad: suma, progreso, dominadasRepaso: [resta], rng: crearRng(s) });
        expect(plan.retos.length).toBeLessThanOrEqual(5);
        expect(plan.retos.filter((r) => r.tipo === 'actual').length).toBeGreaterThanOrEqual(2);
      }
  });
  it('grado intermedio: el repaso se añade como quinto Reto, sin quitar actuales ni sonda', () => {
    let repasos = 0;
    for (let s = 0; s < 300; s++) {
      const plan = planificarMision({ habilidad: suma, progreso: { suma: { dominada: false, grado: 2 } }, dominadasRepaso: [resta], rng: crearRng(s) });
      const sinRepaso = plan.retos.filter((r) => r.tipo !== 'repaso');
      expect(tipos(sinRepaso)).toEqual(['calentamiento', 'actual', 'actual', 'sonda']);
      if (plan.retos.length === 5) {
        repasos++;
        expect(plan.retos.at(-1)!.tipo).toBe('sonda');
        expect(plan.retos.find((r) => r.tipo === 'repaso')).toEqual({ habilidad: 'resta', grado: 3, tipo: 'repaso' });
      } else expect(plan.retos).toHaveLength(4);
    }
    expect(repasos).toBeGreaterThan(50);
    expect(repasos).toBeLessThan(150);
  });
  it('con refuerzo no hay repaso: 4 Retos centrados en la Habilidad', () => {
    const historial = [1, 2, 3, 4, 5, 6].map((i) => ({ grado: 2, correcta: false, misionId: `m${i % 2}` }));
    for (let s = 0; s < 100; s++) {
      const plan = planificarMision({ habilidad: suma, progreso: { suma: { dominada: false, grado: 2, historial } }, dominadasRepaso: [resta], rng: crearRng(s) });
      expect(tipos(plan.retos)).toEqual(['calentamiento', 'calentamiento', 'actual', 'actual']);
    }
  });
  it('es determinista por semilla', () => {
    const a = planificarMision({ habilidad: suma, progreso: {}, dominadasRepaso: [resta], rng: crearRng(7) });
    const b = planificarMision({ habilidad: suma, progreso: {}, dominadasRepaso: [resta], rng: crearRng(7) });
    expect(a).toEqual(b);
  });
});

describe('planificarJefe', () => {
  const dinosaurios = [
    { habilidad: 'suma', cantidad: 1, grado: 4 },
    { habilidad: 'resta', cantidad: 2, grado: 4 },
    { habilidad: 'tablas', cantidad: 2, grado: 4 },
    { habilidad: 'mult', cantidad: 2, grado: 4 },
  ];

  it('combina las Habilidades: empieza por Tablas, termina por Multiplicación y nunca repite seguida', () => {
    const retos = planificarJefe(dinosaurios).retos;
    const orden = retos.map((r) => r.habilidad);
    expect(orden).toHaveLength(7);
    expect(orden[0]).toBe('tablas');
    expect(orden[6]).toBe('mult');
    orden.slice(1).forEach((h, i) => expect(h).not.toBe(orden[i]));
    for (const e of dinosaurios) expect(orden.filter((h) => h === e.habilidad)).toHaveLength(e.cantidad);
    expect(retos.every((r) => r.grado === 4 && r.tipo === 'actual')).toBe(true);
  });

  it('una sola Habilidad sigue funcionando', () => {
    expect(planificarJefe([{ habilidad: 'suma', cantidad: 1, grado: 3 }]).retos).toEqual([{ habilidad: 'suma', grado: 3, tipo: 'actual' }]);
  });
});
