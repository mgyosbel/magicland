import { describe, expect, it } from 'vitest';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import { validarGrimorio, type Grimorio } from '../src/contenido';
import { crearPerfil } from '../src/domain/perfil';
import {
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

describe('sesión de Misión', () => {
  it('no inicia Misiones de Habilidades Selladas', () => {
    const inicio = iniciarMision(catalogo, crearPerfil('Ainoa', 'p1'), 'dino-lianas-resta', crearRng(1));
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
