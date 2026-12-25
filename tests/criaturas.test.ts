import { describe, expect, it } from 'vitest';
import {
  MISIONES_PARA_ECLOSIONAR,
  acompananteVigente,
  avanzarIncubacion,
  comprarHuevo,
  elegirAcompanante,
  estadoHuevoEnTienda,
} from '../src/domain/criaturas';
import { crearPerfil, deserializar, serializar, type Perfil } from '../src/domain/perfil';
import { TESORO_INICIAL } from '../src/domain/recompensas';
import { crearRng } from '../src/mecanicas/azar';
import { cargarGrimorioBase } from '../src/partida';
import { validarGrimorio, type Isla } from '../src/contenido';

const isla = {
  id: 'isla-a',
  criaturas: [
    { id: 'c1', nombre: 'Uno' },
    { id: 'c2', nombre: 'Dos' },
  ],
  huevo: { nombre: 'Huevo A', precio: { azules: 30 } },
} as Isla;

const conTesoro = (t: Partial<Perfil['tesoro']>): Perfil => {
  const p = crearPerfil('Ana', 'p1');
  return { ...p, tesoro: { ...TESORO_INICIAL, ...t } };
};

describe('estadoHuevoEnTienda', () => {
  it('comprable con Estrellas suficientes', () => {
    expect(estadoHuevoEnTienda({ ...TESORO_INICIAL, azules: 30 }, isla)).toEqual({ tipo: 'comprable', precio: 30, moneda: 'azules' });
  });
  it('indica cuántas faltan', () => {
    expect(estadoHuevoEnTienda({ ...TESORO_INICIAL, azules: 10 }, isla)).toEqual({ tipo: 'faltan', precio: 30, moneda: 'azules', faltan: 20 });
  });
  it('no disponible mientras otro Huevo se incuba', () => {
    expect(estadoHuevoEnTienda({ ...TESORO_INICIAL, azules: 99, huevo: { isla: 'otra', misiones: 1 } }, isla)).toEqual({
      tipo: 'incubando',
    });
  });
  it('colección completa', () => {
    expect(estadoHuevoEnTienda({ ...TESORO_INICIAL, azules: 99, criaturas: ['c1', 'c2'] }, isla)).toEqual({ tipo: 'completa' });
  });
  it('sin Huevo en la Isla', () => {
    expect(estadoHuevoEnTienda(TESORO_INICIAL, { ...isla, huevo: undefined })).toEqual({ tipo: 'sin-huevo' });
  });
});

describe('comprarHuevo', () => {
  it('resta el precio y empieza a incubar', () => {
    const r = comprarHuevo({ ...TESORO_INICIAL, azules: 35 }, isla);
    expect(r).toMatchObject({ ok: true, tesoro: { azules: 5, huevo: { isla: 'isla-a', misiones: 0 } } });
  });
  it('Huevo en Rojas: cuenta y resta solo las Rojas', () => {
    const roja = { ...isla, huevo: { nombre: 'Huevo R', precio: { rojas: 12 } } } as Isla;
    expect(estadoHuevoEnTienda({ ...TESORO_INICIAL, azules: 99, rojas: 2 }, roja)).toEqual({
      tipo: 'faltan',
      precio: 12,
      moneda: 'rojas',
      faltan: 10,
    });
    expect(comprarHuevo({ ...TESORO_INICIAL, azules: 99, rojas: 2 }, roja).ok).toBe(false);
    const r = comprarHuevo({ ...TESORO_INICIAL, azules: 7, rojas: 15 }, roja);
    expect(r).toMatchObject({ ok: true, tesoro: { azules: 7, rojas: 3 } });
  });
  it('rechaza sin saldo, con otro Huevo o con la colección completa, sin tocar el tesoro', () => {
    expect(comprarHuevo({ ...TESORO_INICIAL, azules: 5 }, isla).ok).toBe(false);
    expect(comprarHuevo({ ...TESORO_INICIAL, azules: 99, huevo: { isla: 'isla-a', misiones: 2 } }, isla).ok).toBe(false);
    expect(comprarHuevo({ ...TESORO_INICIAL, azules: 99, criaturas: ['c1', 'c2'] }, isla).ok).toBe(false);
  });
});

