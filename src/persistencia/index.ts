import { deserializar, serializar, type Perfil, type ResultadoDeserializar } from '../domain/perfil';

export interface AlmacenPerfiles {
  listar(): Promise<Perfil[]>;
  cargar(id: string): Promise<Perfil | undefined>;
  guardar(perfil: Perfil): Promise<void>;
  borrar(id: string): Promise<void>;
  ultimoUsado(): Promise<string | undefined>;
  marcarUltimoUsado(id: string): Promise<void>;
}

const copiar = (p: Perfil): Perfil => JSON.parse(JSON.stringify(p)) as Perfil;

export class AlmacenEnMemoria implements AlmacenPerfiles {
  private perfiles = new Map<string, Perfil>();
  private ultimo: string | undefined;
  async listar() {
    return [...this.perfiles.values()].map(copiar);
  }
  async cargar(id: string) {
    const p = this.perfiles.get(id);
    return p && copiar(p);
  }
  async guardar(perfil: Perfil) {
    this.perfiles.set(perfil.id, copiar(perfil));
  }
  async borrar(id: string) {
    this.perfiles.delete(id);
    if (this.ultimo === id) this.ultimo = undefined;
  }
  async ultimoUsado() {
    return this.ultimo;
  }
  async marcarUltimoUsado(id: string) {
    this.ultimo = id;
  }
}

const PERFILES = 'perfiles';
const AJUSTES = 'ajustes';
const CLAVE_ULTIMO = 'ultimoPerfil';

function promesa<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((ok, mal) => {
    req.onsuccess = () => ok(req.result);
    req.onerror = () => mal(req.error);
  });
}

/** Almacén en IndexedDB. Los Perfiles se guardan serializados (con versión) y se migran al cargar. */
export class AlmacenIndexedDB implements AlmacenPerfiles {
  private db: Promise<IDBDatabase> | undefined;
  constructor(
    private readonly nombre = 'magicland',
    private readonly fabrica: IDBFactory = indexedDB,
  ) {}

  private abrir(): Promise<IDBDatabase> {
    this.db ??= new Promise((ok, mal) => {
      const req = this.fabrica.open(this.nombre, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(PERFILES);
        req.result.createObjectStore(AJUSTES);
      };
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    return this.db;
  }

  private async almacen(nombre: string, modo: IDBTransactionMode): Promise<IDBObjectStore> {
    return (await this.abrir()).transaction(nombre, modo).objectStore(nombre);
  }

  private leer(texto: unknown): Perfil | undefined {
    if (typeof texto !== 'string') return undefined;
    const r = deserializar(texto);
    return r.ok ? r.perfil : undefined;
  }

  async listar() {
    const todos = await promesa((await this.almacen(PERFILES, 'readonly')).getAll());
    return todos.map((t) => this.leer(t)).filter((p): p is Perfil => !!p);
  }
  async cargar(id: string) {
    return this.leer(await promesa((await this.almacen(PERFILES, 'readonly')).get(id)));
  }
  async guardar(perfil: Perfil) {
    await promesa((await this.almacen(PERFILES, 'readwrite')).put(serializar(perfil), perfil.id));
  }
  async borrar(id: string) {
    await promesa((await this.almacen(PERFILES, 'readwrite')).delete(id));
    if ((await this.ultimoUsado()) === id) await promesa((await this.almacen(AJUSTES, 'readwrite')).delete(CLAVE_ULTIMO));
  }
  async ultimoUsado() {
    const v = await promesa((await this.almacen(AJUSTES, 'readonly')).get(CLAVE_ULTIMO));
    return typeof v === 'string' ? v : undefined;
  }
  async marcarUltimoUsado(id: string) {
    await promesa((await this.almacen(AJUSTES, 'readwrite')).put(id, CLAVE_ULTIMO));
  }
}

/** Pide al navegador almacenamiento persistente. Devuelve false si no está disponible. */
export async function solicitarPersistencia(): Promise<boolean> {
  const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
  if (!storage?.persist) return false;
  try {
    return (await storage.persisted?.()) || (await storage.persist());
  } catch {
    return false;
  }
}

export function exportar(perfil: Perfil): string {
  return serializar(perfil);
}

export function importar(texto: string): ResultadoDeserializar {
  return deserializar(texto);
}

/** Grimorios importados por la familia (el Juego Base no se guarda: va con el juego). */
export interface AlmacenGrimorios {
  listar(): Promise<unknown[]>;
  guardar(id: string, grimorio: unknown): Promise<void>;
}

export class AlmacenGrimoriosEnMemoria implements AlmacenGrimorios {
  private grimorios = new Map<string, string>();
  async listar() {
    return [...this.grimorios.values()].map((t) => JSON.parse(t) as unknown);
  }
  async guardar(id: string, grimorio: unknown) {
    this.grimorios.set(id, JSON.stringify(grimorio));
  }
}

const GRIMORIOS = 'grimorios';

/** Grimorios en una base IndexedDB propia; se guardan como JSON y se revalidan al cargar. */
export class AlmacenGrimoriosIndexedDB implements AlmacenGrimorios {
  private db: Promise<IDBDatabase> | undefined;
  constructor(
    private readonly nombre = 'magicland-grimorios',
    private readonly fabrica: IDBFactory = indexedDB,
  ) {}

  private async almacen(modo: IDBTransactionMode): Promise<IDBObjectStore> {
    this.db ??= new Promise((ok, mal) => {
      const req = this.fabrica.open(this.nombre, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(GRIMORIOS);
      req.onsuccess = () => ok(req.result);
      req.onerror = () => mal(req.error);
    });
    return (await this.db).transaction(GRIMORIOS, modo).objectStore(GRIMORIOS);
  }

  async listar() {
    const todos = await promesa((await this.almacen('readonly')).getAll());
    return todos.flatMap((t) => {
      try {
        return typeof t === 'string' ? [JSON.parse(t) as unknown] : [];
      } catch {
        return [];
      }
    });
  }
  async guardar(id: string, grimorio: unknown) {
    await promesa((await this.almacen('readwrite')).put(JSON.stringify(grimorio), id));
  }
}

/** Almacenes del dispositivo: IndexedDB si está disponible; si no, en memoria (el juego sigue, sin guardar). */
export async function abrirAlmacenes(): Promise<{ almacen: AlmacenPerfiles; almacenGrimorios: AlmacenGrimorios }> {
  try {
    const almacen = new AlmacenIndexedDB();
    await almacen.listar();
    void solicitarPersistencia();
    return { almacen, almacenGrimorios: new AlmacenGrimoriosIndexedDB() };
  } catch {
    return { almacen: new AlmacenEnMemoria(), almacenGrimorios: new AlmacenGrimoriosEnMemoria() };
  }
}
