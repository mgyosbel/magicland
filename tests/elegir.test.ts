import { describe, expect, it } from 'vitest';
import { crearRng } from '../src/mecanicas/azar';
import { construir, elegir, rotulo, type ParametrosElegir } from '../src/mecanicas/elegir/generador';
import { GRADOS_MUESTRA } from '../src/mecanicas/elegir/muestra';
import { MECANICAS_DISPONIBLES } from '../src/mecanicas/registro';
import { locucionesDeGrado } from '../src/contenido/locuciones';

function leer(p: Record<string, unknown>): ParametrosElegir {
  const r = elegir.leerParametros(p);
  if (!r.ok) throw new Error(r.errores.join('; '));
  return r.parametros;
}

const unica = {
  modo: 'unica',
  preguntas: [
    { enunciado: '¿Qué astro da luz de día?', opciones: [{ texto: 'El Sol', emoji: '☀️', correcta: true }, { texto: 'La Luna', emoji: '🌙' }, { texto: 'Marte', emoji: '🔴' }] },
    { enunciado: '¿Dónde vive el pez?', opciones: [{ texto: 'En el agua', emoji: '🌊', correcta: true }, { texto: 'En el árbol', emoji: '🌳' }] },
  ],
};
const multiple = {
  modo: 'multiple',
  preguntas: [
    { enunciado: '¿Cuáles son planetas?', opciones: [{ texto: 'Marte', emoji: '🔴', correcta: true }, { texto: 'La Luna', emoji: '🌙' }, { texto: 'La Tierra', emoji: '🌍', correcta: true }, { texto: 'El Sol', emoji: '☀️' }] },
  ],
};

