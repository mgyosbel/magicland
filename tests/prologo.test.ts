import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { idLocucion } from '../src/contenido/locuciones';
import { locucionDePagina, locucionesDelPrologo, PAGINAS_PROLOGO } from '../src/contenido/prologo';

const RAIZ = join(import.meta.dirname, '..');

describe('Prólogo', () => {
  it('tiene seis páginas, cada una con su ilustración', () => {
    expect(PAGINAS_PROLOGO).toHaveLength(6);
    for (const p of PAGINAS_PROLOGO) expect(existsSync(join(RAIZ, `public/arte/${p.arte}.webp`))).toBe(true);
  });

  it('habla de «tú» sin marcas de Género ni el nombre', () => {
    const pagina = PAGINAS_PROLOGO.find((p) => p.nombre)!;
    expect(locucionDePagina(pagina, 'chica').texto).toBe(locucionDePagina(pagina, 'chico').texto);
    expect(locucionDePagina(pagina, 'chica').texto).toContain('te ha elegido a ti. No irás sin compañía');
    for (const p of PAGINAS_PROLOGO) expect(p.texto).not.toMatch(/aprendiz/i);
    for (const p of PAGINAS_PROLOGO) expect(p.texto).not.toMatch(/nombre/i);
  });

  it('graba dos clips solo en las páginas con marcador de Género', () => {
    const conMarcador = PAGINAS_PROLOGO.filter((p) => p.texto.includes('{')).length;
    expect(locucionesDelPrologo()).toHaveLength(PAGINAS_PROLOGO.length + conMarcador);
  });

  it('el manifiesto lista exactamente las Locuciones del Prólogo, con su clip', () => {
    const manifiesto = JSON.parse(readFileSync(join(RAIZ, 'public/audio/prologo/manifest.json'), 'utf8'));
    const ids = locucionesDelPrologo().map(idLocucion).sort();
    expect(Object.keys(manifiesto.locuciones).sort()).toEqual(ids);
    for (const id of ids) expect(existsSync(join(RAIZ, `public/audio/prologo/${id}.mp3`))).toBe(true);
  });
});
