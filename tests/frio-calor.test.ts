import { describe, expect, it } from 'vitest';
import { crearRng } from '../src/mecanicas/azar';
import { frioCalor, PISTA_CALOR, PISTA_FRIO, type ParametrosFrioCalor } from '../src/mecanicas/frio-calor/generador';
import { GRADOS_MUESTRA } from '../src/mecanicas/frio-calor/muestra';
import { MECANICAS_DISPONIBLES } from '../src/mecanicas/registro';

function leer(p: Record<string, unknown>): ParametrosFrioCalor {
  const r = frioCalor.leerParametros(p);
  if (!r.ok) throw new Error(r.errores.join('; '));
  return r.parametros;
}

const AGUA = { nombre: 'agua', articulo: 'el', emoji: '💧' };
const HIELO = { nombre: 'hielo', articulo: 'el', emoji: '🧊' };
const VAPOR = { nombre: 'vapor', articulo: 'el', emoji: '♨️' };
const NIEVE = { nombre: 'nieve', articulo: 'la', emoji: '❄️' };

describe('frio-calor', () => {
  it('está registrada', () => expect(MECANICAS_DISPONIBLES).toContain('frio-calor'));

  it('acepta los Grados de muestra', () => {
    for (const g of GRADOS_MUESTRA) expect(frioCalor.leerParametros(g.parametros).ok).toBe(true);
  });

  it.each([
    ['sin casos', { modo: 'convertir', casos: [] }, /casos/],
    ['modo desconocido', { modo: 'mezclar', casos: [{ desde: AGUA, hacia: HIELO, accion: 'frio' }] }, /modo/],
    ['acción desconocida', { modo: 'convertir', casos: [{ desde: AGUA, hacia: HIELO, accion: 'viento' }] }, /accion/],
    ['emoji vacío', { modo: 'convertir', casos: [{ desde: { nombre: 'agua', articulo: 'el', emoji: '' }, hacia: HIELO, accion: 'frio' }] }, /emoji/],
    ['sustancia sin nombre', { modo: 'convertir', casos: [{ desde: AGUA, hacia: { articulo: 'el', emoji: '🧊' }, accion: 'frio' }] }, /nombre/],
    ['mismo estado de partida y de llegada', { modo: 'convertir', casos: [{ desde: AGUA, hacia: AGUA, accion: 'frio' }] }, /distint/],
    ['predecir sin resultados alternativos', { modo: 'predecir', casos: [{ desde: AGUA, hacia: HIELO, accion: 'frio' }] }, /opciones/],
  ])('rechaza %s', (_, p, error) => {
    const r = frioCalor.leerParametros(p);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.join('\n')).toMatch(error);
  });

  describe('convertir', () => {
    const p = leer({ modo: 'convertir', casos: [{ desde: AGUA, hacia: HIELO, accion: 'frio' }] });

    it('pide llegar al estado con una consigna', () => {
      const reto = frioCalor.generar(p, crearRng(1));
      expect(reto.consigna).toBe('Convierte el agua en hielo.');
      expect(reto.desde.emoji).toBe('💧');
      expect(reto.hacia.emoji).toBe('🧊');
    });

    it('es correcto aplicar la acción que lleva al estado pedido', () => {
      const reto = frioCalor.generar(p, crearRng(1));
      expect(frioCalor.evaluar(reto, { accion: 'frio' })).toEqual({ correcta: true });
    });

    it('con la acción contraria el Cuervo Guía explica qué hace falta', () => {
      const reto = frioCalor.generar(p, crearRng(1));
      expect(frioCalor.evaluar(reto, { accion: 'calor' })).toEqual({ correcta: false, pista: PISTA_FRIO });
      const derretir = frioCalor.generar(leer({ modo: 'convertir', casos: [{ desde: NIEVE, hacia: AGUA, accion: 'calor' }] }), crearRng(1));
      expect(derretir.consigna).toBe('Convierte la nieve en agua.');
      expect(frioCalor.evaluar(derretir, { accion: 'frio' })).toEqual({ correcta: false, pista: PISTA_CALOR });
    });
  });

  describe('predecir', () => {
    const p = leer({
      modo: 'predecir',
      casos: [
        { desde: HIELO, hacia: AGUA, accion: 'calor' },
        { desde: AGUA, hacia: VAPOR, accion: 'calor' },
        { desde: AGUA, hacia: HIELO, accion: 'frio' },
        { desde: NIEVE, hacia: AGUA, accion: 'calor' },
      ],
    });

    it('pregunta qué pasa y ofrece resultados sin repetir, incluido el correcto y nunca el de partida', () => {
      for (let s = 1; s < 30; s++) {
        const reto = frioCalor.generar(p, crearRng(s));
        expect(reto.consigna).toMatch(/^¿Qué pasa si (calientas|enfrías) (el|la) \p{L}+\?$/u);
        const nombres = reto.opciones.map((o) => o.nombre);
        expect(new Set(nombres).size).toBe(nombres.length);
        expect(nombres.length).toBeGreaterThanOrEqual(2);
        expect(nombres).not.toContain(reto.desde.nombre);
        expect(reto.opciones[reto.correcta]!.nombre).toBe(reto.hacia.nombre);
      }
    });

    it('acierta al elegir el resultado correcto y falla con otro', () => {
      const reto = frioCalor.generar(p, crearRng(3));
      expect(frioCalor.evaluar(reto, { opcion: reto.correcta })).toEqual({ correcta: true });
      const otra = reto.opciones.findIndex((_, i) => i !== reto.correcta);
      const ev = frioCalor.evaluar(reto, { opcion: otra });
      expect(ev.correcta).toBe(false);
      expect(ev.pista).toBe(reto.accion === 'frio' ? PISTA_FRIO : PISTA_CALOR);
    });
  });

  describe('distractores de predecir', () => {
    const casos = [
      { desde: HIELO, hacia: AGUA, accion: 'calor' },
      { desde: AGUA, hacia: VAPOR, accion: 'calor' },
      { desde: AGUA, hacia: HIELO, accion: 'frio' },
      { desde: NIEVE, hacia: AGUA, accion: 'calor' },
    ];

    it('nunca ofrece un estado al que se llega con la misma acción en varios pasos', () => {
      const p = leer({ modo: 'predecir', casos });
      for (let s = 1; s < 40; s++) {
        const reto = frioCalor.generar(p, crearRng(s));
        if (reto.desde.nombre === 'hielo' && reto.accion === 'calor') expect(reto.opciones.map((o) => o.nombre)).not.toContain('vapor');
        if (reto.desde.nombre === 'nieve') expect(reto.opciones.map((o) => o.nombre)).not.toContain('vapor');
      }
    });

    it('rechaza un caso sin distractores válidos', () => {
      const r = frioCalor.leerParametros({ modo: 'predecir', casos: casos.slice(0, 2) });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errores.join()).toMatch(/casos\[0\].*misma acción/);
    });
  });

  it('las pistas no nombran ningún estado', () => {
    for (const pista of [PISTA_FRIO, PISTA_CALOR]) expect(pista).not.toMatch(/agua|hielo|vapor|nieve/i);
  });

  it('no repite caso con el mismo RNG hasta agotar la lista', () => {
    const p = leer({
      modo: 'convertir',
      casos: [
        { desde: AGUA, hacia: HIELO, accion: 'frio' },
        { desde: HIELO, hacia: AGUA, accion: 'calor' },
        { desde: AGUA, hacia: VAPOR, accion: 'calor' },
      ],
    });
    const rng = crearRng(7);
    const consignas = [0, 1, 2].map(() => frioCalor.generar(p, rng).consigna);
    expect(new Set(consignas).size).toBe(3);
  });

  it('es determinista con la misma semilla', () => {
    const p = leer(GRADOS_MUESTRA[1]!.parametros);
    expect(frioCalor.generar(p, crearRng(42))).toEqual(frioCalor.generar(p, crearRng(42)));
  });
});
