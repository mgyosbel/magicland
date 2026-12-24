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
import { destinoPedido, destinoTrasArranque, irA } from './escenas/navegacion';
import { cargarGrimorioBase, Partida } from './partida';
import { abrirAlmacenes } from './persistencia';
import { EscenaPrologo } from './escenas/Prologo';
import { PruebaMecanica } from './escenas/PruebaMecanica';
import { ANCHO, ALTO, PALETA } from './escenas/estilo';
import { aplicarResolucion, mostrarDiagnostico, opcionesDiagnostico } from './diagnostico';

registerSW({ immediate: true });

async function iniciar(): Promise<void> {
  const [partida] = await Promise.all([
    abrirAlmacenes().then((almacenes) =>
      Partida.abrir({ ...almacenes, base: cargarGrimorioBase(), nuevoId: () => crypto.randomUUID(), ahora: () => new Date().toISOString() }),
    ),
    document.fonts.load('800 64px "Baloo 2"').catch(() => undefined),
    document.fonts.load('600 64px "Baloo 2"').catch(() => undefined),
  ]);

  const parametros = new URLSearchParams(location.search);
  const destino = destinoTrasArranque(partida.aprendiz.porPersonalizar, destinoPedido(parametros));
  const diagnostico = opcionesDiagnostico(parametros);
  const juego = new Phaser.Game({
    type: diagnostico.forzarCanvas ? Phaser.CANVAS : Phaser.AUTO,
    parent: 'juego',
    backgroundColor: PALETA.noche,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: ANCHO * diagnostico.resolucion, height: ALTO * diagnostico.resolucion },
    input: { activePointers: 3 },
    scene: [Arranque, EscenaArchipielago, EscenaIsla, EscenaMision, EscenaLibro, EscenaPersonalizacion, EscenaPrologo, PruebaMecanica],
  });
  aplicarResolucion(juego, diagnostico.resolucion, ANCHO, ALTO);
  if (diagnostico.mostrar) mostrarDiagnostico(juego);
  (window as unknown as { __magicland: Phaser.Game }).__magicland = juego;
  juego.registry.set('partida', partida);
  juego.registry.set('siguiente', destino);
  // ?directo salta la pantalla de inicio (útil para capturas; el audio queda bloqueado).
  if (parametros.has('directo')) {
    juego.events.once('ready', () => {
      juego.scene.stop('Arranque');
      irA(juego, destino);
    });
  }
}

void iniciar();
