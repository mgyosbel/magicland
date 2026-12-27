import { describe, expect, it } from 'vitest';
import { crearRng } from '../src/mecanicas/azar';
import { clasificar, construir, segmentosIniciales, segmentosPista, type ParametrosClasificar } from '../src/mecanicas/clasificar/generador';
import { GRADOS_MUESTRA } from '../src/mecanicas/clasificar/muestra';
import { MECANICAS_DISPONIBLES } from '../src/mecanicas/registro';
import { locucionesDeGrado } from '../src/contenido/locuciones';

function leer(p: Record<string, unknown>): ParametrosClasificar {
  const r = clasificar.leerParametros(p);
  if (!r.ok) throw new Error(r.errores.join('; '));
  return r.parametros;
}

const silabas = GRADOS_MUESTRA[0]!.parametros;

describe('clasificar', () => {
  it('está registrada', () => expect(MECANICAS_DISPONIBLES).toContain('clasificar'));

  it('acepta los Grados de muestra, uno por cada pista', () => {
    for (const g of GRADOS_MUESTRA) expect(clasificar.leerParametros(g.parametros).ok).toBe(true);
    expect(GRADOS_MUESTRA.map((g) => g.parametros.pista)).toEqual(['palmadas', 'tonica', 'vocales', 'verbo']);
  });

  it('con pista ninguna solo anima y no cambia el texto', () => {
    const p = leer({ columnas: ['Sólido', 'Gas'], pista: 'ninguna', retos: [{ texto: 'la piedra', columna: 'Sólido' }] });
    const reto = clasificar.generar(p, crearRng(1));
    expect(clasificar.evaluar(reto, { columna: 1 })).toEqual({ correcta: false, pista: '¡Casi! Prueba otra vez.' });
    expect(segmentosPista(reto)).toEqual([{ texto: 'la piedra', marca: 'normal' }]);
  });

  it.each([
    ['menos de 2 columnas', { columnas: ['A'], pista: 'vocales', retos: [{ texto: 'a', columna: 'A' }] }, /columnas/],
    ['más de 4 columnas', { columnas: ['A', 'B', 'C', 'D', 'E'], pista: 'vocales', retos: [{ texto: 'a', columna: 'A' }] }, /columnas/],
    ['columnas repetidas', { columnas: ['A', 'A'], pista: 'vocales', retos: [{ texto: 'a', columna: 'A' }] }, /repetir/],
    ['pista desconocida', { columnas: ['A', 'B'], pista: 'otra', retos: [{ texto: 'a', columna: 'A' }] }, /pista/],
    ['sin retos', { columnas: ['A', 'B'], pista: 'vocales', retos: [] }, /retos/],
    ['columna inexistente', { columnas: ['A', 'B'], pista: 'vocales', retos: [{ texto: 'a', columna: 'C' }] }, /columna/],
    ['sílabas que no cuadran', { columnas: ['A', 'B'], pista: 'palmadas', retos: [{ texto: 'luna', columna: 'A', silabas: 'lu-no' }] }, /silabas/],
    ['palmadas sin sílabas', { columnas: ['A', 'B'], pista: 'palmadas', retos: [{ texto: 'luna', columna: 'A' }] }, /silabas/],
    ['tónica fuera de rango', { columnas: ['A', 'B'], pista: 'tonica', retos: [{ texto: 'luna', columna: 'A', silabas: 'lu-na', tonica: 2 }] }, /tonica/],
    ['resaltarTonica sin pista tonica', { columnas: ['A', 'B'], pista: 'palmadas', resaltarTonica: true, retos: [{ texto: 'luna', columna: 'A', silabas: 'lu-na' }] }, /resaltarTonica/],
    ['resaltarTonica no booleano', { columnas: ['A', 'B'], pista: 'tonica', resaltarTonica: 'sí', retos: [{ texto: 'luna', columna: 'A', silabas: 'lu-na', tonica: 0 }] }, /resaltarTonica/],
    ['verbo que no aparece', { columnas: ['A', 'B'], pista: 'verbo', retos: [{ texto: 'Ayer jugué.', columna: 'A', verbo: 'juego' }] }, /verbo/],
  ])('rechaza %s', (_, p, error) => {
    const r = clasificar.leerParametros(p);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.join(' ')).toMatch(error);
  });

  it('no repite Retos dentro de la Misión hasta agotar la lista', () => {
    const rng = crearRng(3);
    const textos = Array.from({ length: 4 }, () => clasificar.generar(leer(silabas), rng).texto);
    expect(new Set(textos).size).toBe(4);
    expect(['luna', 'mariposa', 'zapato', 'casa']).toContain(clasificar.generar(leer(silabas), rng).texto);
  });

  it('es determinista con la misma semilla', () => {
    const p = leer(silabas);
    expect(clasificar.generar(p, crearRng(9))).toEqual(clasificar.generar(p, crearRng(9)));
  });

  it('genera el Reto con sus columnas y la correcta', () => {
    const reto = construir(leer(silabas), { texto: 'mariposa', columna: '4 sílabas', silabas: 'ma-ri-po-sa' });
    expect(reto).toMatchObject({ texto: 'mariposa', columnas: ['2 sílabas', '3 sílabas', '4 sílabas'], correcta: 2, silabas: ['ma', 'ri', 'po', 'sa'] });
  });

  it('evalúa la columna tocada y da la pista del Cuervo Guía', () => {
    const reto = construir(leer(silabas), { texto: 'luna', columna: '2 sílabas', silabas: 'lu-na' });
    expect(clasificar.evaluar(reto, { columna: 0 })).toEqual({ correcta: true });
    expect(clasificar.evaluar(reto, { columna: 1 }).pista).toMatch(/palmada/);
    expect(clasificar.evaluar(reto, { columna: null }).correcta).toBe(false);
  });
});

