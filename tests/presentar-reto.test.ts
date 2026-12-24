import { describe, expect, it } from 'vitest';
import { crearRng } from '../src/mecanicas/azar';
import { presentarReto, type VistaReto } from '../src/mecanicas/contrato';
import { sumaVertical, type RespuestaSuma, type RetoSuma } from '../src/mecanicas/suma-vertical/generador';

/** Vista falsa: devuelve la respuesta que se le pida y anota lo que se le muestra. */
interface VistaFalsa extends VistaReto<RespuestaSuma> {
  reto: RetoSuma;
  respuestaEscrita: RespuestaSuma;
  mostradas: boolean[];
}

function vistaFalsa(reto: RetoSuma): VistaFalsa {
  const vista: VistaFalsa = {
    reto,
    respuestaEscrita: { columnas: [] },
    mostradas: [],
    cifra() {},
    borrar() {},
    limpiar() {},
    respuesta: () => vista.respuestaEscrita,
    mostrarEvaluacion: (e) => void vista.mostradas.push(e.correcta),
    mostrarSolucion() {},
  };
  return vista;
}

describe('presentarReto', () => {
  const parametros = { cifras: 3, llevadas: 1 };

  it('genera el Reto con la Mecánica y se lo da a la vista', () => {
    const { vista } = presentarReto(sumaVertical, parametros, crearRng(7), vistaFalsa);
    expect(vista.reto).toEqual(sumaVertical.generar({ cifras: 3, llevadas: 1, ceroIntermedio: false }, crearRng(7)));
  });

  it('la Mecánica evalúa lo que recoge la vista y la vista muestra el veredicto', () => {
    const { vista, comprobar } = presentarReto(sumaVertical, parametros, crearRng(7), vistaFalsa);
    vista.respuestaEscrita = { columnas: [] };
    const fallo = comprobar();
    expect(fallo.correcta).toBe(false);
    expect(fallo.pista).toBeTruthy();

    vista.respuestaEscrita = { columnas: [...vista.reto.columnas] };
    expect(comprobar().correcta).toBe(true);
    expect(vista.mostradas).toEqual([false, true]);
  });

  it('rechaza parámetros que la Mecánica no admite', () => {
    expect(() => presentarReto(sumaVertical, { cifras: 5 }, crearRng(1), vistaFalsa)).toThrow(/cifras/);
  });
});
