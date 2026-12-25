import type { Isla } from '../../contenido';
import { rutaArte } from './arteProvisional';

/** Carpeta del arte de las Criaturas y Huevos. */
const CARPETA = 'criaturas';

export const claveCriatura = (id: string): string => `criatura:${id}`;
export const claveHuevo = (islaId: string, agrietado = false): string => `huevo:${islaId}${agrietado ? ':agrietado' : ''}`;

/** Nombre del archivo del Huevo: `isla-dinosaurios` → `huevo-dinosaurio`. */
export function archivoHuevo(islaId: string): string {
  return `huevo-${islaId.replace(/^isla-/, '').replace(/s$/, '')}`;
}

/** [clave, ruta] del arte de las Criaturas y el Huevo de estas Islas. */
export function archivosCriaturas(islas: readonly Isla[]): [string, string][] {
  return islas.flatMap((isla) => [
    ...(isla.criaturas ?? []).map((c): [string, string] => [claveCriatura(c.id), rutaArte(`${CARPETA}/${c.id}.webp`)]),
    ...(isla.huevo
      ? ([
          [claveHuevo(isla.id), rutaArte(`${CARPETA}/${archivoHuevo(isla.id)}.webp`)],
          [claveHuevo(isla.id, true), rutaArte(`${CARPETA}/${archivoHuevo(isla.id)}-agrietado.webp`)],
        ] as [string, string][])
      : []),
  ]);
}
