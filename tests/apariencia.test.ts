import { describe, expect, it } from 'vitest';
import { APARIENCIA_INICIAL, OPCIONES_APARIENCIA, esAparienciaValida, resolverGenero, nombreAprendiz } from '../src/domain/perfil/apariencia';
import { crearPerfil, deserializar, VERSION_PERFIL } from '../src/domain/perfil';

describe('OPCIONES_APARIENCIA', () => {
  it('define los ids estables del contrato', () => {
    expect(OPCIONES_APARIENCIA.genero).toEqual(['chica', 'chico']);
    expect(OPCIONES_APARIENCIA.piel).toEqual(['piel-1', 'piel-2', 'piel-3', 'piel-4', 'piel-5']);
    expect(OPCIONES_APARIENCIA.peinado).toEqual(['suelto', 'coleta', 'trenzas', 'rizos']);
    expect(OPCIONES_APARIENCIA.colorPelo).toEqual(['negro', 'castano-oscuro', 'castano', 'rubio', 'pelirrojo', 'lila']);
    expect(OPCIONES_APARIENCIA.colorOjos).toEqual(['marron', 'avellana', 'verde', 'azul']);
    expect(esAparienciaValida(APARIENCIA_INICIAL)).toBe(true);
    expect(esAparienciaValida({ ...APARIENCIA_INICIAL, piel: 'piel-9' })).toBe(false);
  });
});

describe('resolverGenero', () => {
  it('elige la forma según el Género y deja el resto tal cual', () => {
    const t = '¡Bien hecho, {aprendiza|aprendiz}! Estás {lista|listo}.';
    expect(resolverGenero(t, 'chica')).toBe('¡Bien hecho, aprendiza! Estás lista.');
    expect(resolverGenero(t, 'chico')).toBe('¡Bien hecho, aprendiz! Estás listo.');
    expect(resolverGenero('Sin marcador {x}', 'chico')).toBe('Sin marcador {x}');
    expect(resolverGenero('{|o}', 'chica')).toBe('');
  });
  it('nombra al Aprendiz según el Género', () => {
    expect(nombreAprendiz('chica')).toBe('Aprendiza');
    expect(nombreAprendiz('chico')).toBe('Aprendiz');
  });
});

describe('Perfil con Apariencia', () => {
  it('un Perfil nuevo con Apariencia no está por personalizar', () => {
    const p = crearPerfil('Leo', 'id', undefined, { ...APARIENCIA_INICIAL, genero: 'chico' });
    expect(p.aprendiz.apariencia.genero).toBe('chico');
    expect(p.aprendiz.porPersonalizar).toBe(false);
    expect(crearPerfil('Luna', 'id2').aprendiz.porPersonalizar).toBe(true);
  });
  it('migra un Perfil v1 sin perder progreso y lo marca por personalizar', () => {
    const v1 = {
      id: 'x', version: 1, creado: '2026-01-01',
      aprendiza: { nombre: 'Luna', apariencia: { colorSombrero: 'rojo', colorCapa: 'verde' }, accesoriosEquipados: { cabeza: 'gorro' } },
      habilidades: { 'mates.suma': { dominada: true } },
      tesoro: { xp: 120, azules: 3, rojas: 1, accesorios: ['gorro'] },
      grimoriosActivos: ['base'],
    };
    const r = deserializar(JSON.stringify(v1));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.perfil.version).toBe(VERSION_PERFIL);
    expect(r.perfil.aprendiz).toMatchObject({ nombre: 'Luna', porPersonalizar: true, accesoriosEquipados: { cabeza: 'gorro' } });
    expect(r.perfil.aprendiz.apariencia).toMatchObject({ colorSombrero: 'rojo', colorCapa: 'verde' });
    expect(esAparienciaValida(r.perfil.aprendiz.apariencia)).toBe(true);
    expect(r.perfil.tesoro.xp).toBe(120);
    expect(r.perfil.habilidades['mates.suma']?.dominada).toBe(true);
    expect('aprendiza' in r.perfil).toBe(false);
  });
  it('rechaza Apariencia con ids desconocidos', () => {
    const p = crearPerfil('Luna', 'id');
    const malo = { ...p, aprendiz: { ...p.aprendiz, apariencia: { ...p.aprendiz.apariencia, peinado: 'cresta' } } };
    expect(deserializar(JSON.stringify(malo)).ok).toBe(false);
  });
});
