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
  misionDominada,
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

  it('cada Misión completada incuba el Huevo; a la tercera nace una Criatura', () => {
    let perfil: Perfil = { ...crearPerfil('Ainoa', 'p1') };
    perfil = { ...perfil, tesoro: { ...perfil.tesoro, huevo: { isla: 'isla-dinosaurios', misiones: 0 } } };
    const nacidas: (string | undefined)[] = [];
    for (const semilla of [1, 2, 3]) {
      const inicio = iniciarMision(catalogo, perfil, 'dino-puente-suma', crearRng(semilla));
      if (!inicio.ok) throw new Error(inicio.motivo);
      let sesion = inicio.sesion;
      while (!misionTerminada(sesion)) ({ perfil, sesion } = registrarReto(catalogo, perfil, sesion, true));
      const fin = terminarMision(perfil, sesion, { catalogo, rng: crearRng(semilla) });
      perfil = fin.perfil;
      nacidas.push(fin.nacida);
    }
    expect(nacidas.slice(0, 2)).toEqual([undefined, undefined]);
    expect(nacidas[2]).toMatch(/^cria-/);
    expect(perfil.tesoro.huevo).toBeUndefined();
    expect(perfil.aprendiz.acompanante).toBe(nacidas[2]);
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
  const TODAS = ['mates.suma-3-cifras', 'mates.resta-3-cifras', 'mates.tablas', 'mates.multiplicacion-2x1'];
  const dominando = (ids: string[]): Perfil => ({
    ...crearPerfil('Ainoa', 'p1'),
    habilidades: Object.fromEntries(ids.map((id) => [id, { dominada: true, grado: 4 }])),
  });

  it('el Jefe está cerrado hasta Dominar todas sus Habilidades y dice cuáles faltan', () => {
    expect(disponibilidadJefe(catalogo, dominando(TODAS.slice(0, 2)), isla)).toEqual({ tipo: 'cerrado', faltan: ['Tablas Mágicas', 'Multiplicación Mágica'] });
    const cerrado = iniciarJefe(catalogo, dominando(TODAS.slice(0, 3)), 'isla-dinosaurios', crearRng(1));
    expect(!cerrado.ok && cerrado.motivo).toMatch(/Multiplicación Mágica/);
    expect(disponibilidadJefe(catalogo, dominando(TODAS), isla)).toEqual({ tipo: 'abierto' });
  });

  it('el combate tiene 7 Retos en el Grado máximo de cada Habilidad', () => {
    const inicio = iniciarJefe(catalogo, dominando(TODAS), 'isla-dinosaurios', crearRng(3));
    if (!inicio.ok) throw new Error(inicio.motivo);
    expect(inicio.sesion.plan.retos).toHaveLength(7);
    expect(inicio.sesion.plan.retos.every((r) => r.grado === 4)).toBe(true);
  });

  it('se vence con 5 de 7 a la primera; con 4 no', () => {
    for (const [fallos, vence] of [[2, true], [3, false]] as const) {
      let perfil = dominando(TODAS);
      const inicio = iniciarJefe(catalogo, perfil, 'isla-dinosaurios', crearRng(3));
      if (!inicio.ok) throw new Error(inicio.motivo);
      let sesion = inicio.sesion;
      let n = 0;
      while (!misionTerminada(sesion)) ({ perfil, sesion } = registrarReto(catalogo, perfil, sesion, n++ >= fallos));
      expect(!!terminarMision(perfil, sesion).accesorio).toBe(vence);
    }
  });

  it('el Gran Farol Apagado: 8 Retos, se vence con 6 a la primera; con 5 no', () => {
    const LENGUA = ['lengua.mayusculas', 'lengua.silabas', 'lengua.acentuacion', 'lengua.diptongos-hiatos', 'lengua.tiempos'];
    for (const [fallos, vence] of [[2, true], [3, false]] as const) {
      let perfil = dominando(LENGUA);
      const inicio = iniciarJefe(catalogo, perfil, 'isla-bosque', crearRng(5));
      if (!inicio.ok) throw new Error(inicio.motivo);
      let sesion = inicio.sesion;
      expect(sesion.plan.retos).toHaveLength(8);
      let n = 0;
      while (!misionTerminada(sesion)) ({ perfil, sesion } = registrarReto(catalogo, perfil, sesion, n++ >= fallos));
      expect(terminarMision(perfil, sesion).accesorio).toBe(vence ? 'varita-luciernaga' : undefined);
    }
  });

  it('vencer al Jefe otorga su Accesorio único una sola vez', () => {
    let perfil = dominando(TODAS);
    const inicio = iniciarJefe(catalogo, perfil, 'isla-dinosaurios', crearRng(3));
    if (!inicio.ok) throw new Error(inicio.motivo);
    let sesion = inicio.sesion;
    while (!misionTerminada(sesion)) ({ perfil, sesion } = registrarReto(catalogo, perfil, sesion, true));
    const fin = terminarMision(perfil, sesion);
    expect(fin.accesorio).toBe('capa-escamas-estelares');
    expect(fin.perfil.tesoro.accesorios).toEqual(['capa-escamas-estelares']);
    expect(disponibilidadJefe(catalogo, fin.perfil, isla)).toEqual({ tipo: 'vencido' });
  });

  it('un Jefe ya vencido sigue vencido aunque cambie el contenido', () => {
    const p = { ...crearPerfil('Ainoa', 'p1'), tesoro: { ...crearPerfil('Ainoa', 'p1').tesoro, accesorios: ['capa-escamas-estelares'] } };
    expect(disponibilidadJefe(catalogo, p, isla)).toEqual({ tipo: 'vencido' });
  });

  it('sin suficientes aciertos el Jefe espera, sin perder nada', () => {
    let perfil = dominando(TODAS);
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

describe('Misiones que comparten Habilidad (#236)', () => {
  const telescopio = catalogo.mision('observatorio-telescopio-universo')!;
  const planetario = catalogo.mision('observatorio-planetario-universo')!;

  const jugar = (perfil: Perfil, misionId: string, semilla: number): Perfil => {
    const inicio = iniciarMision(catalogo, perfil, misionId, crearRng(semilla));
    if (!inicio.ok) throw new Error(inicio.motivo);
    let sesion = inicio.sesion;
    while (!misionTerminada(sesion)) ({ perfil, sesion } = registrarReto(catalogo, perfil, sesion, true));
    return terminarMision(perfil, sesion).perfil;
  };
  const dominarEnTelescopio = (): Perfil => {
    let perfil = crearPerfil('Ainoa', 'p1');
    for (let i = 0; i < 30 && !perfil.habilidades['ciencias.universo']?.dominada; i++) perfil = jugar(perfil, telescopio.id, i + 1);
    expect(perfil.habilidades['ciencias.universo']?.dominada).toBe(true);
    return perfil;
  };

  it('solo aparece Dominada la Misión en la que se dominó la Habilidad', () => {
    const perfil = dominarEnTelescopio();
    expect(misionDominada(perfil, telescopio)).toBe(true);
    expect(misionDominada(perfil, planetario)).toBe(false);
  });

  it('la otra Misión de la Habilidad Dominada aparece Dominada en cuanto se completa', () => {
    const perfil = jugar(dominarEnTelescopio(), planetario.id, 99);
    expect(misionDominada(perfil, planetario)).toBe(true);
    expect(misionDominada(perfil, telescopio)).toBe(true);
  });

  it('un Perfil guardado antes del arreglo (o marcado en Modo Familia) conserva todas sus Misiones Dominadas', () => {
    const perfil: Perfil = { ...crearPerfil('Ainoa', 'p1'), habilidades: { 'ciencias.universo': { dominada: true, grado: 3 } } };
    expect(misionDominada(perfil, telescopio)).toBe(true);
    expect(misionDominada(perfil, planetario)).toBe(true);
  });
});
