export interface Destino {
  escena: string;
  datos?: object;
}

export const ARCHIPIELAGO: Destino = { escena: 'Archipielago', datos: {} };

/**
 * Escena tras la pantalla de inicio. Un Perfil por personalizar pasa una vez por
 * Personalización → Prólogo → Archipiélago; un destino pedido explícitamente en la URL manda.
 */
export function destinoTrasArranque(porPersonalizar: boolean, pedido: Destino | null): Destino {
  if (pedido) return pedido;
  if (!porPersonalizar) return ARCHIPIELAGO;
  return { escena: 'Personalizacion', datos: { despues: { escena: 'Prologo', datos: { despues: ARCHIPIELAGO } } } };
}
