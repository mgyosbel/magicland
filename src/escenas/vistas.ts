import type Phaser from 'phaser';
import type { Grado } from '../contenido';
import type { Rng } from '../mecanicas/azar';
import { dictado } from '../mecanicas/dictado/generador';
import { crearVistaDictado, type VistaDictado } from '../mecanicas/dictado/escena';
import { restaVertical } from '../mecanicas/resta-vertical/generador';
import { crearVistaResta } from '../mecanicas/resta-vertical/escena';
import { sumaVertical } from '../mecanicas/suma-vertical/generador';
import { crearVistaSuma } from '../mecanicas/suma-vertical/escena';
import type { OperacionVertical } from './ui/OperacionVertical';

export type VistaDeReto = OperacionVertical | VistaDictado;

type Fabrica = (escena: Phaser.Scene, x: number, y: number, parametros: Record<string, unknown>, rng: Rng) => VistaDeReto;

function con<P, R>(
  mecanica: { leerParametros(p: Record<string, unknown>): { ok: true; parametros: P } | { ok: false; errores: string[] }; generar(p: P, rng: Rng): R },
  vista: (escena: Phaser.Scene, x: number, y: number, reto: R) => VistaDeReto,
): Fabrica {
  return (escena, x, y, parametros, rng) => {
    const p = mecanica.leerParametros(parametros);
    if (!p.ok) throw new Error(p.errores.join('; '));
    return vista(escena, x, y, mecanica.generar(p.parametros, rng));
  };
}

/** Vistas Phaser disponibles por Mecánica. */
const VISTAS: Record<string, Fabrica> = {
  'suma-vertical': con(sumaVertical, crearVistaSuma),
  'resta-vertical': con(restaVertical, crearVistaResta),
  dictado: con(dictado, crearVistaDictado),
};

export function tieneVista(mecanica: string): boolean {
  return mecanica in VISTAS;
}

export function crearVistaReto(escena: Phaser.Scene, x: number, y: number, grado: Grado, rng: Rng): VistaDeReto {
  const fabrica = VISTAS[grado.mecanica];
  if (!fabrica) throw new Error(`La Mecánica "${grado.mecanica}" todavía no tiene escena`);
  return fabrica(escena, x, y, grado.parametros, rng);
}
