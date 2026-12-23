import grimorio0 from '../contenido/grimorios/grimorio-0.json';
import { validarGrimorio, type Grimorio } from '../contenido';
import { crearArbol, marcarDominada } from '../domain/habilidades';
import { crearPerfil, type Perfil } from '../domain/perfil';
import { crearCatalogo, type Catalogo } from '../domain/sesion';
import { prepararImportacion, type ResultadoImportacion } from '../familia/grimorios';
import { MECANICAS_DISPONIBLES } from '../mecanicas/registro';
import {
  AlmacenEnMemoria,
  AlmacenGrimoriosEnMemoria,
  AlmacenGrimoriosIndexedDB,
  AlmacenIndexedDB,
  solicitarPersistencia,
  type AlmacenGrimorios,
  type AlmacenPerfiles,
} from '../persistencia';

export interface GrimorioCargado {
  grimorio: Grimorio;
  activo: boolean;
  /** El Juego Base: siempre activo, no se puede quitar. */
  base: boolean;
}

/** Estado compartido entre escenas: contenido cargado y Perfil activo. */
export class Partida {
  private catalogoActual: Catalogo;

  private constructor(
    private readonly base: Grimorio,
    private importados: Grimorio[],
    private readonly almacen: AlmacenPerfiles,
    private readonly almacenGrimorios: AlmacenGrimorios,
    private actual: Perfil,
  ) {
    this.catalogoActual = this.construirCatalogo();
  }

  get perfil(): Perfil {
    return this.actual;
  }

  /** Grimorios activos para el Perfil actual (las escenas lo leen en cada create()). */
  get catalogo(): Catalogo {
    return this.catalogoActual;
  }

  static async cargar(): Promise<Partida> {
    const r = validarGrimorio(grimorio0, { mecanicas: MECANICAS_DISPONIBLES });
    if (!r.ok) throw new Error(`Grimorio 0 inválido:\n${r.errores.join('\n')}`);
    const base = r.grimorio;

    let almacen: AlmacenPerfiles;
    let almacenGrimorios: AlmacenGrimorios;
    try {
      almacen = new AlmacenIndexedDB();
      await almacen.listar();
      almacenGrimorios = new AlmacenGrimoriosIndexedDB();
      void solicitarPersistencia();
    } catch {
      almacen = new AlmacenEnMemoria();
      almacenGrimorios = new AlmacenGrimoriosEnMemoria();
    }
    const importados: Grimorio[] = [];
    const guardados = await almacenGrimorios.listar().catch(() => [] as unknown[]);
    for (const datos of guardados) {
      const v = validarGrimorio(datos, { mecanicas: MECANICAS_DISPONIBLES });
      if (v.ok && v.grimorio.id !== base.id) importados.push(v.grimorio);
      else console.warn('Grimorio guardado inválido; se ignora', v.ok ? v.grimorio.id : v.errores);
    }

    const ultimo = await almacen.ultimoUsado();
    let perfil = ultimo ? await almacen.cargar(ultimo) : undefined;
    perfil ??= (await almacen.listar())[0];
    if (!perfil) {
      perfil = { ...crearPerfil('Aprendiza', crypto.randomUUID(), new Date().toISOString()), grimoriosActivos: [base.id] };
      await almacen.guardar(perfil);
    }
    await almacen.marcarUltimoUsado(perfil.id);
    return new Partida(base, importados, almacen, almacenGrimorios, perfil);
  }

  private construirCatalogo(): Catalogo {
    const activos = new Set(this.actual.grimoriosActivos);
    return crearCatalogo([this.base, ...this.importados.filter((g) => activos.has(g.id))]);
  }

  /** Actualiza el Perfil y lo guarda; un fallo de guardado no interrumpe el juego. */
  guardar(perfil: Perfil): void {
    const cambianGrimorios = perfil.grimoriosActivos.join() !== this.actual.grimoriosActivos.join();
    this.actual = perfil;
    if (cambianGrimorios) this.catalogoActual = this.construirCatalogo();
    this.almacen.guardar(perfil).catch((e) => console.error('No se pudo guardar el Perfil', e));
  }

  grimoriosCargados(): GrimorioCargado[] {
    const activos = new Set(this.actual.grimoriosActivos);
    return [
      { grimorio: this.base, activo: true, base: true },
      ...this.importados.map((grimorio) => ({ grimorio, activo: activos.has(grimorio.id), base: false })),
    ];
  }

  activarGrimorio(id: string, activo: boolean): void {
    if (id === this.base.id || !this.importados.some((g) => g.id === id)) return;
    const resto = this.actual.grimoriosActivos.filter((g) => g !== id);
    this.guardar({ ...this.actual, grimoriosActivos: activo ? [...resto, id] : resto });
  }

  /** Valida y guarda un Grimorio; si es válido queda activo. */
  async importarGrimorio(texto: string): Promise<ResultadoImportacion> {
    const r = prepararImportacion(texto, [this.base, ...this.importados], MECANICAS_DISPONIBLES, this.base.id);
    if (!r.ok) return r;
    try {
      await this.almacenGrimorios.guardar(r.grimorio.id, r.grimorio);
    } catch (e) {
      return { ok: false, errores: [`No se pudo guardar el Grimorio: ${String(e)}`] };
    }
    this.importados = [...this.importados.filter((g) => g.id !== r.grimorio.id), r.grimorio];
    this.catalogoActual = this.construirCatalogo();
    this.activarGrimorio(r.grimorio.id, true);
    return r;
  }

  /** Marca una Habilidad (y sus Prerrequisitos) como Dominada. No tiene vuelta atrás. */
  marcarDominada(id: string): void {
    const arbol = crearArbol(this.catalogo.grimorios);
    this.guardar({ ...this.actual, habilidades: marcarDominada(arbol, this.actual.habilidades, id) });
  }

  /** Sustituye el Perfil activo por uno importado de una copia de seguridad. */
  async reemplazarPerfil(perfil: Perfil): Promise<void> {
    const conBase = perfil.grimoriosActivos.includes(this.base.id)
      ? perfil
      : { ...perfil, grimoriosActivos: [this.base.id, ...perfil.grimoriosActivos] };
    this.actual = conBase;
    this.catalogoActual = this.construirCatalogo();
    await this.almacen.guardar(conBase);
    await this.almacen.marcarUltimoUsado(conBase.id);
  }
}
