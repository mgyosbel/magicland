import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import { posicionRepaso, revisarConjunto, validarGrimorio, type Grimorio } from '../src/contenido';
import { MECANICAS_DISPONIBLES as MECANICAS } from '../src/mecanicas/registro';
import { textoDeTrozos, listaDeTrozos } from '../src/contenido/locuciones';

function copia(): Record<string, any> {
  return structuredClone(grimorio0) as Record<string, any>;
}

function valido(datos: unknown): Grimorio {
  const r = validarGrimorio(datos, { mecanicas: MECANICAS });
  if (!r.ok) throw new Error(r.errores.join('\n'));
  return r.grimorio;
}

describe('validarGrimorio', () => {
  it('acepta el Grimorio 0', () => {
    const g = valido(grimorio0);
    expect(g.habilidades.map((h) => h.nombre)).toEqual([
      'Escudo de Suma', 'Rayo de Resta', 'Oído de Mago', 'Tablas Mágicas', 'Multiplicación Mágica',
      'Pluma Minúscula', 'Palmada Silábica', 'Eco Fuerte', 'Pócima de Vocales', 'Hechizo del Reloj',
      'Toque de Hielo y Calor', 'Telescopio Mágico', 'Brújula Estelar', 'Lupa de los Animales',
      'Greetings (Saludos)', 'Everyday things (Cosas de cada día)', 'Winter words (Palabras de invierno)',
      'Friends & feelings (Amigos y sentimientos)',
    ]);
    expect(g.islas.map((i) => i.id)).toEqual(['isla-dinosaurios', 'isla-bosque', 'isla-observatorio', 'isla-torre']);
    expect(g.islas[0]?.misiones.length).toBeGreaterThan(0);
  });

  it('rechaza algo que no es un objeto', () => {
    expect(validarGrimorio('hola')).toEqual({ ok: false, errores: ['grimorio: debe ser un objeto'] });
  });

  it('explica campos que faltan con su ruta', () => {
    const d = copia();
    delete d.habilidades[0].nombre;
    const r = validarGrimorio(d);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores).toContain('habilidades[0].nombre: falta o no es un texto');
  });

  it('rechaza ids repetidos', () => {
    const d = copia();
    d.habilidades[1].id = d.habilidades[0].id;
    d.habilidades[1].prerrequisitos = [];
    const r = validarGrimorio(d);
    expect(!r.ok && r.errores.some((e) => e.includes('"mates.suma-3-cifras" está repetido'))).toBe(true);
  });

  it('exige Grados numerados 1, 2, 3…', () => {
    const d = copia();
    d.habilidades[0].grados[1].numero = 5;
    const r = validarGrimorio(d);
    expect(!r.ok && r.errores.some((e) => e.startsWith('habilidades[0].grados[1].numero'))).toBe(true);
  });

  it('rechaza Mecánicas que el motor no conoce', () => {
    const d = copia();
    d.habilidades[0].grados[0].mecanica = 'lanzar-dados';
    const r = validarGrimorio(d, { mecanicas: MECANICAS });
    expect(!r.ok && r.errores.some((e) => e.includes('"lanzar-dados"'))).toBe(true);
  });

  it('rechaza una Habilidad que es su propio Prerrequisito', () => {
    const d = copia();
    d.habilidades[0].prerrequisitos = ['mates.suma-3-cifras'];
    expect(validarGrimorio(d).ok).toBe(false);
  });

  it('un precio lleva exactamente una moneda', () => {
    const d = copia();
    const i = d.accesorios.findIndex((a: any) => a.precio);
    d.accesorios[i].precio = { azules: 5, rojas: 5 };
    d.islas[0].huevo.precio = {};
    const r = validarGrimorio(d);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errores).toContain(`accesorios[${i}].precio: debe tener exactamente una moneda: azules, rojas, verdes o doradas`);
      expect(r.errores).toContain('islas[0].huevo.precio: debe tener exactamente una moneda: azules, rojas, verdes o doradas');
    }
    const ok = copia();
    ok.accesorios[i].precio = { rojas: 5 };
    expect(valido(ok).accesorios[i]?.precio).toEqual({ rojas: 5 });
    ok.accesorios[i].precio = { verdes: 5 };
    expect(valido(ok).accesorios[i]?.precio).toEqual({ verdes: 5 });
    ok.accesorios[i].precio = { doradas: 5 };
    expect(valido(ok).accesorios[i]?.precio).toEqual({ doradas: 5 });
    ok.islas[0].huevo.precio = { doradas: 4 };
    expect(valido(ok).islas[0]?.huevo?.precio).toEqual({ doradas: 4 });
  });

  it('comprueba el Accesorio y los Retos del Jefe', () => {
    const d = copia();
    d.islas[0].jefe.accesorio = 'no-existe';
    d.islas[0].jefe.retos = [{ habilidad: 'mates.tablas', cantidad: 4 }, { habilidad: 'mates.tablas', cantidad: 1 }];
    const r = validarGrimorio(d);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errores.some((e) => e.startsWith('islas[0].jefe.accesorio'))).toBe(true);
      expect(r.errores.some((e) => e.includes('repetida'))).toBe(true);
      expect(r.errores.some((e) => e.includes('no se pueden alternar'))).toBe(true);
    }
  });

  it('el Jefe declara su arte y no exige más aciertos que Retos', () => {
    const d = copia();
    delete d.islas[0].jefe.arte;
    d.islas[0].jefe.aciertos = 99;
    const r = validarGrimorio(d);
    expect(!r.ok && r.errores).toEqual([
      expect.stringMatching(/^islas\[0\]\.jefe\.arte/),
      expect.stringMatching(/^islas\[0\]\.jefe\.aciertos.*Retos/),
    ]);
  });

  it('rechaza el formato antiguo del Jefe con un error claro', () => {
    const d = copia();
    d.islas[0].jefe = { nombre: 'J', habilidad: 'mates.suma-3-cifras', grado: 4, accesorio: 'capa-escamas-estelares' };
    const r = validarGrimorio(d);
    expect(!r.ok && r.errores).toEqual([expect.stringMatching(/^islas\[0\]\.jefe: formato antiguo.*retos/)]);
  });

  it('el Jefe de los Dinosaurios combina 7 Retos', () => {
    expect(valido(grimorio0).islas[0]?.jefe.retos).toEqual([
      { habilidad: 'mates.suma-3-cifras', cantidad: 1 },
      { habilidad: 'mates.resta-3-cifras', cantidad: 2 },
      { habilidad: 'mates.tablas', cantidad: 2 },
      { habilidad: 'mates.multiplicacion-2x1', cantidad: 2 },
    ]);
  });

  it('valida los umbrales opcionales', () => {
    const d = copia();
    d.umbrales = { aciertos: 6, ventana: 5, misionesMinimas: 2 };
    expect(validarGrimorio(d).ok).toBe(false);
    d.umbrales = { aciertos: 3, ventana: 4, misionesMinimas: 1 };
    expect(valido(d).umbrales).toEqual({ aciertos: 3, ventana: 4, misionesMinimas: 1 });
  });

  it('valida posiciones relativas de Misiones y Jefe', () => {
    const g = valido(grimorio0);
    expect(g.islas[0]?.misiones[0]?.posicion).toEqual({ x: 0.095, y: 0.756 });
    const d = copia();
    d.islas[0].misiones[0].posicion = { x: 1.5, y: 0.2 };
    const r = validarGrimorio(d);
    expect(!r.ok && r.errores).toEqual(['islas[0].misiones[0].posicion.x: debe ser un número entre 0 y 1 (proporción del fondo)']);
  });

  it('valida el desplazamiento opcional de la etiqueta de una Misión (píxeles enteros, ±300)', () => {
    expect(valido(grimorio0).islas[0]?.misiones[0]?.etiqueta).toEqual({ x: 20, y: 0 });
    const d = copia();
    d.islas[0].misiones[0].etiqueta = { x: 301, y: 1.5 };
    const r = validarGrimorio(d);
    expect(!r.ok && r.errores).toEqual([
      'islas[0].misiones[0].etiqueta.x: debe ser un entero entre -300 y 300 (píxeles)',
      'islas[0].misiones[0].etiqueta.y: debe ser un entero entre -300 y 300 (píxeles)',
    ]);
  });

  it('el Desafío de Repaso toma su posición del Grimorio o (0.82, 0.30) por defecto', () => {
    const d = copia();
    delete d.islas[0].repaso;
    expect(posicionRepaso(valido(d).islas[0]!)).toEqual({ x: 0.82, y: 0.3 });
    d.islas[0].repaso = { posicion: { x: 0.4, y: 0.25 } };
    expect(posicionRepaso(valido(d).islas[0]!)).toEqual({ x: 0.4, y: 0.25 });
    d.islas[0].repaso = { posicion: { x: 0.4, y: 2 } };
    const r = validarGrimorio(d);
    expect(!r.ok && r.errores).toEqual(['islas[0].repaso.posicion.y: debe ser un número entre 0 y 1 (proporción del fondo)']);
  });

  it('distingue Accesorios con y sin precio', () => {
    const g = valido(grimorio0);
    expect(g.accesorios.find((a) => a.id === 'capa-escamas-estelares')?.precio).toBeUndefined();
    expect(g.accesorios.find((a) => a.id === 'varita-ambar')?.precio).toEqual({ azules: 25 });
  });

  it('el catálogo del Grimorio 0: 10 Accesorios en azules, 3 del Bosque en rojas, 4 del Observatorio en verdes, 1 de la Torre en doradas (10–40) y los de los Jefes', () => {
    const g = valido(grimorio0);
    const enVenta = g.accesorios.filter((a) => a.precio);
    expect(enVenta.filter((a) => a.precio!.azules)).toHaveLength(10);
    expect(enVenta.filter((a) => a.precio!.rojas).map((a) => a.id)).toEqual(['sombrero-buho', 'capa-musgo-lunar', 'varita-rama-plateada']);
    expect(enVenta.filter((a) => a.precio!.verdes).map((a) => a.id)).toEqual(['varita-telescopio', 'sombrero-astronomo', 'capa-planetas', 'cometa-bicicleta']);
    expect(enVenta.filter((a) => a.precio!.doradas).map((a) => a.id)).toEqual(['gorro-pompon-viajero']);
    for (const a of enVenta) {
      const precio = a.precio!.azules ?? a.precio!.rojas ?? a.precio!.verdes ?? a.precio!.doradas!;
      expect(precio).toBeGreaterThanOrEqual(10);
      expect(precio).toBeLessThanOrEqual(40);
    }
    expect(g.accesorios.filter((a) => !a.precio).map((a) => a.id)).toEqual(['capa-escamas-estelares', 'varita-luciernaga', 'capa-reloj-helado', 'capa-eco']);
    const ranuras = Object.fromEntries(g.accesorios.map((a) => [a.id, a.ranura]));
    expect(ranuras).toEqual({
      'farol-bicicleta': 'bicicleta',
      'sombrero-luciernagas': 'sombrero',
      'varita-cristal-celeste': 'varita',
      'sombrero-luna-creciente': 'sombrero',
      'capa-noche-estrellada': 'capa',
      'varita-ambar': 'varita',
      'alas-libelula-bicicleta': 'bicicleta',
      'sombrero-cresta-dino': 'sombrero',
      'capa-aurora': 'capa',
      'varita-cola-cometa': 'varita',
      'capa-escamas-estelares': 'capa',
      'sombrero-buho': 'sombrero',
      'capa-musgo-lunar': 'capa',
      'varita-rama-plateada': 'varita',
      'varita-luciernaga': 'varita',
      'capa-reloj-helado': 'capa',
      'varita-telescopio': 'varita',
      'sombrero-astronomo': 'sombrero',
      'capa-planetas': 'capa',
      'cometa-bicicleta': 'bicicleta',
      'capa-eco': 'capa',
      'gorro-pompon-viajero': 'sombrero',
    });
  });

  it('la Torre del Portal Inglés: 7 Misiones de Inglés, Jefe con 2 Retos por Habilidad y Huevo en Doradas', () => {
    const torre = valido(grimorio0).islas.find((i) => i.id === 'isla-torre')!;
    expect(torre.misiones).toHaveLength(7);
    expect(torre.misiones.every((m) => m.habilidad.startsWith('ingles.'))).toBe(true);
    expect(torre.jefe.retos.map((r) => r.cantidad)).toEqual([2, 2, 2, 2]);
    expect(torre.jefe.aciertos).toBe(6);
    expect(torre.jefe.accesorio).toBe('capa-eco');
    expect(torre.criaturas?.map((c) => c.nombre)).toEqual(['Erizito', 'Ardillita Roja', 'Foquita', 'Renito']);
    expect(torre.huevo?.precio).toEqual({ doradas: 30 });
  });

  it('todo el arte que declaran las Islas existe en public/arte', () => {
    for (const isla of valido(grimorio0).islas)
      for (const archivo of [isla.tema.fondo, isla.jefe.arte, ...isla.paradas.map((p) => p.arte)])
        expect(existsSync(`public/arte/${archivo}`), archivo).toBe(true);
  });

  it('cada Isla del Grimorio 0 tiene su Rincón Secreto con 6 Estampas y su Llave de 40 Estrellas', () => {
    const [dinos, bosque] = valido(grimorio0).islas;
    expect(dinos?.rincon?.llave.precio).toEqual({ azules: 40 });
    expect(bosque?.rincon?.llave.precio).toEqual({ rojas: 40 });
    for (const isla of [dinos!, bosque!]) {
      const r = isla.rincon!;
      expect(r.estampas).toHaveLength(6);
      for (const archivo of [r.arte.sellado, r.arte.abierto, r.llave.arte, ...r.estampas.map((e) => e.arte)])
        expect(existsSync(`public/arte/${archivo}`), archivo).toBe(true);
      for (const e of r.estampas) {
        expect(listaDeTrozos(e.frase).map((t) => t.idioma)).toEqual(['es']);
        expect(textoDeTrozos(e.frase), 'sin género del Aprendiz').not.toMatch(/aprendiz/i);
        expect(textoDeTrozos(e.frase), 'solo tiempos simples').not.toMatch(/\b(he|has|ha|hemos|han|había|habían)\s+\p{L}+(ado|ido)\b/iu);
      }
    }
  });

  it('el Rincón y el Capítulo de la Torre mezclan Trozos en español y en inglés', () => {
    const torre = valido(grimorio0).islas.find((i) => i.id === 'isla-torre')!;
    expect(torre.rincon?.llave.precio).toEqual({ doradas: 40 });
    expect(torre.rincon?.estampas).toHaveLength(6);
    for (const archivo of [torre.rincon!.arte.sellado, torre.rincon!.arte.abierto, torre.rincon!.llave.arte, ...torre.rincon!.estampas.map((e) => e.arte)])
      expect(existsSync(`public/arte/${archivo}`), archivo).toBe(true);
    const idiomas = (frase: Parameters<typeof listaDeTrozos>[0]) => listaDeTrozos(frase).map((t) => t.idioma);
    expect(torre.rincon!.estampas.map((e) => idiomas(e.frase))).toEqual([['es'], ['es'], ['es'], ['es', 'en', 'es'], ['es'], ['es', 'en']]);
    expect(torre.capitulo!.paginas.map((p) => idiomas(p.frase))).toEqual([['es'], ['es', 'en'], ['es', 'en'], ['es'], ['es'], ['es', 'en']]);
  });

  it('cada Isla del Grimorio 0 con Capítulo tiene de 6 a 8 páginas', () => {
    for (const isla of valido(grimorio0).islas.filter((i) => i.capitulo)) {
      const c = isla.capitulo!;
      expect(c.titulo, isla.id).toBeTruthy();
      expect(c.paginas.length, isla.id).toBeGreaterThanOrEqual(6);
      expect(c.paginas.length, isla.id).toBeLessThanOrEqual(8);
      for (const p of c.paginas) {
        expect(existsSync(`public/arte/${p.arte}`), p.arte).toBe(true);
        expect(listaDeTrozos(p.frase)[0]?.idioma, 'empieza en español').toBe('es');
        expect(textoDeTrozos(p.frase), 'sin género del Aprendiz').not.toMatch(/aprendiz/i);
        expect(textoDeTrozos(p.frase), 'solo tiempos simples').not.toMatch(/\b(he|has|ha|hemos|han|había|habían)\s+\p{L}+(ado|ido)\b/iu);
      }
    }
  });

  it('cada Isla declara su fondo, su bienvenida y sus Paradas', () => {
    const isla = valido(grimorio0).islas[0]!;
    expect(isla.tema.fondo).toBe('fondo-isla-dinosaurios.webp');
    expect(isla.bienvenida).toMatch(/Isla de los Dinosaurios/);
    expect(isla.paradas.find((p) => p.id === 'triceratops')).toEqual({ id: 'triceratops', arte: 'triceratops.webp', altura: 190, orientable: true });
    expect(isla.misiones.find((m) => m.id === 'dino-triceratops')?.parada).toBe('triceratops');
  });

  it('una Misión puede usar cualquier Parada declarada en su Isla', () => {
    const d = copia();
    d.islas[0].paradas.push({ id: 'seta', arte: 'seta.webp', altura: 100 });
    d.islas[0].misiones[0].parada = 'seta';
    expect(valido(d).islas[0]?.misiones[0]?.parada).toBe('seta');
  });

  it('rechaza una Misión con una Parada que su Isla no declara', () => {
    const d = copia();
    d.islas[0].misiones[0].parada = 'seta';
    const r = validarGrimorio(d);
    expect(!r.ok && r.errores).toEqual(['islas[0].misiones[0].parada: la Isla no declara la Parada "seta"']);
  });

  it('rechaza una Isla sin bienvenida', () => {
    const d = copia();
    delete d.islas[0].bienvenida;
    const r = validarGrimorio(d);
    expect(!r.ok && r.errores).toEqual(['islas[0].bienvenida: falta o no es un texto']);
  });

  it('rechaza una Isla sin fondo', () => {
    const d = copia();
    delete d.islas[0].tema.fondo;
    const r = validarGrimorio(d);
    expect(!r.ok && r.errores).toEqual(['islas[0].tema.fondo: falta o no es un texto']);
  });

  it('valida las Paradas de una Isla', () => {
    const d = copia();
    d.islas[0].paradas.push({ id: 'cofre', arte: 'otro.webp', altura: 100 });
    d.islas[0].paradas.push({ id: 'seta', altura: 0 });
    const r = validarGrimorio(d);
    expect(!r.ok && r.errores).toEqual([
      'islas[0].paradas[8].arte: falta o no es un texto',
      'islas[0].paradas[8].altura: debe ser un número entero mayor o igual que 1',
      'islas[0].paradas: La Parada "cofre" está repetido',
    ]);
  });
});

