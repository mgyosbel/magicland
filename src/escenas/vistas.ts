import type Phaser from 'phaser';
import type { Grado } from '../contenido';
import type { Rng } from '../mecanicas/azar';
import { presentarReto, type Mecanica, type RetoPresentado, type VistaReto } from '../mecanicas/contrato';
import { presentacionDictado } from '../mecanicas/dictado/escena';
import { presentacionResta } from '../mecanicas/resta-vertical/escena';
import { presentacionSuma } from '../mecanicas/suma-vertical/escena';
import { presentacionTabla } from '../mecanicas/tabla/escena';
import { presentacionMultiplicacion } from '../mecanicas/multiplicacion-vertical/escena';
import { presentacionClasificar } from '../mecanicas/clasificar/escena';
import { presentacionElegir } from '../mecanicas/elegir/escena';
import { presentacionFrioCalor } from '../mecanicas/frio-calor/escena';
import { presentacionCorregir } from '../mecanicas/corregir/escena';

/** Vista Phaser de un Reto: un contenedor que recoge la respuesta con el Teclado. */
export type VistaDeReto = Phaser.GameObjects.Container & VistaReto<unknown>;

/** Ficha de una Mecánica en el motor: su lógica pura y cómo se presenta un Reto en pantalla. */
export interface PresentacionMecanica<P, R, A> {
  mecanica: Mecanica<P, R, A>;
  crearVista(escena: Phaser.Scene, x: number, y: number, reto: R): Phaser.GameObjects.Container & VistaReto<A>;
}

type Presentar = (escena: Phaser.Scene, x: number, y: number, parametros: Record<string, unknown>, rng: Rng) => RetoPresentado<VistaDeReto>;

function entrada<P, R, A>({ mecanica, crearVista }: PresentacionMecanica<P, R, A>): [string, Presentar] {
  const presentar: Presentar = (escena, x, y, parametros, rng) =>
    presentarReto(mecanica, parametros, rng, (reto) => crearVista(escena, x, y, reto)) as RetoPresentado<VistaDeReto>;
  return [mecanica.id, presentar];
}

/** Mecánicas con escena, indexadas por el id de su lógica: añadir una Mecánica es añadir su ficha aquí. */
const PRESENTADORES = new Map<string, Presentar>([entrada(presentacionSuma), entrada(presentacionResta), entrada(presentacionDictado), entrada(presentacionTabla), entrada(presentacionMultiplicacion), entrada(presentacionClasificar), entrada(presentacionCorregir), entrada(presentacionElegir), entrada(presentacionFrioCalor)]);

export function tieneVista(mecanica: string): boolean {
  return PRESENTADORES.has(mecanica);
}

/** Genera un Reto para el Grado, lo dibuja en (x, y) y devuelve la vista con su comprobación. */
export function presentarRetoDeGrado(escena: Phaser.Scene, x: number, y: number, grado: Grado, rng: Rng): RetoPresentado<VistaDeReto> {
  const presentar = PRESENTADORES.get(grado.mecanica);
  if (!presentar) throw new Error(`La Mecánica "${grado.mecanica}" todavía no tiene escena`);
  return presentar(escena, x, y, grado.parametros, rng);
}