describe('avanzarIncubacion', () => {
  it('sin Huevo no cambia nada', () => {
    const p = conTesoro({});
    expect(avanzarIncubacion(p, [isla], crearRng(1))).toEqual({ perfil: p });
  });
  it(`eclosiona a la Misión ${MISIONES_PARA_ECLOSIONAR} con una Criatura nueva que pasa a acompañar`, () => {
    let p = conTesoro({ criaturas: ['c1'], huevo: { isla: 'isla-a', misiones: 0 } });
    for (let i = 1; i < MISIONES_PARA_ECLOSIONAR; i++) {
      const r = avanzarIncubacion(p, [isla], crearRng(i));
      expect(r.nacida).toBeUndefined();
      expect(r.perfil.tesoro.huevo?.misiones).toBe(i);
      p = r.perfil;
    }
    const r = avanzarIncubacion(p, [isla], crearRng(7));
    expect(r.nacida).toBe('c2');
    expect(r.perfil.tesoro.huevo).toBeUndefined();
    expect(r.perfil.tesoro.criaturas).toEqual(['c1', 'c2']);
    expect(r.perfil.aprendiz.acompanante).toBe('c2');
  });
  it('es determinista con la semilla y nunca repite', () => {
    const p = conTesoro({ huevo: { isla: 'isla-a', misiones: 2 } });
    const a = avanzarIncubacion(p, [isla], crearRng(42)).nacida;
    expect(avanzarIncubacion(p, [isla], crearRng(42)).nacida).toBe(a);
    for (let s = 0; s < 20; s++) {
      const q = conTesoro({ criaturas: ['c2'], huevo: { isla: 'isla-a', misiones: 2 } });
      expect(avanzarIncubacion(q, [isla], crearRng(s)).nacida).toBe('c1');
    }
  });
  it('si la Isla del Huevo no está, espera sin perder el Huevo', () => {
    const p = conTesoro({ huevo: { isla: 'isla-a', misiones: 2 } });
    const r = avanzarIncubacion(p, [], crearRng(1));
    expect(r.nacida).toBeUndefined();
    expect(r.perfil.tesoro.huevo).toEqual({ isla: 'isla-a', misiones: MISIONES_PARA_ECLOSIONAR });
  });
  it('no resta nada del tesoro', () => {
    const p = conTesoro({ xp: 9, azules: 4, rojas: 3, accesorios: ['x'], huevo: { isla: 'isla-a', misiones: 2 } });
    const r = avanzarIncubacion(p, [isla], crearRng(1)).perfil.tesoro;
    expect(r).toMatchObject({ xp: 9, azules: 4, rojas: 3, accesorios: ['x'] });
  });
});

describe('acompañante', () => {
  it('solo se elige una Criatura propia; null la quita', () => {
    const p = conTesoro({ criaturas: ['c1'] });
    expect(elegirAcompanante(p, 'c2')).toBe(p);
    const con = elegirAcompanante(p, 'c1');
    expect(con.aprendiz.acompanante).toBe('c1');
    expect(elegirAcompanante(con, null).aprendiz.acompanante).toBeUndefined();
    expect(con.tesoro.criaturas).toEqual(['c1']);
  });
  it('ignora acompañantes huérfanos', () => {
    const p = conTesoro({ criaturas: ['c1'] });
    const fantasma = { ...p, aprendiz: { ...p.aprendiz, acompanante: 'zz' } };
    expect(acompananteVigente(fantasma, [isla])).toBeUndefined();
    const ajena = { ...p, aprendiz: { ...p.aprendiz, acompanante: 'c2' } };
    expect(acompananteVigente(ajena, [isla])).toBeUndefined();
    expect(acompananteVigente(elegirAcompanante(p, 'c1'), [isla])?.id).toBe('c1');
  });
});

describe('Perfil con Criaturas', () => {
  it('se guarda y se carga', () => {
    const p = elegirAcompanante(conTesoro({ criaturas: ['c1'], huevo: { isla: 'isla-a', misiones: 1 } }), 'c1');
    const r = deserializar(serializar(p));
    expect(r).toEqual({ ok: true, perfil: p });
  });
  it('un Perfil antiguo sin Criaturas sigue siendo válido', () => {
    expect(deserializar(serializar(crearPerfil('Ana', 'p1'))).ok).toBe(true);
  });
  it('rechaza datos de Criaturas mal formados', () => {
    const p = conTesoro({});
    const malo = JSON.stringify({ ...p, tesoro: { ...p.tesoro, huevo: { isla: 3, misiones: -1 } } });
    expect(deserializar(malo).ok).toBe(false);
  });
});

describe('Criaturas en el Grimorio', () => {
  it('la Isla de los Dinosaurios trae sus cuatro crías y un Huevo de 30 azules', () => {
    const dinos = cargarGrimorioBase().islas.find((i) => i.id === 'isla-dinosaurios')!;
    expect(dinos.criaturas?.map((c) => c.nombre)).toEqual(['Tricerito', 'Braquito', 'Pterito', 'Rexito']);
    expect(dinos.criaturas?.map((c) => c.id)).toEqual(['cria-triceratops', 'cria-braquio', 'cria-pterodactilo', 'cria-rex']);
    expect(dinos.huevo?.precio).toEqual({ azules: 30 });
  });
  it('rechaza un Huevo sin Criaturas y Criaturas repetidas', () => {
    const g = JSON.parse(JSON.stringify(cargarGrimorioBase()));
    g.islas[0].criaturas = [];
    expect(validarGrimorio(g).ok).toBe(false);
    g.islas[0].criaturas = [
      { id: 'a', nombre: 'A' },
      { id: 'a', nombre: 'B' },
    ];
    expect(validarGrimorio(g).ok).toBe(false);
  });
});