describe('revisarConjunto', () => {
  const base = valido(grimorio0);
  const tablas: Grimorio = {
    id: 'grimorio-tablas',
    nombre: 'El Archipiélago de las Tablas',
    version: 1,
    habilidades: [
      {
        id: 'mates.multiplicacion-2x1-avanzada',
        nombre: 'Multiplicación Mágica II',
        materia: 'mates',
        efecto: 'x',
        prerrequisitos: ['mates.division-2x1', 'mates.suma-3-cifras'],
        grados: [{ numero: 1, descripcion: 'x', mecanica: 'suma-vertical', parametros: {} }],
      },
    ],
    islas: [],
    accesorios: [],
  };

  it('el Grimorio 0 solo no tiene problemas', () => {
    expect(revisarConjunto([base])).toEqual({ errores: [], prerrequisitosAusentes: [], referenciasAusentes: [] });
  });

  it('marca Prerrequisitos de Grimorios no cargados sin fallar', () => {
    const r = revisarConjunto([base, tablas]);
    expect(r.errores).toEqual([]);
    expect(r.prerrequisitosAusentes).toEqual([
      { habilidad: 'mates.multiplicacion-2x1-avanzada', falta: 'mates.division-2x1' },
    ]);
  });

  it('rechaza la misma Habilidad en dos Grimorios', () => {
    const r = revisarConjunto([base, { ...tablas, habilidades: [base.habilidades[0]!] }]);
    expect(r.errores).toHaveLength(1);
  });

  it('marca Misiones que entrenan Habilidades ausentes', () => {
    const sinResta = { ...base, habilidades: base.habilidades.filter((h) => h.id !== 'mates.resta-3-cifras') };
    const r = revisarConjunto([sinResta]);
    expect(r.referenciasAusentes.map((x) => x.donde)).toEqual([
      'isla-dinosaurios/dino-lianas-resta',
      'isla-dinosaurios/dino-triceratops',
      'isla-dinosaurios/jefe',
    ]);
  });
});
