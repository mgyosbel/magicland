import Phaser from 'phaser';

declare const __VERSION__: string;

/** Opciones de diagnóstico que se leen de la URL; solo para medir en el dispositivo real. */
export interface OpcionesDiagnostico {
  mostrar: boolean;
  /** Factor de resolución interna (1 = 1920×1080). */
  resolucion: number;
  forzarCanvas: boolean;
}

export function opcionesDiagnostico(parametros: URLSearchParams): OpcionesDiagnostico {
  const r = Number(parametros.get('resolucion'));
  return {
    mostrar: parametros.has('diagnostico'),
    resolucion: r > 0 && r <= 1 ? r : 1,
    forzarCanvas: parametros.has('canvas'),
  };
}

/** Escala la cámara de cada escena para dibujar el mundo de 1920×1080 en un lienzo más pequeño. */
export function aplicarResolucion(juego: Phaser.Game, factor: number, ancho: number, alto: number): void {
  if (factor === 1) return;
  juego.events.once(Phaser.Core.Events.READY, () => {
    for (const escena of juego.scene.getScenes(false)) {
      escena.events.on(Phaser.Scenes.Events.CREATE, () => escena.cameras.main.setZoom(factor).centerOn(ancho / 2, alto / 2));
    }
  });
}

function nombreGpu(): string {
  const gl = document.createElement('canvas').getContext('webgl');
  if (!gl) return 'sin WebGL';
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}

/** Panel fijo con versión, renderizador, GPU, tamaño del lienzo y fps en vivo. */
export function mostrarDiagnostico(juego: Phaser.Game): void {
  const panel = document.createElement('pre');
  panel.style.cssText =
    'position:fixed;left:4px;top:4px;z-index:9999;margin:0;padding:6px 8px;font:12px/1.35 monospace;color:#0f0;background:rgba(0,0,0,.75);pointer-events:none;white-space:pre';
  document.body.append(panel);
  const gpu = nombreGpu();
  let peor = 0;
  let largos = 0;
  juego.events.on(Phaser.Core.Events.POST_STEP, (_t: number, delta: number) => {
    peor = Math.max(peor, delta);
    if (delta > 34) largos++;
  });
  setInterval(() => {
    const c = juego.canvas;
    const escenas = juego.scene.getScenes(true).map((s) => s.scene.key).join(',');
    panel.textContent = [
      `versión ${__VERSION__}`,
      `${juego.renderer.type === Phaser.WEBGL ? 'WebGL' : 'Canvas'} · ${gpu}`,
      `lienzo ${c.width}×${c.height} · css ${c.clientWidth}×${c.clientHeight} · dpr ${devicePixelRatio}`,
      `fps ${juego.loop.actualFps.toFixed(0)} · peor ${peor.toFixed(0)} ms · frames >34 ms: ${largos}/s`,
      `escenas ${escenas}`,
    ].join('\n');
    peor = 0;
    largos = 0;
  }, 1000);
}
