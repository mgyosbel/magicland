import { describe, expect, it } from 'vitest';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import { validarGrimorio, type Grimorio, type Isla, type Rincon } from '../src/contenido';
import { crearPerfil, type Perfil } from '../src/domain/perfil';
import { planificarExploracion, MIN_RETOS_EXPLORACION, MAX_RETOS_EXPLORACION } from '../src/domain/misiones';
import { crearCatalogo, iniciarExploracion, misionTerminada, registrarReto, terminarMision } from '../src/domain/sesion';
import { crearRng } from '../src/mecanicas/azar';
import { destinoPedido, destinos } from '../src/escenas/navegacion';

const r = validarGrimorio(grimorio0);
if (!r.ok) throw new Error(r.errores.join('\n'));
const g0 = r.grimorio as Grimorio;

const rincon: Rincon = {
  id: 'rincon-dino',
  nombre: 'Cueva de los Huevos',
  arte: { sellado: 'rincon-sellado.webp', abierto: 'rincon-abierto.webp' },
  posicion: { x: 0.2, y: 0.3 },
  llave: { precio: { azules: 40 }, arte: 'llave.webp' },
  estampas: [
    { id: 'e1', arte: 'e1.webp', frase: { texto: 'Uno.', idioma: 'es' } },
    { id: 'e2', arte: 'e2.webp', frase: { texto: 'Dos.', idioma: 'es' } },
  ],
};
const catalogo = crearCatalogo([
  { ...g0, islas: g0.islas.map((i): Isla => (i.id === 'isla-dinosaurios' ? { ...i, rincon } : i)) },
]);
const isla = catalogo.isla('isla-dinosaurios')!;
const SUMA = 'mates.suma-3-cifras';
const RESTA = 'mates.resta-3-cifras';
const TABLAS = 'mates.tablas';

/** Perfil con el Jefe vencido, el Rincón abierto y estas Habilidades Dominadas (más una En Aprendizaje). */
function explorador(dominadas: string[], estampas: string[] = []): Perfil {
  const base = crearPerfil('Ainoa', 'p1');
  return {
    ...base,
    habilidades: {
      ...Object.fromEntries(dominadas.map((id) => [id, { grado: 4, dominada: true, historial: [] }])),
      [TABLAS]: { grado: 1, dominada: false, historial: [] },
    },
    tesoro: { ...base.tesoro, accesorios: [isla.jefe.accesorio], llaves: ['rincon-dino'], estampas: { 'rincon-dino': estampas } },
  };
}

describe('planificarExploracion', () => {
  const suma = catalogo.habilidad(SUMA)!;
  const resta = catalogo.habilidad(RESTA)!;
  it('3–5 Retos de las Habilidades dadas en su Grado máximo, mezclados', () => {
    const vistas = new Set<string>();
    const longitudes = new Set<number>();
    for (let s = 1; s <= 40; s++) {
      const plan = planificarExploracion([suma, resta], crearRng(s));
      longitudes.add(plan.retos.length);
      expect(plan.retos.length).toBeGreaterThanOrEqual(MIN_RETOS_EXPLORACION);
      expect(plan.retos.length).toBeLessThanOrEqual(MAX_RETOS_EXPLORACION);
      for (const reto of plan.retos) {
        const h = reto.habilidad === SUMA ? suma : resta;
        expect(reto.grado).toBe(h.grados.length);
        vistas.add(reto.habilidad);
      }
    }
    expect(vistas).toEqual(new Set([SUMA, RESTA]));
    expect(longitudes.size).toBeGreaterThan(1);
  });
  it('es determinista con la misma semilla', () => {
    expect(planificarExploracion([suma, resta], crearRng(9))).toEqual(planificarExploracion([suma, resta], crearRng(9)));
  });
});

