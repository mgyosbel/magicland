import type { ProgresoHabilidades } from '../habilidades';
import type { Tesoro } from '../recompensas';
import { APARIENCIA_INICIAL, esAparienciaValida, type Apariencia } from './apariencia';

export * from './apariencia';
export * from './equipar';
export * from './personalizacion';
export * from './perfiles';

/** Versión actual del formato serializado del Perfil. */
export const VERSION_PERFIL = 5;

export interface Aprendiz {
  nombre: string;
  apariencia: Apariencia;
  /** La Apariencia aún no la eligió nadie (Perfil migrado o creado sin elegir). */
  porPersonalizar: boolean;
  /** id de Accesorio equipado por ranura. */
  accesoriosEquipados: Record<string, string>;
  /** id de la Criatura que le acompaña por el mapa. */
  acompanante?: string;
}

export interface Perfil {
  id: string;
  version: number;
  /** Fecha de creación (ISO 8601). */
  creado: string;
  aprendiz: Aprendiz;
  /** Progreso por id de Habilidad; se conservan ids desconocidos. */
  habilidades: ProgresoHabilidades;
  tesoro: Tesoro;
  grimoriosActivos: string[];
}

export function crearPerfil(
  nombre: string,
  id: string,
  creado: string = new Date(0).toISOString(),
  apariencia?: Apariencia,
): Perfil {
  return {
    id,
    version: VERSION_PERFIL,
    creado,
    aprendiz: { nombre, apariencia: { ...(apariencia ?? APARIENCIA_INICIAL) }, porPersonalizar: !apariencia, accesoriosEquipados: {} },
    habilidades: {},
    tesoro: { xp: 0, azules: 0, rojas: 0, verdes: 0, doradas: 0, accesorios: [] },
    grimoriosActivos: [],
  };
}

export function serializar(perfil: Perfil): string {
  return JSON.stringify({ ...perfil, version: VERSION_PERFIL });
}

export type ResultadoDeserializar = { ok: true; perfil: Perfil } | { ok: false; errores: string[] };

type Migracion = (datos: Record<string, unknown>) => Record<string, unknown>;

/** MIGRACIONES[n] transforma un objeto de versión n a versión n+1. */
const MIGRACIONES: Record<number, Migracion> = {
  /** v1 → v2: `aprendiza` pasa a `aprendiz` con Apariencia completa, por personalizar. */
  1: ({ aprendiza, ...resto }) => {
    const a = esObjeto(aprendiza) ? aprendiza : {};
    const previa = esObjeto(a.apariencia) ? a.apariencia : {};
    return { ...resto, aprendiz: { ...a, apariencia: { ...APARIENCIA_INICIAL, ...previa }, porPersonalizar: true } };
  },
  /** v2 → v3: sombrero y capa dejan la Apariencia; se visten con Accesorios (ADR 0004). */
  2: (datos) => {
    const a = esObjeto(datos.aprendiz) ? datos.aprendiz : undefined;
    if (!a || !esObjeto(a.apariencia)) return datos;
    const { colorSombrero: _s, colorCapa: _c, ...apariencia } = a.apariencia;
    return { ...datos, aprendiz: { ...a, apariencia } };
  },
  /** v3 → v4: nueva moneda Estrella Verde; los Perfiles existentes empiezan con 0. */
  3: (datos) => (esObjeto(datos.tesoro) ? { ...datos, tesoro: { verdes: 0, ...datos.tesoro } } : datos),
  /** v4 → v5: nueva moneda Estrella Dorada (Inglés); los Perfiles existentes empiezan con 0. */
  4: (datos) => (esObjeto(datos.tesoro) ? { ...datos, tesoro: { doradas: 0, ...datos.tesoro } } : datos),
};

export function migrar(datos: Record<string, unknown>): Record<string, unknown> | string {
  let v = datos.version;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 1) return 'version: debe ser un entero ≥ 1';
  if (v > VERSION_PERFIL) return `version: ${v} es más nueva que la soportada (${VERSION_PERFIL})`;
  let actual = datos;
  while (v < VERSION_PERFIL) {
    const m = MIGRACIONES[v];
    if (!m) return `version: falta la migración desde ${v}`;
    actual = { ...m(actual), version: v + 1 };
    v++;
  }
  return actual;
}

