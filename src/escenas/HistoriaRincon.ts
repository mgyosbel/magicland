import { historiaDelRincon } from '../domain/rincones';
import { destinos, irA, type DatosHistoriaRincon } from './navegacion';
import type { Partida } from '../partida';
import { EscenaNarrada } from './Narrada';

/** La historia de un Rincón con la colección completa: sus Estampas en orden, narradas como el Prólogo. */
export class EscenaHistoriaRincon extends EscenaNarrada {
  private datos: DatosHistoriaRincon = {};

  constructor() {
    super('HistoriaRincon');
  }

  init(datos: DatosHistoriaRincon): void {
    this.datos = datos;
    const partida = this.registry.get('partida') as Partida;
    const isla = partida.islas.find((i) => i.id === datos.isla);
    this.narrar((isla && historiaDelRincon(partida.perfil.tesoro, isla)) ?? []);
  }

  protected salir(): void {
    irA(this, this.datos.volver ?? (this.datos.isla ? destinos.rincon(this.datos.isla) : destinos.baul()));
  }
}
