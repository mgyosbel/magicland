import grimorio0 from '../contenido/grimorios/grimorio-0.json';
import { validarGrimorio, type Grimorio } from '../contenido';
import { crearPerfil, type Perfil } from '../domain/perfil';
import { crearCatalogo, type Catalogo } from '../domain/sesion';
import { MECANICAS_DISPONIBLES } from '../mecanicas/registro';
import { AlmacenEnMemoria, AlmacenIndexedDB, solicitarPersistencia, type AlmacenPerfiles } from '../persistencia';

/** Estado compartido entre escenas: contenido cargado y Perfil activo. */
export class Partida {
  private constructor(
    readonly catalogo: Catalogo,
    private readonly almacen: AlmacenPerfiles,
    private actual: Perfil,
  ) {}

  get perfil(): Perfil {
    return this.actual;
  }

  static async cargar(): Promise<Partida> {
    const r = validarGrimorio(grimorio0, { mecanicas: MECANICAS_DISPONIBLES });
    if (!r.ok) throw new Error(`Grimorio 0 inválido:\n${r.errores.join('\n')}`);
    const catalogo = crearCatalogo([r.grimorio as Grimorio]);

    let almacen: AlmacenPerfiles;
    try {
      almacen = new AlmacenIndexedDB();
      await almacen.listar();
      void solicitarPersistencia();
    } catch {
      almacen = new AlmacenEnMemoria();
    }
    const ultimo = await almacen.ultimoUsado();
    let perfil = ultimo ? await almacen.cargar(ultimo) : undefined;
    perfil ??= (await almacen.listar())[0];
    if (!perfil) {
      perfil = { ...crearPerfil('Aprendiza', crypto.randomUUID(), new Date().toISOString()), grimoriosActivos: [r.grimorio.id] };
      await almacen.guardar(perfil);
    }
    await almacen.marcarUltimoUsado(perfil.id);
    return new Partida(catalogo, almacen, perfil);
  }

  /** Actualiza el Perfil y lo guarda; un fallo de guardado no interrumpe el juego. */
  guardar(perfil: Perfil): void {
    this.actual = perfil;
    this.almacen.guardar(perfil).catch((e) => console.error('No se pudo guardar el Perfil', e));
  }
}
