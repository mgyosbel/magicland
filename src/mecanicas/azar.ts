/** Generador de números aleatorios: devuelve un número en [0, 1). */
export type Rng = () => number;

/** RNG determinista con semilla (mulberry32). */
export function crearRng(semilla: number): Rng {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Entero en [min, max]. */
export function entero(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function elegir<T>(rng: Rng, opciones: readonly T[]): T {
  if (opciones.length === 0) throw new Error('elegir: no hay opciones');
  return opciones[Math.floor(rng() * opciones.length)] as T;
}
