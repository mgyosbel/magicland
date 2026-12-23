import type Phaser from 'phaser';
import { OperacionVertical } from '../../escenas/ui/OperacionVertical';
import { restaVertical, type RetoResta } from './generador';

export function crearVistaResta(escena: Phaser.Scene, x: number, y: number, reto: RetoResta): OperacionVertical {
  return new OperacionVertical(escena, x, y, {
    operador: '−',
    operandos: [reto.minuendo, reto.sustraendo],
    columnas: 3,
    solucion: reto.columnas,
    apoyo: 'tachado',
    evaluar: (columnas) => restaVertical.evaluar(reto, { columnas }),
  });
}
