/** Efectos de sonido sintetizados: no necesitan archivos y funcionan offline. */
export type Efecto = 'tecla' | 'acierto' | 'pista' | 'estrella';

const NOTAS: Record<Efecto, { f: number; t: number }[]> = {
  tecla: [{ f: 660, t: 0 }],
  pista: [{ f: 440, t: 0 }, { f: 520, t: 0.12 }],
  acierto: [{ f: 523, t: 0 }, { f: 659, t: 0.1 }, { f: 784, t: 0.2 }, { f: 1047, t: 0.32 }],
  estrella: [{ f: 1319, t: 0 }, { f: 1568, t: 0.08 }],
};

export function tocar(contexto: AudioContext | undefined, efecto: Efecto): void {
  if (!contexto || contexto.state !== 'running') return;
  const ahora = contexto.currentTime;
  for (const { f, t } of NOTAS[efecto]) {
    const osc = contexto.createOscillator();
    const vol = contexto.createGain();
    osc.type = efecto === 'tecla' ? 'triangle' : 'sine';
    osc.frequency.value = f;
    const inicio = ahora + t;
    const dur = efecto === 'tecla' ? 0.08 : 0.25;
    vol.gain.setValueAtTime(0.0001, inicio);
    vol.gain.exponentialRampToValueAtTime(0.18, inicio + 0.015);
    vol.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);
    osc.connect(vol).connect(contexto.destination);
    osc.start(inicio);
    osc.stop(inicio + dur + 0.05);
  }
}
