import Phaser from 'phaser';
import { nivelAprendiza, type Tesoro } from '../../domain/recompensas';
import { ANCHO, PALETA } from '../estilo';
import { instalarAccesoFamilia } from './accesoFamilia';
import { estiloTexto, panel } from './base';

/** Marcador superior: título de la escena (acceso a Modo Familia), nivel de la Aprendiza y Estrellas. */
export function crearMarcador(
  escena: Phaser.Scene,
  tesoro: Tesoro,
  titulo: Phaser.GameObjects.Text,
): Phaser.GameObjects.Container {
  const nivel = nivelAprendiza(tesoro.xp);
  const c = escena.add.container(0, 0).setDepth(40);
  c.add(panel(escena, 330, 70, 600, 110));
  c.add(titulo.setOrigin(0, 0.5));
  instalarAccesoFamilia(escena, escena.add.zone(330, 70, 600, 110).setDepth(41));

  c.add(panel(escena, ANCHO - 330, 70, 600, 110));
  c.add(escena.add.text(ANCHO - 600, 52, `Nivel ${nivel.nivel}`, estiloTexto(36)).setOrigin(0, 0.5));
  const barra = escena.add.graphics();
  barra.fillStyle(PALETA.contornoHex, 1).fillRoundedRect(ANCHO - 600, 80, 240, 22, 11);
  barra.fillStyle(PALETA.luciernaga, 1).fillRoundedRect(ANCHO - 600, 80, Math.max(22, 240 * nivel.progreso), 22, 11);
  c.add(barra);
  c.add(escena.add.text(ANCHO - 330, 70, `★ ${tesoro.azules}`, estiloTexto(44, PALETA.estrellaAzul)).setOrigin(0, 0.5));
  c.add(escena.add.text(ANCHO - 170, 70, `★ ${tesoro.rojas}`, estiloTexto(44, PALETA.estrellaRoja)).setOrigin(0, 0.5));
  return c;
}
