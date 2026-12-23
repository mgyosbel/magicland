import type { Aprendiz, Perfil } from '.';
import type { Apariencia, Genero, Peinado } from './apariencia';

/** Nombre con el que nace el Perfil hasta que el Aprendiz elige el suyo. */
export const NOMBRE_PROVISIONAL = 'Aprendiz';

/** Máximo de letras del nombre del Aprendiz. */
export const LIMITE_NOMBRE = 14;

const PEINADO_POR_DEFECTO: Record<Genero, Peinado> = { chica: 'trenzas', chico: 'corto' };

export function peinadoPorDefecto(genero: Genero): Peinado {
  return PEINADO_POR_DEFECTO[genero];
}

/** Cambia el Género y pone el peinado por defecto de ese Género; el resto se conserva. */
export function elegirGenero(apariencia: Apariencia, genero: Genero): Apariencia {
  return { ...apariencia, genero, peinado: peinadoPorDefecto(genero) };
}

/** Quita espacios sobrantes y recorta al límite de letras. */
export function normalizarNombre(texto: string): string {
  return [...texto.replace(/\s+/g, ' ').trimStart()].slice(0, LIMITE_NOMBRE).join('').trimEnd();
}

export function esNombreValido(texto: string): boolean {
  return normalizarNombre(texto).length > 0;
}

/** Nombre con el que se abre el campo de la Personalización: vacío solo si aún no se ha elegido. */
export function nombreParaEditar(aprendiz: Aprendiz): string {
  return aprendiz.porPersonalizar && aprendiz.nombre === NOMBRE_PROVISIONAL ? '' : aprendiz.nombre;
}

/** Aplica la personalización elegida al Perfil; la primera vez queda pendiente hasta acabar el Prólogo. */
export function personalizar(perfil: Perfil, nombre: string, apariencia: Apariencia): Perfil {
  return { ...perfil, aprendiz: { ...perfil.aprendiz, nombre: normalizarNombre(nombre), apariencia: { ...apariencia } } };
}

/** Cierra el primer recorrido (Personalización y Prólogo): Arranque ya irá directo al Archipiélago. */
export function completarPrimeraVez(perfil: Perfil): Perfil {
  if (!perfil.aprendiz.porPersonalizar) return perfil;
  return { ...perfil, aprendiz: { ...perfil.aprendiz, porPersonalizar: false } };
}
