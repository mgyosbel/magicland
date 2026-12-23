import { describe, expect, it } from 'vitest';
import type { Habilidad } from '../src/contenido';
import { MAX_HISTORIAL, registrarResultado, temasAReforzar, umbralesDe, type RegistroReto } from '../src/domain/grados';
import type { ProgresoHabilidades } from '../src/domain/habilidades';

const grado = (numero: number) => ({ numero, descripcion: '', mecanica: 'm', parametros: {} });
const h: Habilidad = { id: 'h', nombre: 'h', materia: 'mates', efecto: '', prerrequisitos: [], grados: [grado(1), grado(2)] };

function aplicar(p: ProgresoHabilidades, rs: Array<[number, boolean, string]>) {
  let ev;
  for (const [g, c, m] of rs) {
    const r: RegistroReto = { habilidad: 'h', grado: g, correcta: c, misionId: m };
    ({ progreso: p, evento: ev } = registrarResultado(p, h, r));
  }
  return { p, ev };
}

describe('grados', () => {
  it('sube con 4 de 5 en 2 Misiones', () => {
    const { p, ev } = aplicar({}, [[1, true, 'a'], [1, false, 'a'], [1, true, 'a'], [1, true, 'b'], [1, true, 'b']]);
    expect(ev).toEqual({ tipo: 'subida', de: 1, a: 2 });
    expect(p.h!.grado).toBe(2);
  });
  it('no sube con una sola Misión', () => {
    const { p, ev } = aplicar({}, Array.from({ length: 5 }, () => [1, true, 'a'] as [number, boolean, string]));
    expect(ev).toEqual({ tipo: 'ninguno' });
    expect(p.h!.grado).toBe(1);
  });
  it('resultados de otros Grados se registran pero no cuentan', () => {
    const { p } = aplicar({}, [[2, true, 'a'], [2, true, 'b'], [2, true, 'a'], [2, true, 'b']]);
    expect(p.h!.grado).toBe(1);
    expect(p.h!.historial).toHaveLength(4);
  });
  it('nunca baja y domina al superar el máximo', () => {
    const base: ProgresoHabilidades = { h: { dominada: false, grado: 2 } };
    let r = aplicar(base, Array.from({ length: 8 }, () => [2, false, 'x'] as [number, boolean, string]));
    expect(r.p.h!.grado).toBe(2);
    r = aplicar(r.p, [[2, true, 'a'], [2, true, 'a'], [2, true, 'b'], [2, true, 'b']]);
    expect(r.ev).toEqual({ tipo: 'dominada', grado: 2 });
    expect(r.p.h!.dominada).toBe(true);
    expect(r.p.h!.grado).toBe(2);
  });
  it('compatible con registro solo dominada, inmutable y acotado', () => {
    const base: ProgresoHabilidades = { h: { dominada: false } };
    const { p } = aplicar(base, Array.from({ length: 30 }, (_, i) => [3, true, `m${i}`] as [number, boolean, string]));
    expect(base.h).toEqual({ dominada: false });
    expect(p.h!.historial).toHaveLength(MAX_HISTORIAL);
  });
  it('umbrales del Grimorio', () => {
    expect(umbralesDe({ umbrales: { aciertos: 1, ventana: 1, misionesMinimas: 1 } }).aciertos).toBe(1);
    expect(umbralesDe({}).aciertos).toBe(4);
  });
  it('Temas a Reforzar', () => {
    const { p } = aplicar({}, [[1, false, 'a'], [1, false, 'a'], [1, true, 'b'], [1, false, 'b']]);
    expect(temasAReforzar(p)).toEqual(['h']);
    const una = aplicar({}, [[1, false, 'a'], [1, false, 'a']]).p;
    expect(temasAReforzar(una)).toEqual([]);
    expect(temasAReforzar({ h: { ...p.h!, dominada: true } })).toEqual([]);
  });
});
