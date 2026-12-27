import { describe, expect, it } from 'vitest';
import {
  TESORO_INICIAL,
  comprarAccesorio,
  completarMision,
  estadoEnTienda,
  nivelAprendiz,
  otorgar,
  otorgarAccesorioDeJefe,
  recompensaMision,
  xpParaNivel,
} from '../src/domain/recompensas';
import type { Accesorio } from '../src/contenido';

const capa: Accesorio = { id: 'capa', nombre: 'Capa', ranura: 'capa', precio: { azules: 3 } };
const capaVerde: Accesorio = { id: 'capa-verde', nombre: 'Capa Verde', ranura: 'capa', precio: { verdes: 6 } };
const capaRoja: Accesorio = { id: 'capa-roja', nombre: 'Capa Roja', ranura: 'capa', precio: { rojas: 4 } };
const deJefe: Accesorio = { id: 'corona', nombre: 'Corona', ranura: 'sombrero' };

describe('recompensaMision', () => {
  it('da Azules en mates, Rojas en lengua, Verdes en ciencias y Doradas en inglés', () => {
    expect(recompensaMision('mates', 2)).toMatchObject({ azules: 3, rojas: 0, verdes: 0 });
    expect(recompensaMision('lengua', 2)).toMatchObject({ azules: 0, rojas: 3, verdes: 0 });
    expect(recompensaMision('ciencias', 2)).toMatchObject({ azules: 0, rojas: 0, verdes: 3 });
    expect(recompensaMision('ingles', 2)).toMatchObject({ azules: 0, rojas: 0, verdes: 0, doradas: 3 });
    expect(recompensaMision('mates', 2).doradas).toBe(0);
  });
  it('otorga Verdes sin tocar las demás monedas', () => {
    const t = completarMision({ ...TESORO_INICIAL, azules: 2, rojas: 1, verdes: 4 }, 'ciencias', 1);
    expect(t).toMatchObject({ azules: 2, rojas: 1, verdes: 6 });
  });
  it('siempre da algo de XP, incluso con 0 aciertos o valores inválidos', () => {
    expect(recompensaMision('ingles', 0).xp).toBeGreaterThan(0);
    const r = recompensaMision('mates', -5);
    expect(r.xp).toBeGreaterThan(0);
    expect(r.azules).toBeGreaterThanOrEqual(0);
  });
  it('más aciertos, más XP', () => {
    expect(recompensaMision('mates', 5).xp).toBeGreaterThan(recompensaMision('mates', 1).xp);
  });
});

describe('otorgar', () => {
  it('nunca resta', () => {
    const t = otorgar({ ...TESORO_INICIAL, xp: 10, azules: 2, rojas: 2 }, { xp: -100, azules: -1, rojas: -1, verdes: -1, doradas: -1 });
    expect(t).toMatchObject({ xp: 10, azules: 2, rojas: 2 });
  });
  it('completarMision acumula', () => {
    const t = completarMision(completarMision(TESORO_INICIAL, 'mates', 1), 'lengua', 1);
    expect(t.xp).toBe(30);
    expect(t.azules).toBe(2);
    expect(t.rojas).toBe(2);
  });
});

describe('nivelAprendiz', () => {
  it('curva suave', () => {
    expect(xpParaNivel(1)).toBe(0);
    expect(xpParaNivel(2)).toBe(50);
    expect(xpParaNivel(3)).toBe(150);
    expect(nivelAprendiz(0)).toEqual({ nivel: 1, xpEnNivel: 0, xpParaSiguiente: 50, progreso: 0 });
    expect(nivelAprendiz(100)).toMatchObject({ nivel: 2, xpEnNivel: 50, xpParaSiguiente: 100, progreso: 0.5 });
    expect(nivelAprendiz(150).nivel).toBe(3);
  });
  it('monótono', () => {
    let previo = 1;
    for (let xp = 0; xp < 3000; xp += 7) {
      const n = nivelAprendiz(xp);
      expect(n.nivel).toBeGreaterThanOrEqual(previo);
      expect(n.progreso).toBeGreaterThanOrEqual(0);
      expect(n.progreso).toBeLessThan(1);
      previo = n.nivel;
    }
  });
});

