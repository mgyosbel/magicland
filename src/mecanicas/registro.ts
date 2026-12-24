import { dictado } from './dictado/generador';
import { restaVertical } from './resta-vertical/generador';
import { sumaVertical } from './suma-vertical/generador';
import { tabla } from './tabla/generador';
import { multiplicacionVertical } from './multiplicacion-vertical/generador';

/** Mecánicas implementadas por el motor. */
export const MECANICAS = [sumaVertical, restaVertical, dictado, tabla, multiplicacionVertical] as const;

/** Ids para la opción `mecanicas` de validarGrimorio. */
export const MECANICAS_DISPONIBLES: readonly string[] = MECANICAS.map((m) => m.id);
