import { describe, expect, it } from 'vitest';
import { archivoHuevo, archivosCriaturas, claveCriatura, claveHuevo } from '../src/escenas/ui/archivosCriaturas';
import { cargarGrimorioBase } from '../src/partida';
import { existsSync } from 'node:fs';

describe('arte de las Criaturas', () => {
  it('nombra el Huevo por su Isla', () => {
    expect(archivoHuevo('isla-dinosaurios')).toBe('huevo-dinosaurio');
  });
  it('cada Criatura y Huevo del Juego Base tiene su archivo', () => {
    const archivos = archivosCriaturas(cargarGrimorioBase().islas);
    expect(archivos.map(([c]) => c)).toEqual([
      claveCriatura('cria-triceratops'),
      claveCriatura('cria-braquio'),
      claveCriatura('cria-pterodactilo'),
      claveCriatura('cria-rex'),
      claveHuevo('isla-dinosaurios'),
      claveHuevo('isla-dinosaurios', true),
      claveCriatura('cria-luciernaga'),
      claveCriatura('cria-buho'),
      claveCriatura('cria-zorro'),
      claveCriatura('cria-mapache'),
      claveHuevo('isla-bosque'),
      claveHuevo('isla-bosque', true),
      claveCriatura('cria-pinguino'),
      claveCriatura('cria-oso-polar'),
      claveCriatura('cria-escorpion'),
      claveCriatura('cria-marciano'),
      claveHuevo('isla-observatorio'),
      claveHuevo('isla-observatorio', true),
      claveCriatura('cria-erizito'),
      claveCriatura('cria-ardillita-roja'),
      claveCriatura('cria-foquita'),
      claveCriatura('cria-renito'),
      claveHuevo('isla-torre'),
      claveHuevo('isla-torre', true),
    ]);
    for (const [, ruta] of archivos) expect(existsSync(`public/${ruta}`), ruta).toBe(true);
  });
});
