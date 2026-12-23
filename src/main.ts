import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/800.css';
import Phaser from 'phaser';
import { registerSW } from 'virtual:pwa-register';
import { Arranque } from './escenas/Arranque';
import { EscenaArchipielago } from './escenas/Archipielago';
import { EscenaIsla } from './escenas/Isla';
import { EscenaLibro } from './escenas/Libro';
import { EscenaMision } from './escenas/Mision';
import { EscenaPersonalizacion } from './escenas/Personalizacion';
import { ARCHIPIELAGO, destinoTrasArranque, type Destino } from './escenas/flujo';
import { cargarGrimorioBase, Partida } from './partida';
import { abrirAlmacenes } from './persistencia';
import { EscenaPrologo } from './escenas/Prologo';
import { PruebaMecanica } from './escenas/PruebaMecanica';
import { ANCHO, ALTO, PALETA } from './escenas/estilo';

registerSW({ immediate: true });

/** Escena pedida en la URL (útil para desarrollo); null si no se pide ninguna. */
function destinoPedido(parametros: URLSearchParams): Destino | null {
  const prueba = parametros.get('prueba');
  if (prueba === 'suma' || prueba === 'resta') return { escena: 'PruebaMecanica', datos: { tipo: prueba } };
  if (parametros.has('personalizar')) return { escena: 'Personalizacion', datos: {} };
  if (parametros.has('prologo')) return { escena: 'Prologo', datos: {} };
  if (parametros.has('libro')) return { escena: 'Libro', datos: {} };
  const mision = parametros.get('mision');
  if (mision) return { escena: 'Mision', datos: { mision, volver: { escena: 'Isla' } } };
  if (parametros.has('directo')) return ARCHIPIELAGO;
  return null;
}

async function iniciar(): Promise<void> {
  const [partida] = await Promise.all([
    abrirAlmacenes().then((almacenes) =>
      Partida.abrir({ ...almacenes, base: cargarGrimorioBase(), nuevoId: () => crypto.randomUUID(), ahora: () => new Date().toISOString() }),
    ),
    document.fonts.load('800 64px "Baloo 2"').catch(() => undefined),
    document.fonts.load('600 64px "Baloo 2"').catch(() => undefined),
  ]);

  const parametros = new URLSearchParams(location.search);
  const destino = destinoTrasArranque(partida.perfil.aprendiz.porPersonalizar, destinoPedido(parametros));
  const juego = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'juego',
    backgroundColor: PALETA.noche,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: ANCHO, height: ALTO },
    input: { activePointers: 3 },
    scene: [Arranque, EscenaArchipielago, EscenaIsla, EscenaMision, EscenaLibro, EscenaPersonalizacion, EscenaPrologo, PruebaMecanica],
  });
  (window as unknown as { __magicland: Phaser.Game }).__magicland = juego;
  juego.registry.set('partida', partida);
  juego.registry.set('siguiente', destino);
  // ?directo salta la pantalla de inicio (útil para capturas; el audio queda bloqueado).
  if (parametros.has('directo')) {
    juego.events.once('ready', () => {
      juego.scene.stop('Arranque');
      juego.scene.start(destino.escena, destino.datos);
    });
  }
}

void iniciar();
