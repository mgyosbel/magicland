import Phaser from 'phaser';
import { nivelAprendiz, type Tesoro } from '../../domain/recompensas';
import { ANCHO, PALETA } from '../estilo';
import { instalarAccesoFamilia } from './accesoFamilia';
import { estiloTexto, panel } from './base';
import { forma } from './forma';

/** Marcador superior: título de la escena (acceso a Modo Familia), nivel del Aprendiz y Estrellas. */
export function crearMarcador(
  escena: Phaser.Scene,
  tesoro: Tesoro,
  titulo: Phaser.GameObjects.Text,
): Phaser.GameObjects.Container {
  const nivel = nivelAprendiz(tesoro.xp);
  const c = escena.add.container(0, 0).setDepth(40);
  c.add(panel(escena, 330, 70, 600, 110));
  c.add(titulo.setOrigin(0, 0.5));
  instalarAccesoFamilia(escena, escena.add.zone(330, 70, 600, 110).setDepth(41));

  c.add(panel(escena, ANCHO - 330, 70, 600, 110));
  c.add(escena.add.text(ANCHO - 600, 52, `Nivel ${nivel.nivel}`, estiloTexto(36)).setOrigin(0, 0.5));
  const lleno = Math.round(Math.max(22, 240 * nivel.progreso));
  c.add(forma(escena, ANCHO - 600, 80, `barra:${lleno}`, { x: 0, y: 0, ancho: 240, alto: 22 }, (g) => {
    g.fillStyle(PALETA.contornoHex, 1).fillRoundedRect(0, 0, 240, 22, 11);
    g.fillStyle(PALETA.luciernaga, 1).fillRoundedRect(0, 0, lleno, 22, 11);
  }));
  c.add(escena.add.text(ANCHO - 330, 70, `★ ${tesoro.azules}`, estiloTexto(44, PALETA.estrellaAzul)).setOrigin(0, 0.5));
  c.add(escena.add.text(ANCHO - 170, 70, `★ ${tesoro.rojas}`, estiloTexto(44, PALETA.estrellaRoja)).setOrigin(0, 0.5));
  return c;
}
