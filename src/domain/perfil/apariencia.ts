/** Opciones de Apariencia del Aprendiz: ids estables, definidos solo aquí. */
export const OPCIONES_APARIENCIA = {
  genero: ['chica', 'chico'],
  /** De más clara a más oscura. */
  piel: ['piel-1', 'piel-2', 'piel-3', 'piel-4', 'piel-5'],
  /** Lista común para ambos Géneros. */
  peinado: ['suelto', 'coleta', 'trenzas', 'rizos'],
  colorPelo: ['negro', 'castano-oscuro', 'castano', 'rubio', 'pelirrojo', 'lila'],
  colorOjos: ['marron', 'avellana', 'verde', 'azul'],
} as const;

type Opciones = typeof OPCIONES_APARIENCIA;
export type Genero = Opciones['genero'][number];
export type Piel = Opciones['piel'][number];
export type Peinado = Opciones['peinado'][number];
export type ColorPelo = Opciones['colorPelo'][number];
export type ColorOjos = Opciones['colorOjos'][number];

export interface Apariencia {
  genero: Genero;
  piel: Piel;
  peinado: Peinado;
  colorPelo: ColorPelo;
  colorOjos: ColorOjos;
  colorSombrero: string;
  colorCapa: string;
}

export const APARIENCIA_INICIAL: Apariencia = {
  genero: 'chica',
  piel: 'piel-2',
  peinado: 'suelto',
  colorPelo: 'castano',
  colorOjos: 'marron',
  colorSombrero: 'morado',
  colorCapa: 'azul',
};

export function esAparienciaValida(x: unknown): x is Apariencia {
  if (typeof x !== 'object' || x === null) return false;
  const a = x as Record<string, unknown>;
  const opciones = OPCIONES_APARIENCIA as Record<string, readonly string[]>;
  return (
    Object.keys(opciones).every((k) => opciones[k]!.includes(a[k] as string)) &&
    typeof a.colorSombrero === 'string' &&
    typeof a.colorCapa === 'string'
  );
}

/** Resuelve los marcadores `{femenino|masculino}` con el Género; el resto del texto queda igual. */
export function resolverGenero(texto: string, genero: Genero): string {
  return texto.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (_, f: string, m: string) => (genero === 'chica' ? f : m));
}

/** Cómo se nombra en pantalla al Aprendiz según su Género. */
export function nombreAprendiz(genero: Genero): string {
  return resolverGenero('{Aprendiza|Aprendiz}', genero);
}
