import Phaser from 'phaser';
import { claveAccesorioBici, type Equipados } from './capasAprendiz';
import { cargarAccesorios } from './AprendizVisual';

/** La Bicicleta Voladora con su Accesorio Equipado encima (mismo lienzo que `bicicleta.webp`). Centro en el origen. */
export class BicicletaVisual extends Phaser.GameObjects.Container {
  private accesorio?: Phaser.GameObjects.Image;
  private id?: string;

  constructor(escena: Phaser.Scene, x: number, y: number, private readonly ancho: number, equipados: Equipados = {}) {
    super(escena, x, y);
    const base = escena.add.image(0, 0, 'bicicleta');
    base.setScale(ancho / base.width);
    this.add(base);
    escena.add.existing(this);
    this.equipar(equipados);
  }

  /** Cambia el Accesorio de la Bicicleta; sin textura cargada se ve la Bicicleta base. */
  equipar(equipados: Equipados): this {
    this.id = equipados.bicicleta;
    this.dibujar();
    void cargarAccesorios(this.scene, 'chica', { bicicleta: equipados.bicicleta }).then((cargado) => cargado && this.active && this.dibujar());
    return this;
  }

  private dibujar(): void {
    this.accesorio?.destroy();
    this.accesorio = undefined;
    if (!this.id || !this.scene.textures.exists(claveAccesorioBici(this.id))) return;
    this.accesorio = this.scene.add.image(0, 0, claveAccesorioBici(this.id), '__BASE');
    this.accesorio.setScale(this.ancho / this.accesorio.width);
    this.add(this.accesorio);
  }
}