describe('elegir', () => {
  it('está registrada', () => expect(MECANICAS_DISPONIBLES).toContain('elegir'));

  it('acepta los Grados de muestra, con los dos modos', () => {
    for (const g of GRADOS_MUESTRA) expect(elegir.leerParametros(g.parametros).ok).toBe(true);
    expect(new Set(GRADOS_MUESTRA.map((g) => g.parametros.modo))).toEqual(new Set(['unica', 'multiple']));
  });

  it('admite una imagen opcional por opción', () => {
    const p = { modo: 'unica', preguntas: [{ enunciado: '¿?', opciones: [{ texto: 'A', emoji: '🅰️', imagen: 'observatorio/a.png', correcta: true }, { texto: 'B', emoji: '🅱️' }] }] };
    expect(leer(p).preguntas[0]!.opciones[0]!.imagen).toBe('observatorio/a.png');
  });

  it.each([
    ['modo desconocido', { modo: 'otro', preguntas: unica.preguntas }, /modo/],
    ['sin preguntas', { modo: 'unica', preguntas: [] }, /preguntas/],
    ['sin enunciado', { modo: 'unica', preguntas: [{ enunciado: '', opciones: unica.preguntas[0]!.opciones }] }, /enunciado/],
    ['una sola opción', { modo: 'unica', preguntas: [{ enunciado: '¿?', opciones: [{ texto: 'A', emoji: '🅰️', correcta: true }] }] }, /opciones/],
    ['más de 6 opciones', { modo: 'unica', preguntas: [{ enunciado: '¿?', opciones: Array.from({ length: 7 }, (_, i) => ({ texto: `O${i}`, emoji: '⭐', correcta: i === 0 })) }] }, /opciones/],
    ['opción sin texto', { modo: 'unica', preguntas: [{ enunciado: '¿?', opciones: [{ texto: '', emoji: '🅰️', correcta: true }, { texto: 'B', emoji: '🅱️' }] }] }, /texto/],
    ['emoji vacío', { modo: 'unica', preguntas: [{ enunciado: '¿?', opciones: [{ texto: 'A', emoji: '', correcta: true }, { texto: 'B', emoji: '🅱️' }] }] }, /emoji/],
    ['opciones repetidas', { modo: 'unica', preguntas: [{ enunciado: '¿?', opciones: [{ texto: 'A', emoji: '🅰️', correcta: true }, { texto: 'A', emoji: '🅱️' }] }] }, /repetir/],
    ['única sin correcta', { modo: 'unica', preguntas: [{ enunciado: '¿?', opciones: [{ texto: 'A', emoji: '🅰️' }, { texto: 'B', emoji: '🅱️' }] }] }, /correcta/],
    ['única con dos correctas', { modo: 'unica', preguntas: multiple.preguntas }, /correcta/],
    ['múltiple sin correcta', { modo: 'multiple', preguntas: [{ enunciado: '¿?', opciones: [{ texto: 'A', emoji: '🅰️' }, { texto: 'B', emoji: '🅱️' }] }] }, /correcta/],
    ['correcta no booleana', { modo: 'unica', preguntas: [{ enunciado: '¿?', opciones: [{ texto: 'A', emoji: '🅰️', correcta: 'sí' }, { texto: 'B', emoji: '🅱️' }] }] }, /correcta/],
    ['imagen vacía', { modo: 'unica', preguntas: [{ enunciado: '¿?', opciones: [{ texto: 'A', emoji: '🅰️', imagen: '', correcta: true }, { texto: 'B', emoji: '🅱️' }] }] }, /imagen/],
  ])('rechaza %s', (_, p, error) => {
    const r = elegir.leerParametros(p);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores.join(' ')).toMatch(error);
  });

  it('el rótulo dice «Elige una» o «Elige varias», sin decir cuántas', () => {
    expect(rotulo('unica')).toBe('Elige una');
    expect(rotulo('multiple')).toBe('Elige varias');
  });

  it('no repite preguntas dentro de la Misión hasta agotar la lista', () => {
    const rng = crearRng(5);
    const p = leer(unica);
    const enunciados = [elegir.generar(p, rng).enunciado, elegir.generar(p, rng).enunciado];
    expect(new Set(enunciados).size).toBe(2);
  });

  it('es determinista con la misma semilla', () => {
    const p = leer(multiple);
    expect(elegir.generar(p, crearRng(9))).toEqual(elegir.generar(p, crearRng(9)));
  });

  it('baraja las opciones y sigue sabiendo cuáles son las correctas', () => {
    const p = leer(multiple);
    const ordenes = new Set<string>();
    for (let s = 0; s < 20; s++) {
      const reto = elegir.generar(p, crearRng(s));
      ordenes.add(reto.opciones.map((o) => o.texto).join('|'));
      expect(reto.correctas.map((i) => reto.opciones[i]!.texto).sort()).toEqual(['La Tierra', 'Marte']);
    }
    expect(ordenes.size).toBeGreaterThan(1);
  });

  it('el Reto no lleva la marca de correcta en sus opciones', () => {
    const reto = elegir.generar(leer(unica), crearRng(1));
    for (const o of reto.opciones) expect(o).not.toHaveProperty('correcta');
  });

  describe('evaluar', () => {
    const reto = construir('multiple', leer(multiple).preguntas[0]!, (n) => [...Array(n).keys()]);
    const retoUnica = construir('unica', leer(unica).preguntas[0]!, (n) => [...Array(n).keys()]);

    it('única: acierta con la opción correcta', () => {
      expect(elegir.evaluar(retoUnica, { marcadas: [0] })).toEqual({ correcta: true });
    });

    it('única: al fallar solo da el ánimo genérico del Cuervo Guía', () => {
      expect(elegir.evaluar(retoUnica, { marcadas: [1] })).toEqual({ correcta: false, pista: '¡Casi! Prueba otra vez.' });
    });

    it('múltiple: correcta solo si se marcan exactamente las correctas, en cualquier orden', () => {
      expect(elegir.evaluar(reto, { marcadas: [2, 0] }).correcta).toBe(true);
      expect(elegir.evaluar(reto, { marcadas: [0] }).correcta).toBe(false);
      expect(elegir.evaluar(reto, { marcadas: [0, 2, 3] }).correcta).toBe(false);
    });

    it('sin nada marcado no es correcta', () => {
      expect(elegir.evaluar(reto, { marcadas: [] }).correcta).toBe(false);
    });
  });

  it('el Eco del Mago puede leer el enunciado y cada opción, pero nunca cuál es la correcta', () => {
    const textos = locucionesDeGrado({ numero: 1, descripcion: '', mecanica: 'elegir', parametros: unica }).map((l) => l.texto);
    expect(textos).toEqual(['¿Qué astro da luz de día?', 'El Sol', 'La Luna', 'Marte', '¿Dónde vive el pez?', 'En el agua', 'En el árbol']);
  });

  describe('en inglés', () => {
    const hello = {
      modo: 'unica',
      preguntas: [
        {
          enunciado: [{ texto: '¿Qué significa', idioma: 'es' }, { texto: 'Hello?', idioma: 'en' }],
          opciones: [{ texto: 'Hola', correcta: true }, { texto: 'Adiós' }],
        },
        { enunciado: 'Which one is red?', idioma: 'en', opciones: [{ texto: 'apple', idioma: 'en', correcta: true }, { texto: 'sky', idioma: 'en' }] },
      ],
    };

    it('acepta idioma en el enunciado y en cada opción, y enunciados mixtos por trozos', () => {
      const p = leer(hello);
      expect(p.preguntas[1]!.idioma).toBe('en');
      expect(p.preguntas[1]!.opciones[0]!.idioma).toBe('en');
    });

    it.each([
      ['idioma desconocido en la pregunta', { enunciado: 'Hi', idioma: 'fr', opciones: [{ texto: 'A', correcta: true }, { texto: 'B' }] }, /preguntas\[0\]\.idioma/],
      ['idioma desconocido en una opción', { enunciado: 'Hi', opciones: [{ texto: 'A', idioma: 'fr', correcta: true }, { texto: 'B' }] }, /opciones\[0\]\.idioma/],
      ['enunciado sin trozos', { enunciado: [], opciones: [{ texto: 'A', correcta: true }, { texto: 'B' }] }, /enunciado/],
      ['trozo sin texto', { enunciado: [{ texto: '', idioma: 'es' }], opciones: [{ texto: 'A', correcta: true }, { texto: 'B' }] }, /enunciado\[0\]\.texto/],
      ['trozo sin idioma', { enunciado: [{ texto: 'Hi' }], opciones: [{ texto: 'A', correcta: true }, { texto: 'B' }] }, /enunciado\[0\]\.idioma/],
      ['idioma junto a un enunciado por trozos', { enunciado: [{ texto: 'Hi', idioma: 'en' }], idioma: 'en', opciones: [{ texto: 'A', correcta: true }, { texto: 'B' }] }, /idioma/],
    ])('rechaza %s', (_, q, error) => {
      const r = elegir.leerParametros({ modo: 'unica', preguntas: [q] });
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errores.join(' ')).toMatch(error);
    });

    it('el Reto muestra el enunciado en una línea y lo lee trozo a trozo, y cada opción en su idioma', () => {
      const p = leer(hello);
      const mixto = construir('unica', p.preguntas[0]!, (n) => [...Array(n).keys()]);
      expect(mixto.enunciado).toBe('¿Qué significa Hello?');
      expect(mixto.locucion).toEqual([{ texto: '¿Qué significa', idioma: 'es' }, { texto: 'Hello?', idioma: 'en' }]);
      expect(mixto.opciones[0]).toEqual({ texto: 'Hola', idioma: 'es' });
      const ingles = construir('unica', p.preguntas[1]!, (n) => [...Array(n).keys()]);
      expect(ingles.locucion).toEqual([{ texto: 'Which one is red?', idioma: 'en' }]);
      expect(ingles.opciones[1]).toEqual({ texto: 'sky', idioma: 'en' });
    });

    it('recoge cada trozo y cada opción con su idioma', () => {
      expect(locucionesDeGrado({ numero: 1, descripcion: '', mecanica: 'elegir', parametros: hello })).toEqual([
        { texto: '¿Qué significa', idioma: 'es' },
        { texto: 'Hello?', idioma: 'en' },
        { texto: 'Hola', idioma: 'es' },
        { texto: 'Adiós', idioma: 'es' },
        { texto: 'Which one is red?', idioma: 'en' },
        { texto: 'apple', idioma: 'en' },
        { texto: 'sky', idioma: 'en' },
      ]);
    });
  });
});
