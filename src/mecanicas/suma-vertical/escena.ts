import type { PresentacionMecanica } from '../../escenas/vistas';
import { OperacionVertical, type RespuestaColumnas } from '../../escenas/ui/OperacionVertical';
import { sumaVertical, type ParametrosSuma, type RetoSuma } from './generador';

export const presentacionSuma: PresentacionMecanica<ParametrosSuma, RetoSuma, RespuestaColumnas> = {
  mecanica: sumaVertical,
  crearVista: (escena, x, y, reto) =>
    new OperacionVertical(escena, x, y, { operador: '+', operandos: reto.sumandos, columnas: 4, solucion: reto.columnas, apoyo: 'llevadas' }),
};
