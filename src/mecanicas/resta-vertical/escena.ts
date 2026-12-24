import type { PresentacionMecanica } from '../../escenas/vistas';
import { OperacionVertical, type RespuestaColumnas } from '../../escenas/ui/OperacionVertical';
import { restaVertical, type ParametrosResta, type RetoResta } from './generador';

export const presentacionResta: PresentacionMecanica<ParametrosResta, RetoResta, RespuestaColumnas> = {
  mecanica: restaVertical,
  crearVista: (escena, x, y, reto) =>
    new OperacionVertical(escena, x, y, {
      operador: '−',
      operandos: [reto.minuendo, reto.sustraendo],
      columnas: 3,
      solucion: reto.columnas,
      apoyo: 'tachado',
    }),
};
