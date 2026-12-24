import type { Perfil } from '.';
import type { Accesorio, Ranura } from '../../contenido/tipos';
import { comprarAccesorio, type ResultadoCompra } from '../recompensas';

export type ResultadoEquipar =
  | { ok: true; perfil: Perfil }
  | { ok: false; motivo: 'no-lo-tiene'; mensaje: string };

/** Equipa un Accesorio del tesoro; sustituye lo que hubiera en su ranura. */
export function equipar(perfil: Perfil, accesorio: Accesorio): ResultadoEquipar {
  if (!perfil.tesoro.accesorios.includes(accesorio.id)) {
    return { ok: false, motivo: 'no-lo-tiene', mensaje: 'Aún no tienes este Accesorio.' };
  }
  const accesoriosEquipados = { ...perfil.aprendiz.accesoriosEquipados, [accesorio.ranura]: accesorio.id };
  return { ok: true, perfil: { ...perfil, aprendiz: { ...perfil.aprendiz, accesoriosEquipados } } };
}

/** Deja la ranura vacía: el Aprendiz vuelve a su aspecto base en esa ranura. */
export function quitar(perfil: Perfil, ranura: Ranura): Perfil {
  if (!(ranura in perfil.aprendiz.accesoriosEquipados)) return perfil;
  const { [ranura]: _quitado, ...accesoriosEquipados } = perfil.aprendiz.accesoriosEquipados;
  return { ...perfil, aprendiz: { ...perfil.aprendiz, accesoriosEquipados } };
}

export type ResultadoComprarYEquipar = { ok: true; perfil: Perfil } | Extract<ResultadoCompra, { ok: false }>;

/** Compra en la Tienda del Club y Equipa lo comprado en una sola operación. */
export function comprarYEquipar(perfil: Perfil, accesorio: Accesorio): ResultadoComprarYEquipar {
  const compra = comprarAccesorio(perfil.tesoro, accesorio);
  if (!compra.ok) return compra;
  const equipado = equipar({ ...perfil, tesoro: compra.tesoro }, accesorio);
  if (!equipado.ok) throw new Error('Un Accesorio recién comprado siempre se puede Equipar');
  return equipado;
}

/**
 * Los Equipados que siguen siendo válidos: existen en el catálogo, son del tesoro y están en su ranura.
 * Los demás se ignoran sin borrarlos (un Grimorio desactivado puede volver).
 */
export function equipadosVigentes(perfil: Perfil, catalogo: readonly Accesorio[]): Partial<Record<Ranura, string>> {
  const porId = new Map(catalogo.map((a) => [a.id, a]));
  const vigentes: Partial<Record<Ranura, string>> = {};
  for (const [ranura, id] of Object.entries(perfil.aprendiz.accesoriosEquipados)) {
    const accesorio = porId.get(id);
    if (accesorio && accesorio.ranura === ranura && perfil.tesoro.accesorios.includes(id)) vigentes[accesorio.ranura] = id;
  }
  return vigentes;
}
