import type { Grimorio } from './tipos';

export interface RevisionConjunto {
  /** Problemas que impiden cargar el conjunto. */
  errores: string[];
  /** Prerrequisitos que apuntan a Habilidades de Grimorios no cargados: la Habilidad quedará Sellada. */
  prerrequisitosAusentes: { habilidad: string; falta: string }[];
  /** Misiones o Jefes que entrenan Habilidades de Grimorios no cargados. */
  referenciasAusentes: { donde: string; habilidad: string }[];
}

/** Revisa varios Grimorios ya validados como un único Árbol de Habilidades. */
export function revisarConjunto(grimorios: readonly Grimorio[]): RevisionConjunto {
  const errores: string[] = [];
  const origen = new Map<string, string>();
  for (const g of grimorios) {
    for (const h of g.habilidades) {
      const previo = origen.get(h.id);
      if (previo) errores.push(`La Habilidad "${h.id}" está en los Grimorios "${previo}" y "${g.id}"`);
      else origen.set(h.id, g.id);
    }
  }
  const ids = new Set(grimorios.map((g) => g.id));
  if (ids.size !== grimorios.length) errores.push('Hay Grimorios con el mismo id');

  const prerrequisitosAusentes = grimorios.flatMap((g) =>
    g.habilidades.flatMap((h) =>
      h.prerrequisitos.filter((p) => !origen.has(p)).map((falta) => ({ habilidad: h.id, falta })),
    ),
  );
  const referenciasAusentes = grimorios.flatMap((g) =>
    g.islas.flatMap((isla) => [
      ...isla.misiones.map((m) => ({ donde: `${isla.id}/${m.id}`, habilidad: m.habilidad })),
      ...isla.jefe.retos.map((r) => ({ donde: `${isla.id}/jefe`, habilidad: r.habilidad })),
    ]),
  ).filter((r) => !origen.has(r.habilidad));

  return { errores, prerrequisitosAusentes, referenciasAusentes };
}
