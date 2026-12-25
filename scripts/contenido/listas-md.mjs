// Escribe docs/contenido/bosque-listas.md a partir de las Habilidades de Lengua de grimorio-0.json, para que la familia revise las listas.
// Uso: node scripts/contenido/listas-md.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const grimorio = JSON.parse(readFileSync('src/contenido/grimorios/grimorio-0.json', 'utf8'));
const listas = Object.fromEntries(grimorio.habilidades.filter((h) => h.materia === 'lengua').map((h) => [h.id, h.grados]));
const NOMBRES = {
  'lengua.mayusculas': 'Mayúsculas en sustantivos comunes',
  'lengua.silabas': 'Sílabas',
  'lengua.acentuacion': 'Agudas, graves y esdrújulas',
  'lengua.diptongos-hiatos': 'Diptongos e hiatos',
  'lengua.tiempos': 'Antes / Ahora / Después',
};

const tonica = (r) => r.silabas.split('-').map((s, i) => (i === r.tonica ? `**${s}**` : s)).join('-');
const out = [
  '# Listas de palabras del Bosque de las Luciérnagas',
  '',
  'Listas aprobadas por la familia (#140). Se genera desde las Habilidades de Lengua de `src/contenido/grimorios/grimorio-0.json` con `node scripts/contenido/listas-md.mjs`; no lo edites a mano.',
  '',
  'Los tests (`tests/listas-bosque.test.ts`) ya comprueban: separación en sílabas, sílaba tónica y categoría coherentes; diptongos e hiatos coherentes; ninguna oración con tiempo compuesto (haber + participio); nada repetido dentro de una Habilidad.',
  '',
  '**Qué revisar:** que el vocabulario sea adecuado para Ainoa, que no falten palabras de clase y que nada suene raro.',
  '',
];

for (const [id, grados] of Object.entries(listas)) {
  out.push(`## ${NOMBRES[id]}`, '');
  for (const g of grados) {
    out.push(`### Grado ${g.numero}: ${g.descripcion}`, '');
    if (g.mecanica === 'corregir') {
      out.push('| Cartel | Se corrige |', '|---|---|');
      for (const c of g.parametros.carteles) out.push(`| ${c.oracion} | ${c.corregir.join(', ')} |`);
    } else {
      const { columnas, pista, retos } = g.parametros;
      for (const col of columnas) {
        const deCol = retos.filter((r) => r.columna === col);
        const item = (r) =>
          pista === 'palmadas' ? r.silabas : pista === 'tonica' ? tonica(r) : pista === 'verbo' ? r.texto.replace(r.verbo, `**${r.verbo}**`) : r.texto;
        out.push(`- **${col}** (${deCol.length}): ${deCol.map(item).join(' · ')}`);
      }
    }
    out.push('');
  }
}

mkdirSync('docs/contenido', { recursive: true });
writeFileSync('docs/contenido/bosque-listas.md', out.join('\n'));
