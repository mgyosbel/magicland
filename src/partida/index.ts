import grimorio0 from '../contenido/grimorios/grimorio-0.json';
import { validarGrimorio, type Accesorio, type Criatura, type Grimorio, type Isla, type Ranura } from '../contenido';
import {
  acompananteVigente,
  comprarHuevo,
  elegirAcompanante,
  estadoHuevoEnTienda,
  type EstadoHuevo,
  type ResultadoCompraHuevo,
} from '../domain/criaturas';
import { crearArbol, marcarDominada } from '../domain/habilidades';
import {
  comprarYEquipar,
  crearPerfil,
  equipadosVigentes,
  equipar,
  NOMBRE_PROVISIONAL,
  quitar,
  type Aprendiz,
  type Genero,
  type Perfil,
  type ResultadoComprarYEquipar,
  type ResultadoEquipar,
} from '../domain/perfil';
import {
  comprarLlave,
  estadoLlaveEnTienda,
  estadoRincon,
  type EstadoLlave,
  type EstadoRincon,
  type ResultadoCompraLlave,
} from '../domain/rincones';
import { crearCatalogo, type Catalogo } from '../domain/sesion';
import { escucharCapitulo, estadoCapitulo, type EstadoCapitulo } from '../domain/capitulos';
import { prepararImportacion, type ResultadoImportacion } from '../familia/grimorios';
import { MECANICAS_DISPONIBLES } from '../mecanicas/registro';
import type { AlmacenGrimorios, AlmacenPerfiles } from '../persistencia';

export interface GrimorioCargado {
  grimorio: Grimorio;
  activo: boolean;
  /** El Juego Base: siempre activo, no se puede quitar. */
  base: boolean;
}

/** Lo que una Partida necesita del exterior; en el juego, IndexedDB; en los tests, almacenes en memoria. */
export interface DependenciasPartida {
  /** El Juego Base (Grimorio 0), ya validado. */
  base: Grimorio;
  almacen: AlmacenPerfiles;
  almacenGrimorios: AlmacenGrimorios;
  /** Id para un Perfil nuevo. */
  nuevoId: () => string;
  /** Fecha actual en ISO 8601. */
  ahora: () => string;
}

/** Valida el Juego Base que va con el juego. */
export function cargarGrimorioBase(): Grimorio {
  const r = validarGrimorio(grimorio0, { mecanicas: MECANICAS_DISPONIBLES });
  if (!r.ok) throw new Error(`Grimorio 0 inválido:\n${r.errores.join('\n')}`);
  return r.grimorio;
}