describe('Tienda del Club', () => {
  const rico = { ...TESORO_INICIAL, xp: 40, azules: 5, rojas: 5 };
  it('compra con saldo suficiente sin tocar la XP', () => {
    const r = comprarAccesorio(rico, capa);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.tesoro).toEqual({ xp: 40, azules: 2, rojas: 5, verdes: 0, doradas: 0, accesorios: ['capa'] });
  });
  it('compra en Estrellas Rojas sin tocar las Azules', () => {
    const r = comprarAccesorio(rico, capaRoja);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.tesoro).toEqual({ xp: 40, azules: 5, rojas: 1, verdes: 0, doradas: 0, accesorios: ['capa-roja'] });
  });
  it('rechaza saldo insuficiente', () => {
    const r = comprarAccesorio({ ...rico, azules: 1 }, capa);
    expect(r.ok === false && r.motivo).toBe('saldo-insuficiente');
  });
  it('compra en Estrellas Verdes sin tocar las otras', () => {
    const r = comprarAccesorio({ ...TESORO_INICIAL, azules: 9, rojas: 9, verdes: 7 }, capaVerde);
    expect(r).toMatchObject({ ok: true, tesoro: { azules: 9, rojas: 9, verdes: 1, accesorios: ['capa-verde'] } });
    expect(comprarAccesorio({ ...TESORO_INICIAL, azules: 99, rojas: 99, verdes: 5 }, capaVerde).ok).toBe(false);
    expect(estadoEnTienda({ ...TESORO_INICIAL, verdes: 2 }, capaVerde)).toMatchObject({ moneda: 'verdes', faltan: 4 });
  });
  it('compra en Estrellas Doradas sin tocar las otras', () => {
    const capaDorada: Accesorio = { id: 'capa-dorada', nombre: 'Capa Dorada', ranura: 'capa', precio: { doradas: 6 } };
    const r = comprarAccesorio({ ...TESORO_INICIAL, azules: 9, rojas: 9, verdes: 9, doradas: 7 }, capaDorada);
    expect(r).toMatchObject({ ok: true, tesoro: { azules: 9, rojas: 9, verdes: 9, doradas: 1, accesorios: ['capa-dorada'] } });
    expect(comprarAccesorio({ ...TESORO_INICIAL, azules: 99, rojas: 99, verdes: 99, doradas: 5 }, capaDorada).ok).toBe(false);
    expect(estadoEnTienda({ ...TESORO_INICIAL, doradas: 2 }, capaDorada)).toMatchObject({ moneda: 'doradas', faltan: 4 });
  });
  it('rechaza Rojas insuficientes aunque sobren Azules', () => {
    const r = comprarAccesorio({ ...rico, azules: 99, rojas: 3 }, capaRoja);
    expect(r.ok === false && r.motivo).toBe('saldo-insuficiente');
  });
  it('rechaza repetidos', () => {
    const r = comprarAccesorio({ ...rico, accesorios: ['capa'] }, capa);
    expect(r.ok === false && r.motivo).toBe('ya-lo-tiene');
  });
  it('el Accesorio de Jefe no se compra', () => {
    const r = comprarAccesorio(rico, deJefe);
    expect(r.ok === false && r.motivo).toBe('de-jefe');
  });
  it('otorgarAccesorioDeJefe es idempotente', () => {
    const t = otorgarAccesorioDeJefe(otorgarAccesorioDeJefe(rico, 'corona'), 'corona');
    expect(t.accesorios).toEqual(['corona']);
    expect(t.azules).toBe(5);
  });
});

describe('estadoEnTienda', () => {
  const sombrero: Accesorio = { id: 'sombrero', nombre: 'Sombrero', ranura: 'sombrero', precio: { azules: 15 } };
  it('comprable con Estrellas suficientes', () => {
    expect(estadoEnTienda({ ...TESORO_INICIAL, azules: 15 }, sombrero)).toEqual({ tipo: 'comprable', precio: 15, moneda: 'azules' });
  });
  it('dice cuántas faltan', () => {
    expect(estadoEnTienda({ ...TESORO_INICIAL, azules: 4 }, sombrero)).toEqual({ tipo: 'faltan', precio: 15, moneda: 'azules', faltan: 11 });
  });
  it('precio en Rojas: cuenta solo las Rojas', () => {
    expect(estadoEnTienda({ ...TESORO_INICIAL, azules: 99, rojas: 1 }, capaRoja)).toEqual({
      tipo: 'faltan',
      precio: 4,
      moneda: 'rojas',
      faltan: 3,
    });
    expect(estadoEnTienda({ ...TESORO_INICIAL, rojas: 4 }, capaRoja)).toEqual({ tipo: 'comprable', precio: 4, moneda: 'rojas' });
  });
  it('ya comprado es tuyo', () => {
    expect(estadoEnTienda({ ...TESORO_INICIAL, accesorios: ['sombrero'] }, sombrero)).toEqual({ tipo: 'tuyo' });
  });
  it('el del Jefe: candado si no lo tiene, tuyo si lo ganó', () => {
    expect(estadoEnTienda(TESORO_INICIAL, deJefe)).toEqual({ tipo: 'de-jefe' });
    expect(estadoEnTienda({ ...TESORO_INICIAL, accesorios: [deJefe.id] }, deJefe)).toEqual({ tipo: 'tuyo' });
  });
});
