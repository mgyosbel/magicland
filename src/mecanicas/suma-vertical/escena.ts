import type Phaser from 'phaser';
import { OperacionVertical } from '../../escenas/ui/OperacionVertical';
import { sumaVertical, type RetoSuma } from './generador';

export function crearVistaSuma(escena: Phaser.Scene, x: number, y: number, reto: RetoSuma): OperacionVertical {
  return new OperacionVertical(escena, x, y, {
    operador: '+',
    operandos: reto.sumandos,
    columnas: 4,
    solucion: reto.columnas,
    apoyo: 'llevadas',
    evaluar: (columnas) => sumaVertical.evaluar(reto, { columnas }),
  });
}
