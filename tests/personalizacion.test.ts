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
  completarPrimeraVez,
  NOMBRE_PROVISIONAL,
  nombreParaEditar,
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
  it('la Apariencia inicial lleva el peinado por defecto de su Género', () => {
    expect(APARIENCIA_INICIAL.peinado).toBe(peinadoPorDefecto(APARIENCIA_INICIAL.genero));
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
  it('guarda nombre y Apariencia; la primera vez sigue pendiente hasta acabar el Prólogo', () => {
    const p = personalizar(crearPerfil('Aprendiz', 'x'), ' Sofi ', elegirGenero(APARIENCIA_INICIAL, 'chico'));
    expect(p.aprendiz.nombre).toBe('Sofi');
    expect(p.aprendiz.apariencia.genero).toBe('chico');
    expect(p.aprendiz.porPersonalizar).toBe(true);
    expect(validar(p as unknown as Record<string, unknown>)).toEqual([]);
    expect(completarPrimeraVez(p).aprendiz.porPersonalizar).toBe(false);
  });
  it('retocar un Perfil ya personalizado no lo vuelve a dejar pendiente', () => {
    const hecho = completarPrimeraVez(personalizar(crearPerfil('Aprendiz', 'x'), 'Sofi', APARIENCIA_INICIAL));
    expect(personalizar(hecho, 'Sofi', { ...APARIENCIA_INICIAL, colorOjos: 'verde' }).aprendiz.porPersonalizar).toBe(false);
  });
  it('completar la primera vez no toca nada más y es idempotente', () => {
    const hecho = completarPrimeraVez(personalizar(crearPerfil('Aprendiz', 'x'), 'Sofi', APARIENCIA_INICIAL));
    expect(completarPrimeraVez(hecho)).toBe(hecho);
  });
});

describe('nombreParaEditar', () => {
  it('deja el campo vacío mientras el nombre es el provisional', () => {
    expect(nombreParaEditar(crearPerfil(NOMBRE_PROVISIONAL, 'id').aprendiz)).toBe('');
  });

  it('recupera el nombre elegido si se vuelve a la Personalización antes de acabar el Prólogo', () => {
    const p = personalizar(crearPerfil(NOMBRE_PROVISIONAL, 'id'), 'Sofi', APARIENCIA_INICIAL);
    expect(p.aprendiz.porPersonalizar).toBe(true);
    expect(nombreParaEditar(p.aprendiz)).toBe('Sofi');
  });

  it('muestra el nombre al retocar después del primer recorrido', () => {
    const p = completarPrimeraVez(personalizar(crearPerfil(NOMBRE_PROVISIONAL, 'id'), 'Sofi', APARIENCIA_INICIAL));
    expect(nombreParaEditar(p.aprendiz)).toBe('Sofi');
  });
});