/**
 * La Partida en curso: el Perfil activo con sus Grimorios cargados. Todo cambio pasa por aquí y se guarda;
 * nunca se pierde XP, Estrellas, Grado ni Habilidades Dominadas.
 */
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
  get aprendiz(): Aprendiz {
    return this.perfil.aprendiz;
  }

  /** Género del Aprendiz, para resolver los textos con marcador de género. */
  get genero(): Genero {
    return this.perfil.aprendiz.apariencia.genero;
  }

  get catalogo(): Catalogo {
    return this.catalogoActual;
  }

  static async abrir({ base, almacen, almacenGrimorios, nuevoId, ahora }: DependenciasPartida): Promise<Partida> {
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
      perfil = { ...crearPerfil(NOMBRE_PROVISIONAL, nuevoId(), ahora()), grimoriosActivos: [base.id] };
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

  /** Accesorios de los Grimorios activos (lo que hay en la Tienda del Club y el Baúl del Aprendiz). */
  get accesorios(): Accesorio[] {
    return this.catalogo.grimorios.flatMap((g) => g.accesorios);
  }

  /** Lo que lleva puesto el Aprendiz por ranura; los Equipados huérfanos se ignoran. */
  get accesoriosEquipados(): Partial<Record<Ranura, string>> {
    return equipadosVigentes(this.actual, this.accesorios);
  }

  private accesorio(id: string): Accesorio | undefined {
    return this.accesorios.find((a) => a.id === id);
  }

  /** Equipa un Accesorio del tesoro. */
  equipar(id: string): ResultadoEquipar {
    const accesorio = this.accesorio(id);
    if (!accesorio) return { ok: false, motivo: 'no-lo-tiene', mensaje: 'Aún no tienes este Accesorio.' };
    const r = equipar(this.actual, accesorio);
    if (r.ok) this.guardar(r.perfil);
    return r;
  }

  /** Vacía una ranura; el Accesorio sigue en el tesoro. */
  quitar(ranura: Ranura): void {
    const perfil = quitar(this.actual, ranura);
    if (perfil !== this.actual) this.guardar(perfil);
  }

  /** Compra en la Tienda del Club y Equipa lo comprado. */
  comprar(id: string): ResultadoComprarYEquipar {
    const accesorio = this.accesorio(id);
    if (!accesorio) return { ok: false, motivo: 'de-jefe', mensaje: 'Este Accesorio no está en la Tienda.' };
    const r = comprarYEquipar(this.actual, accesorio);
    if (r.ok) this.guardar(r.perfil);
    return r;
  }

  /** Islas de los Grimorios activos (con sus Criaturas y su Huevo). */
  get islas(): Isla[] {
    return this.catalogo.grimorios.flatMap((g) => g.islas);
  }

  /** La Criatura que acompaña al Aprendiz; las huérfanas se ignoran. */
  get acompanante(): Criatura | undefined {
    return acompananteVigente(this.actual, this.islas);
  }

  estadoHuevo(islaId: string): EstadoHuevo {
    const isla = this.catalogo.isla(islaId);
    return isla ? estadoHuevoEnTienda(this.actual.tesoro, isla) : { tipo: 'sin-huevo' };
  }

  /** Compra el Huevo de una Isla en la Tienda del Club y empieza a incubarlo. */
  comprarHuevo(islaId: string): ResultadoCompraHuevo {
    const isla = this.catalogo.isla(islaId);
    if (!isla) return { ok: false, motivo: 'sin-huevo', mensaje: 'Esta Isla no tiene Huevo.' };
    const r = comprarHuevo(this.actual.tesoro, isla);
    if (r.ok) this.guardar({ ...this.actual, tesoro: r.tesoro });
    return r;
  }

  /** Islas cuya Llave Mágica está a la venta: Jefe vencido y Rincón aún sellado. */
  get llavesEnTienda(): Isla[] {
    return this.islas.filter((i) => estadoRincon(this.actual.tesoro, i) === 'sellado');
  }

  estadoLlave(islaId: string): EstadoLlave {
    const isla = this.catalogo.isla(islaId);
    return isla ? estadoLlaveEnTienda(this.actual.tesoro, isla) : { tipo: 'oculta' };
  }

  estadoRincon(islaId: string): EstadoRincon {
    const isla = this.catalogo.isla(islaId);
    return isla ? estadoRincon(this.actual.tesoro, isla) : 'oculto';
  }

  /** Compra la Llave Mágica de una Isla en la Tienda del Club: su Rincón Secreto queda abierto para siempre. */
  comprarLlave(islaId: string): ResultadoCompraLlave {
    const isla = this.catalogo.isla(islaId);
    if (!isla) return { ok: false, motivo: 'oculta', mensaje: 'Esta Llave aún no está en la Tienda.' };
    const r = comprarLlave(this.actual.tesoro, isla);
    if (r.ok) this.guardar({ ...this.actual, tesoro: r.tesoro });
    return r;
  }

  estadoCapitulo(islaId: string): EstadoCapitulo {
    const isla = this.catalogo.isla(islaId);
    return isla ? estadoCapitulo(this.actual.tesoro, isla) : 'ninguno';
  }

  /** Apunta el Capítulo de la Isla como escuchado (deja de ser «¡Nuevo!»). */
  escucharCapitulo(islaId: string): void {
    const isla = this.catalogo.isla(islaId);
    if (!isla) return;
    const tesoro = escucharCapitulo(this.actual.tesoro, isla);
    if (tesoro !== this.actual.tesoro) this.guardar({ ...this.actual, tesoro });
  }

  /** Elige la Criatura acompañante (null: ninguna). */
  elegirAcompanante(id: string | null): void {
    const perfil = elegirAcompanante(this.actual, id);
    if (perfil !== this.actual) this.guardar(perfil);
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
