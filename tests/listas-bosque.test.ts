import { describe, expect, it } from 'vitest';
import type { Grado } from '../src/contenido';
import { acentuacion, encuentrosVocalicos, silabaTonica, silabear, tieneTiempoCompuesto, tieneTilde } from '../src/contenido/lengua';
import grimorio0 from '../src/contenido/grimorios/grimorio-0.json';
import type { EntradaClasificar } from '../src/mecanicas/clasificar/generador';
import type { CartelCorregir } from '../src/mecanicas/corregir/generador';
import { MECANICAS } from '../src/mecanicas/registro';

const listas: Record<string, Grado[]> = Object.fromEntries(
  (grimorio0.habilidades as { id: string; materia: string; grados: Grado[] }[]).filter((h) => h.materia === 'lengua').map((h) => [h.id, h.grados]),
);
const grados = (habilidad: string) => listas[habilidad]!;
const retos = (g: Grado) => g.parametros.retos as EntradaClasificar[];
const carteles = (g: Grado) => g.parametros.carteles as CartelCorregir[];
const textos = (g: Grado) => (g.mecanica === 'corregir' ? carteles(g).map((c) => c.oracion) : retos(g).map((r) => r.texto));
const COLUMNA_ACENTO = { aguda: 'Aguda', grave: 'Grave', esdrujula: 'Esdrújula', sobresdrujula: 'Sobresdrújula' };
const PISTAS_TEMPORALES = /\b(ayer|anoche|hoy|ahora|mañana)\b/iu;
const IR_A_INFINITIVO = /^(voy|vas|va|vamos|vais|van) a \p{L}+(ar|er|ir)$/iu;

describe('Listas del Bosque', () => {
  it('tiene las 5 Habilidades de Lengua con 4 Grados', () => {
    expect(Object.keys(listas).sort()).toEqual(['lengua.acentuacion', 'lengua.diptongos-hiatos', 'lengua.mayusculas', 'lengua.silabas', 'lengua.tiempos']);
    for (const gs of Object.values(listas)) expect(gs.map((g) => g.numero)).toEqual([1, 2, 3, 4]);
  });

  it.each(Object.entries(listas))('%s: parámetros válidos, 15–25 Retos por Grado y sin repetidos', (_, gs) => {
    const vistos = new Set<string>();
    for (const g of gs) {
      const mecanica = MECANICAS.find((m) => m.id === g.mecanica)!;
      expect(mecanica.leerParametros(g.parametros)).toMatchObject({ ok: true });
      const ts = textos(g);
      expect(ts.length).toBeGreaterThanOrEqual(15);
      expect(ts.length).toBeLessThanOrEqual(25);
      for (const t of ts) {
        expect(vistos.has(t), `«${t}» repetido`).toBe(false);
        vistos.add(t);
      }
    }
  });

  it('Mayúsculas: una, dos, con nombre propio y tres con dos oraciones', () => {
    const [g1, g2, g3, g4] = grados('lengua.mayusculas');
    for (const c of carteles(g1!)) expect(c.corregir).toHaveLength(1);
    for (const c of carteles(g2!)) expect(c.corregir).toHaveLength(2);
    for (const c of carteles(g3!)) {
      const propias = c.oracion.split(/\s+/).slice(1).map((p) => p.replace(/[^\p{L}]/gu, '')).filter((p) => /^\p{Lu}/u.test(p) && !c.corregir.includes(p));
      expect(propias.length, c.oracion).toBeGreaterThan(0);
    }
    for (const c of carteles(g4!)) {
      expect(c.corregir).toHaveLength(3);
      expect(c.oracion, 'mayúscula tras punto').toMatch(/\.\s+\p{Lu}/u);
    }
  });

  it('Sílabas: separación coherente con su columna; el Grado 3 con diptongos', () => {
    for (const g of grados('lengua.silabas'))
      for (const r of retos(g)) {
        expect(r.silabas, r.texto).toBe(silabear(r.texto).join('-'));
        expect(r.columna, r.texto).toBe(`${r.silabas!.split('-').length} sílabas`);
        if (g.numero === 3) expect(encuentrosVocalicos(r.texto).diptongos, r.texto).toBeGreaterThan(0);
        if (g.numero <= 2) expect(encuentrosVocalicos(r.texto), r.texto).toEqual({ diptongos: 0, hiatos: 0 });
      }
  });

  it('Agudas, graves y esdrújulas: tónica coherente con su columna; G2 con tilde, G3 sin tilde', () => {
    for (const g of grados('lengua.acentuacion'))
      for (const r of retos(g)) {
        expect(r.silabas, r.texto).toBe(silabear(r.texto).join('-'));
        expect(r.tonica, r.texto).toBe(silabaTonica(r.texto));
        expect(r.columna, r.texto).toBe(COLUMNA_ACENTO[acentuacion(r.texto)]);
        if (g.numero === 2) expect(tieneTilde(r.texto), r.texto).toBe(true);
        if (g.numero === 3) expect(tieneTilde(r.texto), r.texto).toBe(false);
      }
  });

  it('Diptongos e hiatos: vocales coherentes con su columna', () => {
    const [g1, ...resto] = grados('lengua.diptongos-hiatos');
    for (const r of retos(g1!)) {
      const vocales = r.texto.match(/[aeiou]/g) ?? [];
      expect(vocales, r.texto).toHaveLength(1);
      expect(r.columna, r.texto).toBe('aeo'.includes(vocales[0]!) ? 'Abierta' : 'Cerrada');
    }
    for (const g of resto)
      for (const r of retos(g)) {
        const { diptongos, hiatos } = encuentrosVocalicos(r.texto);
        expect(diptongos > 0 && hiatos > 0, `${r.texto}: diptongo e hiato a la vez`).toBe(false);
        const esperado = hiatos ? 'Hiato' : diptongos ? (g.numero === 2 ? 'Con diptongo' : 'Diptongo') : 'Sin diptongo';
        expect(r.columna, r.texto).toBe(esperado);
      }
  });

  it('Antes / Ahora / Después: solo tiempos simples, pistas temporales solo en G1 y «voy a» en G4', () => {
    for (const g of grados('lengua.tiempos'))
      for (const r of retos(g)) {
        expect(tieneTiempoCompuesto(r.texto), r.texto).toBe(false);
        expect(PISTAS_TEMPORALES.test(r.texto), r.texto).toBe(g.numero === 1);
        if (IR_A_INFINITIVO.test(r.verbo!)) expect(r.columna, r.texto).toBe('Después');
      }
    expect(retos(grados('lengua.tiempos')[3]!).some((r) => IR_A_INFINITIVO.test(r.verbo!))).toBe(true);
  });
});
