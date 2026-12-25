import type { Aprendiz, Perfil } from '.';
import type { Apariencia } from './apariencia';
import { NOMBRE_PROVISIONAL, normalizarNombre } from './personalizacion';

/** Máximo de Perfiles en un dispositivo. */
export const MAXIMO_PERFILES = 4;

/** Lo que el Selector de Perfiles y el Modo Familia necesitan para mostrar un Perfil (nombre y retrato). */
export interface ResumenPerfil {
  id: string;
  /** Nombre para mostrar: el elegido o, sin nombre, «Aprendiza»/«Aprendiz» según el Género. */
  nombre: string;
  apariencia: Apariencia;
  /** Aún no ha elegido Apariencia (el Selector lo manda a la Personalización). */
  porPersonalizar: boolean;
  accesoriosEquipados: Record<string, string>;
}

const tieneNombre = (aprendiz: Aprendiz) => aprendiz.nombre.trim() !== '' && aprendiz.nombre !== NOMBRE_PROVISIONAL;

export function nombreVisible(aprendiz: Aprendiz): string {
  if (tieneNombre(aprendiz)) return aprendiz.nombre;
  return aprendiz.apariencia.genero === 'chica' ? 'Aprendiza' : 'Aprendiz';
}

/** Pone nombre al Perfil; vacío lo deja sin nombre. */
export function nombrar(perfil: Perfil, nombre: string): Perfil {
  return { ...perfil, aprendiz: { ...perfil.aprendiz, nombre: normalizarNombre(nombre) || NOMBRE_PROVISIONAL } };
}

export function resumirPerfil(perfil: Perfil): ResumenPerfil {
  const a = perfil.aprendiz;
  return {
    id: perfil.id,
    nombre: nombreVisible(a),
    apariencia: { ...a.apariencia },
    porPersonalizar: a.porPersonalizar,
    accesoriosEquipados: { ...a.accesoriosEquipados },
  };
}
