import type { PresentacionMecanica } from '../../escenas/vistas';
import { OperacionVertical, type RespuestaColumnas } from '../../escenas/ui/OperacionVertical';
import { multiplicacionVertical, type ParametrosMultiplicacion, type RetoMultiplicacion } from './generador';

export const presentacionMultiplicacion: PresentacionMecanica<ParametrosMultiplicacion, RetoMultiplicacion, RespuestaColumnas> = {
  mecanica: multiplicacionVertical,
  crearVista: (escena, x, y, reto) =>
    new OperacionVertical(escena, x, y, {
      operador: '×',
      operandos: [reto.multiplicando, reto.multiplicador],
      columnas: 3,
      solucion: reto.columnas,
      apoyo: 'multiplicacion',
      llevada: reto.llevada,
    }),
};
