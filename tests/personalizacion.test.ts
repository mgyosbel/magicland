import { describe, expect, it } from 'vitest';
import {
  APARIENCIA_INICIAL,
  crearPerfil,
  elegirGenero,
  esNombreValido,
  LIMITE_NOMBRE,
  normalizarNombre,
  peinadoPorDefecto,
  personalizar,
  validar,
} from '../src/domain/perfil';

describe('Género', () => {
  it('elegir Género pone su peinado por defecto y conserva lo demás', () => {
    const a = elegirGenero({ ...APARIENCIA_INICIAL, piel: 'piel-4' }, 'chico');
    expect(a.genero).toBe('chico');
    expect(a.peinado).toBe(peinadoPorDefecto('chico'));
    expect(peinadoPorDefecto('chico')).toBe('corto');
    expect(a.piel).toBe('piel-4');
    expect(peinadoPorDefecto('chica')).not.toBe(peinadoPorDefecto('chico'));
  });
});

describe('nombre', () => {
  it('quita espacios sobrantes y recorta al límite', () => {
    expect(normalizarNombre('  Lucía   María ')).toBe('Lucía María');
    expect(normalizarNombre('a'.repeat(30))).toHaveLength(LIMITE_NOMBRE);
  });
  it('no puede quedar vacío', () => {
    expect(esNombreValido('   ')).toBe(false);
    expect(esNombreValido('')).toBe(false);
    expect(esNombreValido('Sofi')).toBe(true);
  });
});

describe('personalizar', () => {
  it('guarda nombre y Apariencia y deja de estar por personalizar', () => {
    const p = personalizar(crearPerfil('Aprendiz', 'x'), ' Sofi ', elegirGenero(APARIENCIA_INICIAL, 'chico'));
    expect(p.aprendiz.nombre).toBe('Sofi');
    expect(p.aprendiz.apariencia.genero).toBe('chico');
    expect(p.aprendiz.porPersonalizar).toBe(false);
    expect(validar(p as unknown as Record<string, unknown>)).toEqual([]);
  });
});
