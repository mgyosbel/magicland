import type { Isla } from '../../contenido';

/** Carpeta del arte de las Criaturas; provisional hasta que llegue el de #119 (entonces, arte/criaturas). */
const CARPETA = 'arte/provisional/criaturas';

export const claveCriatura = (id: string): string => `criatura:${id}`;
export const claveHuevo = (islaId: string, agrietado = false): string => `huevo:${islaId}${agrietado ? ':agrietado' : ''}`;

/** Nombre del archivo del Huevo: `isla-dinosaurios` → `huevo-dinosaurio`. */
export function archivoHuevo(islaId: string): string {
  return `huevo-${islaId.replace(/^isla-/, '').replace(/s$/, '')}`;
}

/** [clave, ruta] del arte de las Criaturas y el Huevo de estas Islas. */
export function archivosCriaturas(islas: readonly Isla[]): [string, string][] {
  return islas.flatMap((isla) => [
    ...(isla.criaturas ?? []).map((c): [string, string] => [claveCriatura(c.id), `${CARPETA}/${c.id}.webp`]),
    ...(isla.huevo
      ? ([
          [claveHuevo(isla.id), `${CARPETA}/${archivoHuevo(isla.id)}.webp`],
          [claveHuevo(isla.id, true), `${CARPETA}/${archivoHuevo(isla.id)}-agrietado.webp`],
        ] as [string, string][])
      : []),
  ]);
}