const esObjeto = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const esNoNeg = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const esListaTextos = (x: unknown): x is string[] => Array.isArray(x) && x.every((s) => typeof s === 'string');

export function validar(d: Record<string, unknown>): string[] {
  const e: string[] = [];
  if (typeof d.id !== 'string' || !d.id) e.push('id: debe ser un texto no vacío');
  if (typeof d.creado !== 'string') e.push('creado: debe ser un texto (fecha ISO)');
  const a = d.aprendiz;
  if (!esObjeto(a)) e.push('aprendiz: debe ser un objeto');
  else {
    if (typeof a.nombre !== 'string' || !a.nombre) e.push('aprendiz.nombre: debe ser un texto no vacío');
    if (!esAparienciaValida(a.apariencia)) e.push('aprendiz.apariencia: opciones de Apariencia desconocidas');
    if (typeof a.porPersonalizar !== 'boolean') e.push('aprendiz.porPersonalizar: debe ser booleano');
    if (!esObjeto(a.accesoriosEquipados) || !Object.values(a.accesoriosEquipados).every((v) => typeof v === 'string'))
      e.push('aprendiz.accesoriosEquipados: debe ser un objeto ranura → id de Accesorio');
    if (a.acompanante !== undefined && typeof a.acompanante !== 'string') e.push('aprendiz.acompanante: debe ser un texto');
  }
  if (!esObjeto(d.habilidades)) e.push('habilidades: debe ser un objeto');
  else
    for (const [id, p] of Object.entries(d.habilidades))
      if (!esObjeto(p) || typeof p.dominada !== 'boolean') e.push(`habilidades.${id}: falta "dominada" booleana`);
  const t = d.tesoro;
  if (!esObjeto(t)) e.push('tesoro: debe ser un objeto');
  else {
    for (const k of ['xp', 'azules', 'rojas', 'verdes', 'doradas'] as const) if (!esNoNeg(t[k])) e.push(`tesoro.${k}: debe ser un número ≥ 0`);
    if (!esListaTextos(t.accesorios)) e.push('tesoro.accesorios: debe ser una lista de textos');
    if (t.criaturas !== undefined && !esListaTextos(t.criaturas)) e.push('tesoro.criaturas: debe ser una lista de textos');
    const h = t.huevo;
    if (h !== undefined && (!esObjeto(h) || typeof h.isla !== 'string' || !esNoNeg(h.misiones)))
      e.push('tesoro.huevo: debe ser { isla: texto, misiones: número ≥ 0 }');
    if (t.llaves !== undefined && !esListaTextos(t.llaves)) e.push('tesoro.llaves: debe ser una lista de textos');
    if (t.capitulos !== undefined && !esListaTextos(t.capitulos)) e.push('tesoro.capitulos: debe ser una lista de textos');
    if (t.estampas !== undefined && (!esObjeto(t.estampas) || !Object.values(t.estampas).every(esListaTextos)))
      e.push('tesoro.estampas: debe ser un objeto Rincón → lista de ids de Estampa');
  }
  if (!esListaTextos(d.grimoriosActivos)) e.push('grimoriosActivos: debe ser una lista de textos');
  return e;
}

/** Interpreta un JSON de Perfil: migra a la versión actual y valida. Conserva campos desconocidos. */
export function deserializar(texto: string): ResultadoDeserializar {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return { ok: false, errores: ['El texto no es JSON válido'] };
  }
  if (!esObjeto(datos)) return { ok: false, errores: ['El Perfil debe ser un objeto JSON'] };
  const migrado = migrar(datos);
  if (typeof migrado === 'string') return { ok: false, errores: [migrado] };
  const errores = validar(migrado);
  if (errores.length) return { ok: false, errores };
  return { ok: true, perfil: migrado as unknown as Perfil };
}
