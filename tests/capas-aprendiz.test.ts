import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { archivosAccesorios, capasAprendiz, SOMBREROS_CON_ALA, SOMBREROS_SIN_ALA, type CapaAprendiz } from '../src/escenas/ui/capasAprendiz';

const todas = () => true;
const tipos = (capas: CapaAprendiz[]) => capas.map((c) => c.tipo);

describe('capasAprendiz', () => {
  it('sin Accesorios es el aspecto base', () => {
    expect(capasAprendiz('chica', false, {}, todas)).toEqual([
      { tipo: 'ala', clave: 'aprendiz-ala-chica' },
      { tipo: 'piel', clave: 'aprendiz-piel-chica' },
      { tipo: 'cuerpo', clave: 'aprendiz-cuerpo-chica' },
      { tipo: 'pelo' },
      { tipo: 'sombrero', clave: 'aprendiz-sombrero-chica' },
      { tipo: 'ojos' },
    ]);
    expect(tipos(capasAprendiz('chico', true, {}, todas))).toEqual(['ala', 'pelo', 'piel', 'cuerpo', 'sombrero', 'ojos']);
  });

  it('capa sobre el cuerpo, sombrero en lugar del base y varita encima de todo salvo los ojos', () => {
    const capas = capasAprendiz('chico', false, { capa: 'capa-aurora', sombrero: 'sombrero-luciernagas', varita: 'varita-ambar' }, todas);
    expect(capas).toEqual([
      { tipo: 'ala', clave: 'aprendiz-ala-chico' },
      { tipo: 'ala-sombrero', clave: 'accesorio-sombrero-luciernagas-ala-chico' },
      { tipo: 'piel', clave: 'aprendiz-piel-chico' },
      { tipo: 'cuerpo', clave: 'aprendiz-cuerpo-chico' },
      { tipo: 'capa', clave: 'accesorio-capa-aurora-chico' },
      { tipo: 'pelo' },
      { tipo: 'sombrero', clave: 'accesorio-sombrero-luciernagas-chico' },
      { tipo: 'varita', clave: 'accesorio-varita-ambar-chico' },
      { tipo: 'ojos' },
    ]);
  });

  it('un sombrero sin ala quita el ala del sombrero base; los demás la mantienen', () => {
    for (const genero of ['chica', 'chico'] as const)
      for (const peloDetras of [false, true]) {
        expect(tipos(capasAprendiz(genero, peloDetras, { sombrero: 'gorro-pompon-viajero', capa: 'capa-eco' }, todas))).not.toContain('ala');
        for (const id of SOMBREROS_CON_ALA) expect(tipos(capasAprendiz(genero, peloDetras, { sombrero: id }, todas))[0]).toBe('ala');
      }
    // Sin su textura cargada se ve el sombrero base, con su ala.
    expect(tipos(capasAprendiz('chica', false, { sombrero: 'gorro-pompon-viajero' }, () => false))[0]).toBe('ala');
    for (const id of SOMBREROS_SIN_ALA) expect(SOMBREROS_CON_ALA.has(id)).toBe(false);
  });

  it('con el pelo detrás, la capa sigue sobre el cuerpo', () => {
    expect(tipos(capasAprendiz('chica', true, { capa: 'capa-aurora' }, todas))).toEqual(['ala', 'pelo', 'piel', 'cuerpo', 'capa', 'sombrero', 'ojos']);
  });

  it('un Accesorio sin textura deja el aspecto base en su ranura', () => {
    const capas = capasAprendiz('chica', false, { sombrero: 'sin-arte', capa: 'sin-arte' }, (c) => !c.includes('sin-arte'));
    expect(capas.find((c) => c.tipo === 'sombrero')?.clave).toBe('aprendiz-sombrero-chica');
    expect(tipos(capas)).not.toContain('capa');
  });
});

describe('archivosAccesorios', () => {
  it('solo pide lo Equipado, por Género; la Bicicleta no depende del Género', () => {
    expect(archivosAccesorios('chica', { varita: 'varita-ambar', bicicleta: 'farol-bicicleta' })).toEqual([
      ['accesorio-varita-ambar-chica', 'arte/accesorios/varita-ambar-chica.webp'],
      ['accesorio-farol-bicicleta', 'arte/accesorios/farol-bicicleta.webp'],
    ]);
    expect(archivosAccesorios('chico', {})).toEqual([]);
  });

  it('un sombrero con ala pide también su parte trasera', () => {
    expect(archivosAccesorios('chica', { sombrero: 'sombrero-cresta-dino' })).toEqual([
      ['accesorio-sombrero-cresta-dino-chica', 'arte/accesorios/sombrero-cresta-dino-chica.webp'],
      ['accesorio-sombrero-cresta-dino-ala-chica', 'arte/accesorios/sombrero-cresta-dino-ala-chica.webp'],
    ]);
  });

  it('todo el arte que se pide existe en public/', () => {
    for (const genero of ['chica', 'chico'] as const)
      for (const sombrero of SOMBREROS_CON_ALA)
        for (const [, archivo] of archivosAccesorios(genero, { sombrero, capa: 'capa-aurora', varita: 'varita-ambar', bicicleta: 'farol-bicicleta' }))
          expect(existsSync(`public/${archivo}`), archivo).toBe(true);
  });
});
