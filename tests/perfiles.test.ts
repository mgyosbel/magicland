import { describe, expect, it } from 'vitest';
import { APARIENCIA_INICIAL, crearPerfil, MAXIMO_PERFILES, nombrar, NOMBRE_PROVISIONAL, nombreVisible, resumirPerfil } from '../src/domain/perfil';

describe('Varios Perfiles (dominio)', () => {
  it('el máximo es 4', () => {
    expect(MAXIMO_PERFILES).toBe(4);
  });

  it('sin nombre se muestra Aprendiza o Aprendiz según el Género', () => {
    const p = crearPerfil(NOMBRE_PROVISIONAL, 'a');
    expect(nombreVisible({ ...p.aprendiz, apariencia: { ...p.aprendiz.apariencia, genero: 'chica' } })).toBe('Aprendiza');
    expect(nombreVisible({ ...p.aprendiz, apariencia: { ...p.aprendiz.apariencia, genero: 'chico' } })).toBe('Aprendiz');
    expect(nombreVisible({ ...p.aprendiz, nombre: 'Sofi' })).toBe('Sofi');
  });

  it('nombrar normaliza; un nombre vacío deja el Perfil sin nombre', () => {
    const p = crearPerfil('Sofi', 'a');
    expect(nombrar(p, '  Ainoa  ').aprendiz.nombre).toBe('Ainoa');
    expect(nombrar(p, '   ').aprendiz.nombre).toBe(NOMBRE_PROVISIONAL);
  });

  it('el resumen trae lo necesario para el retrato', () => {
    const p = crearPerfil('Sofi', 'a', undefined, APARIENCIA_INICIAL);
    expect(resumirPerfil(p)).toEqual({ id: 'a', nombre: 'Sofi', apariencia: APARIENCIA_INICIAL, porPersonalizar: false, accesoriosEquipados: {} });
  });
});
