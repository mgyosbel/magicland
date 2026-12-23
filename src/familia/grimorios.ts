import { revisarConjunto, validarGrimorio, type Grimorio } from '../contenido';

export type ResultadoImportacion =
  | { ok: true; grimorio: Grimorio; avisos: string[] }
  | { ok: false; errores: string[] };

/**
 * Valida un Grimorio pegado o leído de un archivo frente a los ya cargados.
 * Un Grimorio con el mismo id reemplaza al anterior (salvo el Juego Base).
 */
export function prepararImportacion(
  texto: string,
  cargados: readonly Grimorio[],
  mecanicas: readonly string[],
  idBase: string,
): ResultadoImportacion {
  let datos: unknown;
  try {
    datos = JSON.parse(texto);
  } catch {
    return { ok: false, errores: ['El texto no es JSON válido. Revisa que esté completo.'] };
  }
  const r = validarGrimorio(datos, { mecanicas });
  if (!r.ok) return { ok: false, errores: r.errores };
  const grimorio = r.grimorio;
  if (grimorio.id === idBase) return { ok: false, errores: ['El Juego Base ya está cargado y no se puede reemplazar.'] };

  const conjunto = [...cargados.filter((g) => g.id !== grimorio.id), grimorio];
  const revision = revisarConjunto(conjunto);
  if (revision.errores.length) return { ok: false, errores: revision.errores };
  const nombre = new Map(conjunto.flatMap((g) => g.habilidades.map((h) => [h.id, h.nombre] as const)));
  const propias = new Set(grimorio.habilidades.map((h) => h.id));
  const avisos = [
    ...revision.prerrequisitosAusentes
      .filter((p) => propias.has(p.habilidad))
      .map((p) => `"${nombre.get(p.habilidad) ?? p.habilidad}" necesita "${p.falta}", que no está cargado: quedará Sellada.`),
    ...revision.referenciasAusentes
      .filter((r) => grimorio.islas.some((i) => r.donde.startsWith(`${i.id}/`)))
      .map((r) => `${r.donde} usa la Habilidad "${r.habilidad}", que no está cargada: aparecerá como «próximamente».`),
  ];
  if (cargados.some((g) => g.id === grimorio.id)) avisos.unshift(`Se reemplazará la versión cargada de "${grimorio.nombre}".`);
  return { ok: true, grimorio, avisos };
}
