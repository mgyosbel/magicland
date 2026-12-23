import { describe, expect, it } from 'vitest';
import { destinoTrasArranque } from '../src/escenas/flujo';

describe('destinoTrasArranque', () => {
  it('un Perfil por personalizar pasa por Personalización, luego Prólogo y acaba en el Archipiélago', () => {
    expect(destinoTrasArranque(true, null)).toEqual({
      escena: 'Personalizacion',
      datos: { despues: { escena: 'Prologo', datos: { despues: { escena: 'Archipielago', datos: {} } } } },
    });
  });

  it('un Perfil ya personalizado va directo al Archipiélago', () => {
    expect(destinoTrasArranque(false, null)).toEqual({ escena: 'Archipielago', datos: {} });
  });

  it('un destino pedido en la URL manda aunque falte personalizar', () => {
    const pedido = { escena: 'Libro', datos: {} };
    expect(destinoTrasArranque(true, pedido)).toBe(pedido);
  });
});
