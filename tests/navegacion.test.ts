import { describe, expect, it } from 'vitest';
import { ARCHIPIELAGO, destinoPedido, destinos, destinoTrasArranque, destinoTrasModoFamilia, irA, siguiente } from '../src/escenas/navegacion';

const url = (q: string) => new URLSearchParams(q);

describe('destinoTrasArranque', () => {
  it('con 2 o más Perfiles va al Selector de Perfiles', () => {
    expect(destinoTrasArranque(false, null, 2)).toEqual({ escena: 'Selector', datos: {} });
    expect(destinoTrasArranque(true, null, 4)).toEqual({ escena: 'Selector', datos: {} });
  });

  it('con un Perfil entra directo', () => {
    expect(destinoTrasArranque(false, null, 1)).toEqual(ARCHIPIELAGO);
  });

  it('un destino pedido manda aunque haya varios Perfiles', () => {
    const pedido = destinos.libro();
    expect(destinoTrasArranque(false, pedido, 3)).toBe(pedido);
  });

  it('un Perfil por personalizar pasa por Personalización, luego Prólogo y acaba en el Archipiélago', () => {
    expect(destinoTrasArranque(true, null)).toEqual({
      escena: 'Personalizacion',
      datos: { despues: { escena: 'Prologo', datos: { despues: ARCHIPIELAGO } } },
    });
  });

  it('un Perfil ya personalizado va directo al Archipiélago', () => {
    expect(destinoTrasArranque(false, null)).toEqual(ARCHIPIELAGO);
  });

  it('un destino pedido en la URL manda aunque falte personalizar', () => {
    const pedido = destinos.libro();
    expect(destinoTrasArranque(true, pedido)).toBe(pedido);
  });
});

describe('destinoPedido', () => {
  it('sin parámetros no pide nada', () => {
    expect(destinoPedido(url(''))).toBeNull();
  });
  it('traduce cada parámetro de prueba a su escena', () => {
    expect(destinoPedido(url('?prueba=resta'))).toEqual({ escena: 'PruebaMecanica', datos: { tipo: 'resta' } });
    expect(destinoPedido(url('?prueba=frio-calor'))).toEqual({ escena: 'PruebaMecanica', datos: { tipo: 'frio-calor' } });
    expect(destinoPedido(url('?prueba=otra'))).toBeNull();
    expect(destinoPedido(url('?habilidad=ingles.greetings'))).toEqual({ escena: 'PruebaMecanica', datos: { habilidad: 'ingles.greetings' } });
    expect(destinoPedido(url('?personalizar'))?.escena).toBe('Personalizacion');
    expect(destinoPedido(url('?prologo'))?.escena).toBe('Prologo');
    expect(destinoPedido(url('?libro&directo'))?.escena).toBe('Libro');
    expect(destinoPedido(url('?tienda&directo'))?.escena).toBe('Tienda');
    expect(destinoPedido(url('?baul&directo'))?.escena).toBe('Baul');
    expect(destinoPedido(url('?directo'))).toEqual(ARCHIPIELAGO);
  });
  it('una Misión pedida vuelve a su Isla', () => {
    expect(destinoPedido(url('?mision=dino-cofre-eco'))).toEqual({
      escena: 'Mision',
      datos: { mision: 'dino-cofre-eco', volver: { escena: 'Isla', datos: {} } },
    });
  });
});

describe('Rincón Secreto', () => {
  it('se abre desde su Isla y vuelve a ella', () => {
    expect(destinos.rincon('isla-a')).toEqual({ escena: 'Rincon', datos: { isla: 'isla-a' } });
    expect(destinoPedido(url('?rincon=isla-a'))).toEqual({ escena: 'Rincon', datos: { isla: 'isla-a' } });
    expect(destinoPedido(url('?historia=isla-a'))).toEqual({ escena: 'HistoriaRincon', datos: { isla: 'isla-a', volver: undefined } });
    expect(destinoPedido(url('?capitulo=isla-a'))).toEqual({ escena: 'Capitulo', datos: { isla: 'isla-a', volver: undefined } });
  });
});

describe('volver', () => {
  it('sin destino pedido, toda escena vuelve al Archipiélago', () => {
    expect(siguiente(undefined)).toEqual(ARCHIPIELAGO);
    expect(siguiente(destinos.isla('dinos'))).toEqual({ escena: 'Isla', datos: { isla: 'dinos' } });
  });
});

describe('irA', () => {
  it('arranca la escena con sus datos (vacíos si no hay)', () => {
    const llamadas: unknown[] = [];
    const escena = { scene: { start: (clave: string, datos?: object) => llamadas.push([clave, datos]) } };
    irA(escena, destinos.libro(destinos.isla('dinos')));
    irA(escena, { escena: 'Arranque' });
    expect(llamadas).toEqual([
      ['Libro', { volver: { escena: 'Isla', datos: { isla: 'dinos' } } }],
      ['Arranque', {}],
    ]);
  });
});

describe('destinoTrasModoFamilia', () => {
  it('si el Perfil activo no cambió, recarga la escena actual', () => {
    expect(destinoTrasModoFamilia(false, true, 3)).toBeNull();
  });

  it('si cambió y quedan 2 o más Perfiles, va al Selector', () => {
    expect(destinoTrasModoFamilia(true, false, 2)).toEqual(destinos.selector());
  });

  it('si cambió al único Perfil y está por personalizar, Apariencia → Prólogo', () => {
    expect(destinoTrasModoFamilia(true, true, 1)).toEqual(destinos.personalizacion(destinos.prologo(ARCHIPIELAGO)));
  });

  it('si cambió al único Perfil ya personalizado, al Archipiélago', () => {
    expect(destinoTrasModoFamilia(true, false, 1)).toEqual(ARCHIPIELAGO);
  });
});
