import { paginasDelCapitulo } from '../domain/capitulos';
import { destinos, irA, type DatosCapitulo } from './navegacion';
import type { Partida } from '../partida';
import { EscenaNarrada } from './Narrada';

/** El Capítulo de una Isla con su Jefe vencido, narrado como el Prólogo; al escucharlo deja de ser «¡Nuevo!». */
export class EscenaCapitulo extends EscenaNarrada {
  private datos: DatosCapitulo = {};

  constructor() {
    super('Capitulo');
  }

  init(datos: DatosCapitulo): void {
    this.datos = datos;
    const partida = this.registry.get('partida') as Partida;
    const isla = partida.islas.find((i) => i.id === datos.isla);
    this.narrar((isla && paginasDelCapitulo(partida.perfil.tesoro, isla)) ?? [], isla?.capitulo?.titulo);
  }

  protected alEmpezar(): void {
    if (this.datos.isla) (this.registry.get('partida') as Partida).escucharCapitulo(this.datos.isla);
  }

  protected salir(): void {
    irA(this, this.datos.volver ?? destinos.isla(this.datos.isla));
  }
}
