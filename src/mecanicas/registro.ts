import { dictado } from './dictado/generador';
import { restaVertical } from './resta-vertical/generador';
import { sumaVertical } from './suma-vertical/generador';
import { tabla } from './tabla/generador';
import { multiplicacionVertical } from './multiplicacion-vertical/generador';
import { clasificar } from './clasificar/generador';
import { corregir } from './corregir/generador';

/** Mecánicas implementadas por el motor. */
export const MECANICAS = [sumaVertical, restaVertical, dictado, tabla, multiplicacionVertical, clasificar, corregir] as const;

/** Ids para la opción `mecanicas` de validarGrimorio. */
export const MECANICAS_DISPONIBLES: readonly string[] = MECANICAS.map((m) => m.id);
