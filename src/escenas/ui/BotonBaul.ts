import Phaser from 'phaser';
import { destinos, irA, type Destino } from '../navegacion';
import { Boton } from './base';

/** Botón del Baúl del Aprendiz (icono provisional: el cofre). La escena debe cargar el arte `cofre`. */
export function crearBotonBaul(escena: Phaser.Scene, x: number, y: number, volver: Destino, puedePulsar: () => boolean = () => true): Boton {
  const boton = new Boton(escena, x, y, {
    ancho: 240, alto: 96, texto: 'Baúl', tamano: 40, color: 0xa0522d,
    alPulsar: () => puedePulsar() && irA(escena, destinos.baul(volver)),
  });
  const icono = escena.add.image(-62, -2, 'cofre');
  icono.setScale(76 / icono.width);
  boton.add(icono);
  boton.etiqueta.setX(36);
  return boton;
}
