import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(import.meta.dirname, '..', 'src');

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    return statSync(ruta).isDirectory() ? archivos(ruta) : ruta.endsWith('.ts') ? [ruta] : [];
  });
}

const esPuro = (ruta: string): boolean => {
  const rel = relative(SRC, ruta).replaceAll('\\', '/');
  return rel.startsWith('domain/') || rel.startsWith('contenido/') || rel.startsWith('partida/') || rel.endsWith('/generador.ts');
};

describe('arquitectura', () => {
  it('domain/, contenido/, partida/ y generador.ts no importan Phaser ni escenas', () => {
    const infractores = archivos(SRC)
      .filter(esPuro)
      .filter((ruta) => /from\s+['"](phaser|.*\/escenas\/.*)['"]/.test(readFileSync(ruta, 'utf8')))
      .map((ruta) => relative(SRC, ruta));
    expect(infractores).toEqual([]);
  });
});
