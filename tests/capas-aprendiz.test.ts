import { describe, expect, it } from 'vitest';
import { archivosAccesorios, capasAprendiz, type CapaAprendiz } from '../src/escenas/ui/capasAprendiz';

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
      { tipo: 'piel', clave: 'aprendiz-piel-chico' },
      { tipo: 'cuerpo', clave: 'aprendiz-cuerpo-chico' },
      { tipo: 'capa', clave: 'accesorio-capa-aurora-chico' },
      { tipo: 'pelo' },
      { tipo: 'sombrero', clave: 'accesorio-sombrero-luciernagas-chico' },
      { tipo: 'varita', clave: 'accesorio-varita-ambar-chico' },
      { tipo: 'ojos' },
    ]);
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
      ['accesorio-varita-ambar-chica', 'arte/provisional/accesorios/varita-ambar-chica.webp'],
      ['accesorio-farol-bicicleta', 'arte/provisional/accesorios/farol-bicicleta.webp'],
    ]);
    expect(archivosAccesorios('chico', {})).toEqual([]);
  });
});