describe('segmentosPista', () => {
  const p = (pista: string) => ({ columnas: ['A', 'B'], pista }) as ParametrosClasificar;

  it('palmadas separa las sílabas', () => {
    expect(segmentosPista(construir(p('palmadas'), { texto: 'luna', columna: 'A', silabas: 'lu-na' }))).toEqual([
      { texto: 'lu', marca: 'silaba' },
      { texto: 'na', marca: 'silaba' },
    ]);
  });

  it('tonica resalta la sílaba tónica', () => {
    const s = segmentosPista(construir(p('tonica'), { texto: 'camión', columna: 'A', silabas: 'ca-mión', tonica: 1 }));
    expect(s.map((x) => x.marca)).toEqual(['silaba', 'tonica']);
  });

  it('vocales colorea abiertas y cerradas', () => {
    const s = segmentosPista(construir(p('vocales'), { texto: 'Huevo', columna: 'A' }));
    expect(s.map((x) => x.marca)).toEqual(['normal', 'cerrada', 'abierta', 'normal', 'abierta']);
  });

  it('verbo resalta el verbo', () => {
    expect(segmentosPista(construir(p('verbo'), { texto: 'Ayer jugué mucho.', columna: 'A', verbo: 'jugué' }))).toEqual([
      { texto: 'Ayer ', marca: 'normal' },
      { texto: 'jugué', marca: 'verbo' },
      { texto: ' mucho.', marca: 'normal' },
    ]);
  });
});

describe('segmentosIniciales', () => {
  const camion = { texto: 'camión', columna: 'A', silabas: 'ca-mión', tonica: 1 };

  it('sin resaltarTonica muestra el texto entero', () => {
    const p = leer({ columnas: ['A', 'B'], pista: 'tonica', retos: [camion] });
    expect(segmentosIniciales(construir(p, camion))).toEqual([{ texto: 'camión', marca: 'normal' }]);
  });

  it('con resaltarTonica muestra las sílabas con la tónica resaltada desde el inicio', () => {
    const p = leer({ columnas: ['A', 'B'], pista: 'tonica', resaltarTonica: true, retos: [camion] });
    expect(segmentosIniciales(construir(p, camion)).map((x) => x.marca)).toEqual(['silaba', 'tonica']);
  });
});

describe('Grimorio: Eco Fuerte', () => {
  it('el Grado 1 resalta la tónica desde el inicio', async () => {
    const g = (await import('../src/contenido/grimorios/grimorio-0.json')).default as { habilidades: { id: string; grados: { parametros: Record<string, unknown> }[] }[] };
    const h = g.habilidades.find((x) => x.id === 'lengua.acentuacion')!;
    expect(h.grados[0]!.parametros.resaltarTonica).toBe(true);
  });

  describe('en inglés', () => {
    const p = { columnas: ['Casa', 'Cole'], pista: 'ninguna', retos: [{ texto: 'bed', idioma: 'en', columna: 'Casa' }, { texto: 'pizarra', columna: 'Cole' }] };

    it('cada elemento acepta idioma (por defecto es) y el Reto lo conserva', () => {
      const leidos = leer(p);
      expect(construir(leidos, leidos.retos[0]!).idioma).toBe('en');
      expect(construir(leidos, leidos.retos[1]!).idioma).toBe('es');
    });

    it('rechaza un idioma desconocido', () => {
      const r = clasificar.leerParametros({ ...p, retos: [{ texto: 'lit', idioma: 'fr', columna: 'Casa' }] });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errores.join(' ')).toMatch(/retos\[0\]\.idioma/);
    });

    it('recoge cada elemento con su idioma', () => {
      expect(locucionesDeGrado({ numero: 1, descripcion: '', mecanica: 'clasificar', parametros: p })).toEqual([
        { texto: 'bed', idioma: 'en' },
        { texto: 'pizarra', idioma: 'es' },
      ]);
    });
  });
});
