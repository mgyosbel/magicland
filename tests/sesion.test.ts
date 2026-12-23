import { describe, expect, it } from 'vitest';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import { validarGrimorio, type Grimorio } from '../src/contenido';
import { crearPerfil, type Perfil } from '../src/domain/perfil';
import {
  disponibilidadJefe,
  iniciarJefe,
  iniciarRepaso,
  crearCatalogo,
  iniciarMision,
  misionTerminada,
  registrarReto,
  retoActual,
  terminarMision,
} from '../src/domain/sesion';
import { crearRng } from '../src/mecanicas/azar';

const r = validarGrimorio(grimorio0);
if (!r.ok) throw new Error(r.errores.join('\n'));
const catalogo = crearCatalogo([r.grimorio as Grimorio]);
const g0 = r.grimorio as Grimorio;
// Copia del Grimorio 0 donde el Rayo de Resta exige el Escudo de Suma, para probar las Habilidades Selladas.
const catalogoEncadenado = crearCatalogo([
  { ...g0, habilidades: g0.habilidades.map((h) => (h.id === 'mates.resta-3-cifras' ? { ...h, prerrequisitos: ['mates.suma-3-cifras'] } : h)) },
]);

describe('sesión de Misión', () => {
  it('no inicia Misiones de Habilidades Selladas', () => {
    const inicio = iniciarMision(catalogoEncadenado, crearPerfil('Ainoa', 'p1'), 'dino-lianas-resta', crearRng(1));
    expect(inicio).toEqual({ ok: false, motivo: 'La Habilidad "Rayo de Resta" está Sellada' });
  });

  it('juega una Misión completa: progreso tras cada Reto y recompensa al final', () => {
    let perfil = crearPerfil('Ainoa', 'p1');
    const inicio = iniciarMision(catalogo, perfil, 'dino-puente-suma', crearRng(7));
    if (!inicio.ok) throw new Error(inicio.motivo);
    let sesion = inicio.sesion;
    expect(sesion.plan.retos.length).toBeGreaterThanOrEqual(3);

    let pasos = 0;
    while (!misionTerminada(sesion)) {
      expect(retoActual(sesion)).toBeDefined();
      ({ perfil, sesion } = registrarReto(catalogo, perfil, sesion, pasos !== 0));
      pasos++;
      expect(perfil.habilidades['mates.suma-3-cifras']?.historial).toHaveLength(pasos);
    }
    expect(sesion.aciertos).toBe(pasos - 1);

    const fin = terminarMision(perfil, sesion);
    expect(fin.recompensa.azules).toBeGreaterThan(0);
    expect(fin.perfil.tesoro.xp).toBe(fin.recompensa.xp);
  });

  it('sube de Grado tras dos Misiones con aciertos', () => {
    let perfil = crearPerfil('Ainoa', 'p1');
    const eventos = [];
    for (const semilla of [1, 2, 3]) {
      const inicio = iniciarMision(catalogo, perfil, 'dino-puente-suma', crearRng(semilla));
      if (!inicio.ok) throw new Error(inicio.motivo);
      let sesion = inicio.sesion;
      while (!misionTerminada(sesion)) ({ perfil, sesion } = registrarReto(catalogo, perfil, sesion, true));
      eventos.push(...sesion.eventos);
    }
    expect(eventos[0]).toEqual({ tipo: 'subida', de: 1, a: 2 });
  });
});

describe('Jefe y Desafío de Repaso', () => {
  const isla = catalogo.isla('isla-dinosaurios')!;
  const conSuma = (grado: number, dominada = false): Perfil => {
    const p = crearPerfil('Ainoa', 'p1');
    return { ...p, habilidades: { 'mates.suma-3-cifras': { dominada, grado } } };
  };

  it('el Jefe está cerrado hasta alcanzar su Grado', () => {
    expect(disponibilidadJefe(catalogo, conSuma(2), isla)).toEqual({ tipo: 'cerrado', habilidad: 'Escudo de Suma', gradoNecesario: 4, gradoActual: 2 });
    expect(iniciarJefe(catalogo, conSuma(2), 'isla-dinosaurios', crearRng(1)).ok).toBe(false);
    expect(disponibilidadJefe(catalogo, conSuma(4), isla)).toEqual({ tipo: 'abierto' });
  });

  it('vencer al Jefe otorga su Accesorio único una sola vez', () => {
    let perfil = conSuma(4);
    const inicio = iniciarJefe(catalogo, perfil, 'isla-dinosaurios', crearRng(3));
    if (!inicio.ok) throw new Error(inicio.motivo);
    let sesion = inicio.sesion;
    expect(sesion.plan.retos.every((r) => r.grado === 4)).toBe(true);
    let n = 0;
    while (!misionTerminada(sesion)) ({ perfil, sesion } = registrarReto(catalogo, perfil, sesion, n++ !== 0));
    const fin = terminarMision(perfil, sesion);
    expect(fin.accesorio).toBe('capa-escamas-estelares');
    expect(fin.perfil.tesoro.accesorios).toEqual(['capa-escamas-estelares']);
    expect(disponibilidadJefe(catalogo, fin.perfil, isla)).toEqual({ tipo: 'vencido' });
  });

  it('sin suficientes aciertos el Jefe espera, sin perder nada', () => {
    let perfil = conSuma(4);
    const inicio = iniciarJefe(catalogo, perfil, 'isla-dinosaurios', crearRng(3));
    if (!inicio.ok) throw new Error(inicio.motivo);
    let sesion = inicio.sesion;
    while (!misionTerminada(sesion)) ({ perfil, sesion } = registrarReto(catalogo, perfil, sesion, false));
    const fin = terminarMision(perfil, sesion);
    expect(fin.accesorio).toBeUndefined();
    expect(fin.perfil.tesoro.xp).toBeGreaterThan(0);
  });

  it('el Desafío de Repaso usa solo Habilidades Dominadas de la Isla', () => {
    expect(iniciarRepaso(catalogo, conSuma(2), 'isla-dinosaurios', crearRng(1)).ok).toBe(false);
    const inicio = iniciarRepaso(catalogo, conSuma(4, true), 'isla-dinosaurios', crearRng(1));
    if (!inicio.ok) throw new Error(inicio.motivo);
    expect(inicio.sesion.plan.retos).toHaveLength(5);
    expect(inicio.sesion.plan.retos.every((r) => r.habilidad === 'mates.suma-3-cifras' && r.grado === 4 && r.tipo === 'repaso')).toBe(true);
  });
});
