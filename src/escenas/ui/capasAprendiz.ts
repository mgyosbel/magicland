import type { Ranura } from '../../contenido';
import type { Genero } from '../../domain/perfil';
import { rutaArte } from './arteProvisional';

/** Lo que lleva puesto el Aprendiz, por ranura (ids de Accesorio). */
export type Equipados = Partial<Record<Ranura, string>>;

/** Sombreros cuyo arte trae parte trasera del ala (se dibuja detrás de la cabeza). */
export const SOMBREROS_CON_ALA: ReadonlySet<string> = new Set<string>(['sombrero-luciernagas', 'sombrero-luna-creciente', 'sombrero-cresta-dino', 'sombrero-buho', 'sombrero-astronomo']);

/** Sombreros sin ala (gorros): con ellos no se dibuja el ala del sombrero base detrás de la cabeza. */
export const SOMBREROS_SIN_ALA: ReadonlySet<string> = new Set<string>(['gorro-pompon-viajero']);

const CARPETA = 'accesorios';

export const claveAccesorio = (id: string, genero: Genero): string => `accesorio-${id}-${genero}`;
export const claveAlaSombrero = (id: string, genero: Genero): string => `accesorio-${id}-ala-${genero}`;
export const claveAccesorioBici = (id: string): string => `accesorio-${id}`;

/** Textura (clave, archivo en public/) de un Accesorio; la de la Bicicleta no depende del Género. */
export function archivoAccesorio(a: { id: string; ranura: Ranura }, genero: Genero): [string, string] {
  return a.ranura === 'bicicleta' ? [claveAccesorioBici(a.id), rutaArte(`${CARPETA}/${a.id}.webp`)] : [claveAccesorio(a.id, genero), rutaArte(`${CARPETA}/${a.id}-${genero}.webp`)];
}

/** Texturas (clave → archivo en public/) de lo Equipado; solo eso se carga. */
export function archivosAccesorios(genero: Genero, equipados: Equipados): [string, string][] {
  const archivos: [string, string][] = [];
  for (const ranura of ['sombrero', 'capa', 'varita'] as const) {
    const id = equipados[ranura];
    if (!id) continue;
    archivos.push(archivoAccesorio({ id, ranura }, genero));
    if (ranura === 'sombrero' && SOMBREROS_CON_ALA.has(id)) archivos.push([claveAlaSombrero(id, genero), rutaArte(`${CARPETA}/${id}-ala-${genero}.webp`)]);
  }
  if (equipados.bicicleta) archivos.push(archivoAccesorio({ id: equipados.bicicleta, ranura: 'bicicleta' }, genero));
  return archivos;
}

export type TipoCapa = 'ala' | 'ala-sombrero' | 'piel' | 'cuerpo' | 'capa' | 'pelo' | 'sombrero' | 'varita' | 'ojos';

export interface CapaAprendiz {
  tipo: TipoCapa;
  /** Textura de la capa; `pelo` y `ojos` las resuelve la vista. */
  clave?: string;
}

/**
 * Orden de las capas del Aprendiz, de atrás adelante:
 * ala (salvo con un sombrero sin ala) → (ala del sombrero) → piel → cuerpo → capa → pelo ↔ sombrero → varita → ojos.
 * Un Accesorio sin textura cargada se ignora y queda el aspecto base.
 */
export function capasAprendiz(
  genero: Genero,
  peloDetras: boolean,
  equipados: Equipados,
  hayTextura: (clave: string) => boolean,
): CapaAprendiz[] {
  const accesorio = (ranura: 'sombrero' | 'capa' | 'varita'): string | undefined => {
    const id = equipados[ranura];
    return id && hayTextura(claveAccesorio(id, genero)) ? claveAccesorio(id, genero) : undefined;
  };
  const sombrero = accesorio('sombrero');
  const alaSombrero =
    equipados.sombrero && sombrero && SOMBREROS_CON_ALA.has(equipados.sombrero) ? claveAlaSombrero(equipados.sombrero, genero) : undefined;
  const capa = accesorio('capa');
  const varita = accesorio('varita');

  const sinAla = sombrero !== undefined && SOMBREROS_SIN_ALA.has(equipados.sombrero!);
  const capas: CapaAprendiz[] = sinAla ? [] : [{ tipo: 'ala', clave: `aprendiz-ala-${genero}` }];
  if (alaSombrero && hayTextura(alaSombrero)) capas.push({ tipo: 'ala-sombrero', clave: alaSombrero });
  if (peloDetras) capas.push({ tipo: 'pelo' });
  capas.push({ tipo: 'piel', clave: `aprendiz-piel-${genero}` }, { tipo: 'cuerpo', clave: `aprendiz-cuerpo-${genero}` });
  if (capa) capas.push({ tipo: 'capa', clave: capa });
  if (!peloDetras) capas.push({ tipo: 'pelo' });
  capas.push({ tipo: 'sombrero', clave: sombrero ?? `aprendiz-sombrero-${genero}` });
  if (varita) capas.push({ tipo: 'varita', clave: varita });
  capas.push({ tipo: 'ojos' });
  return capas;
}