describe('Exploración', () => {
  it('solo con el Rincón abierto', () => {
    const p = explorador([SUMA]);
    const sinLlave = { ...p, tesoro: { ...p.tesoro, llaves: [] } };
    expect(iniciarExploracion(catalogo, sinLlave, isla.id, crearRng(1)).ok).toBe(false);
    expect(iniciarExploracion(catalogo, p, 'isla-bosque', crearRng(1)).ok).toBe(false);
  });

  it('necesita alguna Habilidad Dominada de la Isla', () => {
    expect(iniciarExploracion(catalogo, explorador([]), isla.id, crearRng(1)).ok).toBe(false);
  });

  it('solo usa Habilidades Dominadas de la Isla', () => {
    for (let s = 1; s <= 20; s++) {
      const inicio = iniciarExploracion(catalogo, explorador([SUMA, RESTA, 'lengua.mayusculas']), isla.id, crearRng(s));
      if (!inicio.ok) throw new Error(inicio.motivo);
      expect(inicio.sesion.tipo).toBe('exploracion');
      expect(inicio.sesion.plan.retos.every((x) => x.habilidad === SUMA || x.habilidad === RESTA)).toBe(true);
    }
  });

  it('con errores no cambia ningún Grado y da Estrellas, XP y la siguiente Estampa', () => {
    let perfil = explorador([SUMA, RESTA], ['e1']);
    const inicio = iniciarExploracion(catalogo, perfil, isla.id, crearRng(3));
    if (!inicio.ok) throw new Error(inicio.motivo);
    let sesion = inicio.sesion;
    const habilidades = perfil.habilidades;
    let i = 0;
    while (!misionTerminada(sesion)) {
      const paso = registrarReto(catalogo, perfil, sesion, i++ % 2 === 0);
      expect(paso.evento.tipo).toBe('ninguno');
      ({ perfil, sesion } = paso);
    }
    expect(perfil.habilidades).toEqual(habilidades);
    const fin = terminarMision(perfil, sesion);
    expect(fin.perfil.habilidades).toEqual(habilidades);
    expect(fin.recompensa.azules).toBeGreaterThan(0);
    expect(fin.perfil.tesoro.azules).toBe(perfil.tesoro.azules + fin.recompensa.azules);
    expect(fin.perfil.tesoro.xp).toBe(perfil.tesoro.xp + fin.recompensa.xp);
    expect(fin.estampa?.id).toBe('e2');
    expect(fin.perfil.tesoro.estampas).toEqual({ 'rincon-dino': ['e1', 'e2'] });
  });

  it('con la colección completa no hay Estampa, pero sí Estrellas', () => {
    let perfil = explorador([SUMA], ['e1', 'e2']);
    const inicio = iniciarExploracion(catalogo, perfil, isla.id, crearRng(5));
    if (!inicio.ok) throw new Error(inicio.motivo);
    let sesion = inicio.sesion;
    while (!misionTerminada(sesion)) ({ perfil, sesion } = registrarReto(catalogo, perfil, sesion, true));
    const fin = terminarMision(perfil, sesion);
    expect(fin.estampa).toBeUndefined();
    expect(fin.coleccionCompleta).toBe(true);
    expect(fin.recompensa.azules).toBeGreaterThan(0);
  });

  it('las demás sesiones no dan Estampas', () => {
    const p = explorador([SUMA]);
    const fin = terminarMision(p, { ...iniciarOk(p), tipo: 'repaso' });
    expect(fin.estampa).toBeUndefined();
    expect(fin.coleccionCompleta).toBeUndefined();
  });
});

function iniciarOk(p: Perfil) {
  const inicio = iniciarExploracion(catalogo, p, isla.id, crearRng(1));
  if (!inicio.ok) throw new Error(inicio.motivo);
  return inicio.sesion;
}

describe('navegación a una Exploración', () => {
  it('destino y ?exploracion=<isla>', () => {
    expect(destinos.mision({ exploracion: 'isla-dinosaurios' })).toEqual({ escena: 'Mision', datos: { exploracion: 'isla-dinosaurios', volver: undefined } });
    expect(destinoPedido(new URLSearchParams('?exploracion=isla-dinosaurios'))).toEqual({
      escena: 'Mision',
      datos: { exploracion: 'isla-dinosaurios', volver: { escena: 'Isla', datos: { isla: 'isla-dinosaurios' } } },
    });
  });
});
