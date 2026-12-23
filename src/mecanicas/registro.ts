import { sumaVertical } from './suma-vertical/generador';

/** Mecánicas implementadas por el motor. */
export const MECANICAS = [sumaVertical] as const;

/** Ids para la opción `mecanicas` de validarGrimorio. */
export const MECANICAS_DISPONIBLES: readonly string[] = MECANICAS.map((m) => m.id);
