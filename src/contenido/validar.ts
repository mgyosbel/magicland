import {
  DESPLAZAMIENTO_ETIQUETA_MAX,
  IDIOMAS,
  MATERIAS,
  RANURAS,
  type Accesorio,
  type Grado,
  type Grimorio,
  type Habilidad,
  type Isla,
  type Jefe,
  type Trozos,
  type Locucion,
  type Mision,
  type Parada,
  type Posicion,
  type Precio,
  type Capitulo,
  type DesplazamientoEtiqueta,
  type Rincon,
  type Umbrales,
} from './tipos';

export type ResultadoValidacion =
  | { ok: true; grimorio: Grimorio }
  | { ok: false; errores: string[] };

export interface OpcionesValidacion {
  /** Mecánicas disponibles en el motor; si se indica, se rechazan las desconocidas. */
  mecanicas?: readonly string[];
}

/** Valida un Grimorio recibido como JSON. Los errores están pensados para que los lea un adulto. */
export function validarGrimorio(datos: unknown, opciones: OpcionesValidacion = {}): ResultadoValidacion {
  const v = new Validador(opciones);
  const grimorio = v.grimorio(datos);
  return v.errores.length === 0 && grimorio ? { ok: true, grimorio } : { ok: false, errores: v.errores };
}

type Obj = Record<string, unknown>;

class Validador {
  readonly errores: string[] = [];
  constructor(private readonly opciones: OpcionesValidacion) {}

  private error(ruta: string, mensaje: string): void {
    this.errores.push(ruta ? `${ruta}: ${mensaje}` : mensaje);
  }

  private objeto(valor: unknown, ruta: string): Obj | undefined {
    if (typeof valor === 'object' && valor !== null && !Array.isArray(valor)) return valor as Obj;
    this.error(ruta, 'debe ser un objeto');
    return undefined;
  }

  private texto(o: Obj, campo: string, ruta: string): string {
    const valor = o[campo];
    if (typeof valor === 'string' && valor.trim() !== '') return valor;
    this.error(`${ruta}.${campo}`, 'falta o no es un texto');
    return '';
  }

  private entero(o: Obj, campo: string, ruta: string, minimo = 0): number {
    const valor = o[campo];
    if (typeof valor === 'number' && Number.isInteger(valor) && valor >= minimo) return valor;
    this.error(`${ruta}.${campo}`, `debe ser un número entero mayor o igual que ${minimo}`);
    return minimo;
  }

  private lista(o: Obj, campo: string, ruta: string): unknown[] {
    const valor = o[campo];
    if (Array.isArray(valor)) return valor;
    this.error(`${ruta}.${campo}`, 'debe ser una lista');
    return [];
  }

  private uno<T extends string>(o: Obj, campo: string, ruta: string, opciones: readonly T[]): T {
    const valor = o[campo];
    if (typeof valor === 'string' && (opciones as readonly string[]).includes(valor)) return valor as T;
    this.error(`${ruta}.${campo}`, `debe ser uno de: ${opciones.join(', ')}`);
    return opciones[0] as T;
  }

  private unicos(elementos: { id: string }[], ruta: string, que: string): void {
    const vistos = new Set<string>();
    for (const { id } of elementos) {
      if (vistos.has(id)) this.error(ruta, `${que} "${id}" está repetido`);
      vistos.add(id);
    }
  }

  grimorio(datos: unknown): Grimorio | undefined {
    const o = this.objeto(datos, 'grimorio');
    if (!o) return undefined;
    const r = 'grimorio';
    const habilidades = this.lista(o, 'habilidades', r).map((h, i) => this.habilidad(h, `habilidades[${i}]`));
    const accesorios = this.lista(o, 'accesorios', r).map((a, i) => this.accesorio(a, `accesorios[${i}]`));
    const islas = this.lista(o, 'islas', r).map((x, i) => this.isla(x, `islas[${i}]`));
    const grimorio: Grimorio = {
      id: this.texto(o, 'id', r),
      nombre: this.texto(o, 'nombre', r),
      version: this.entero(o, 'version', r, 1),
      habilidades: habilidades.filter((h): h is Habilidad => !!h),
      accesorios: accesorios.filter((a): a is Accesorio => !!a),
      islas: islas.filter((x): x is Isla => !!x),
    };
    if (o.umbrales !== undefined) grimorio.umbrales = this.umbrales(o.umbrales, 'umbrales');
    if (o.audio !== undefined) {
      grimorio.audio = this.lista(o, 'audio', r)
        .map((l, i) => this.locucion(l, `audio[${i}]`))
        .filter((l): l is Locucion => !!l);
    }

    this.unicos(grimorio.habilidades, 'habilidades', 'La Habilidad');
    this.unicos(grimorio.accesorios, 'accesorios', 'El Accesorio');
    this.unicos(grimorio.islas, 'islas', 'La Isla');
    this.unicos(grimorio.islas.flatMap((x) => x.misiones), 'misiones', 'La Misión');
    this.unicos(grimorio.islas.flatMap((x) => x.criaturas ?? []), 'criaturas', 'La Criatura');
    this.unicos(grimorio.islas.flatMap((x) => (x.rincon ? [x.rincon] : [])), 'islas', 'El Rincón');
    this.referencias(grimorio);
    return grimorio;
  }

  private referencias(g: Grimorio): void {
    const accesorios = new Set(g.accesorios.map((a) => a.id));
    g.islas.forEach((isla, i) => {
      const { jefe } = isla;
      if (!accesorios.has(jefe.accesorio)) {
        this.error(`islas[${i}].jefe.accesorio`, `el Accesorio "${jefe.accesorio}" no existe en este Grimorio`);
      }
      const vistas = new Set<string>();
      jefe.retos.forEach((r, j) => {
        if (vistas.has(r.habilidad)) this.error(`islas[${i}].jefe.retos[${j}].habilidad`, `"${r.habilidad}" está repetida`);
        vistas.add(r.habilidad);
      });
      const total = jefe.retos.reduce((a, r) => a + r.cantidad, 0);
      const mayor = Math.max(0, ...jefe.retos.map((r) => r.cantidad));
      if (jefe.retos.length && mayor > total - mayor + 1)
        this.error(`islas[${i}].jefe.retos`, 'no se pueden alternar: una Habilidad aporta demasiados Retos');
    });
  }

  private habilidad(valor: unknown, ruta: string): Habilidad | undefined {
    const o = this.objeto(valor, ruta);
    if (!o) return undefined;
    const id = this.texto(o, 'id', ruta);
    const prerrequisitos = this.lista(o, 'prerrequisitos', ruta).filter((p, i) => {
      if (typeof p === 'string' && p !== '') return true;
      this.error(`${ruta}.prerrequisitos[${i}]`, 'debe ser el id de una Habilidad');
      return false;
    }) as string[];
    if (prerrequisitos.includes(id)) this.error(`${ruta}.prerrequisitos`, 'una Habilidad no puede ser su propio Prerrequisito');

    const grados = this.lista(o, 'grados', ruta)
      .map((g, i) => this.grado(g, `${ruta}.grados[${i}]`))
      .filter((g): g is Grado => !!g);
    if (grados.length === 0) this.error(`${ruta}.grados`, 'debe tener al menos un Grado');
    grados.forEach((g, i) => {
      if (g.numero !== i + 1) this.error(`${ruta}.grados[${i}].numero`, `los Grados deben numerarse 1, 2, 3… (se esperaba ${i + 1})`);
    });

    const habilidad: Habilidad = {
      id,
      nombre: this.texto(o, 'nombre', ruta),
      materia: this.uno(o, 'materia', ruta, MATERIAS),
      efecto: this.texto(o, 'efecto', ruta),
      prerrequisitos,
      grados,
    };
    if (o.pasiva !== undefined) habilidad.pasiva = o.pasiva === true;
    return habilidad;
  }

  private grado(valor: unknown, ruta: string): Grado | undefined {
    const o = this.objeto(valor, ruta);
    if (!o) return undefined;
    const mecanica = this.texto(o, 'mecanica', ruta);
    const { mecanicas } = this.opciones;
    if (mecanica && mecanicas && !mecanicas.includes(mecanica)) {
      this.error(`${ruta}.mecanica`, `el juego no conoce la Mecánica "${mecanica}" (disponibles: ${mecanicas.join(', ')})`);
    }
    return {
      numero: this.entero(o, 'numero', ruta, 1),
      descripcion: this.texto(o, 'descripcion', ruta),
      mecanica,
      parametros: this.objeto(o.parametros ?? {}, `${ruta}.parametros`) ?? {},
    };
  }

  private isla(valor: unknown, ruta: string): Isla | undefined {
    const o = this.objeto(valor, ruta);
    if (!o) return undefined;
    const tema = this.objeto(o.tema, `${ruta}.tema`) ?? {};
    const misiones = this.lista(o, 'misiones', ruta)
      .map((m, i) => this.mision(m, `${ruta}.misiones[${i}]`))
      .filter((m): m is Mision => !!m);
    if (misiones.length === 0) this.error(`${ruta}.misiones`, 'una Isla necesita al menos una Misión');
    const paradas = this.lista(o, 'paradas', ruta)
      .map((p, i) => this.parada(p, `${ruta}.paradas[${i}]`))
      .filter((p): p is Parada => !!p);
    this.unicos(paradas, `${ruta}.paradas`, 'La Parada');
    const declaradas = new Set(paradas.map((p) => p.id));
    misiones.forEach((m, i) => {
      if (m.parada && !declaradas.has(m.parada)) this.error(`${ruta}.misiones[${i}].parada`, `la Isla no declara la Parada "${m.parada}"`);
    });
    return {
      id: this.texto(o, 'id', ruta),
      nombre: this.texto(o, 'nombre', ruta),
      tema: {
        colorPrincipal: this.texto(tema, 'colorPrincipal', `${ruta}.tema`),
        colorAcento: this.texto(tema, 'colorAcento', `${ruta}.tema`),
        fondo: this.texto(tema, 'fondo', `${ruta}.tema`),
      },
      bienvenida: this.texto(o, 'bienvenida', ruta),
      paradas,
      misiones,
      jefe: this.jefe(o.jefe, `${ruta}.jefe`),
      ...this.criaturas(o, ruta),
      ...(o.repaso !== undefined ? { repaso: this.repaso(o.repaso, `${ruta}.repaso`) } : {}),
      ...(o.rincon !== undefined ? { rincon: this.rincon(o.rincon, `${ruta}.rincon`) } : {}),
      ...(o.capitulo !== undefined ? { capitulo: this.capitulo(o.capitulo, `${ruta}.capitulo`) } : {}),
    };
  }

  private capitulo(valor: unknown, ruta: string): Capitulo {
    const o = this.objeto(valor, ruta) ?? {};
    const paginas = this.lista(o, 'paginas', ruta).flatMap((v, i) => {
      const r = `${ruta}.paginas[${i}]`;
      const p = this.objeto(v, r);
      const frase = p && this.frase(p.frase, `${r}.frase`);
      return p && frase ? [{ arte: this.texto(p, 'arte', r), frase }] : [];
    });
    if (Array.isArray(o.paginas) && o.paginas.length === 0) this.error(`${ruta}.paginas`, 'un Capítulo necesita al menos una página');
    return { titulo: this.texto(o, 'titulo', ruta), paginas };
  }

  private repaso(valor: unknown, ruta: string): { posicion: Posicion } {
    const o = this.objeto(valor, ruta) ?? {};
    return { posicion: this.posicion(o.posicion, `${ruta}.posicion`) };
  }

  private rincon(valor: unknown, ruta: string): Rincon {
    const o = this.objeto(valor, ruta) ?? {};
    const arte = this.objeto(o.arte, `${ruta}.arte`) ?? {};
    const llave = this.objeto(o.llave, `${ruta}.llave`) ?? {};
    const estampas = this.lista(o, 'estampas', ruta).flatMap((v, i) => {
      const r = `${ruta}.estampas[${i}]`;
      const e = this.objeto(v, r);
      const frase = e && this.frase(e.frase, `${r}.frase`);
      return e && frase ? [{ id: this.texto(e, 'id', r), arte: this.texto(e, 'arte', r), frase }] : [];
    });
    if (Array.isArray(o.estampas) && o.estampas.length === 0) this.error(`${ruta}.estampas`, 'un Rincón necesita al menos una Estampa');
    this.unicos(estampas, `${ruta}.estampas`, 'La Estampa');
    return {
      id: this.texto(o, 'id', ruta),
      nombre: this.texto(o, 'nombre', ruta),
      arte: { sellado: this.texto(arte, 'sellado', `${ruta}.arte`), abierto: this.texto(arte, 'abierto', `${ruta}.arte`) },
      posicion: this.posicion(o.posicion, `${ruta}.posicion`),
      llave: { precio: this.precio(llave.precio, `${ruta}.llave.precio`), arte: this.texto(llave, 'arte', `${ruta}.llave`) },
      estampas,
    };
  }

  private criaturas(o: Obj, ruta: string): Pick<Isla, 'criaturas' | 'huevo'> {
    const r: Pick<Isla, 'criaturas' | 'huevo'> = {};
    if (o.criaturas !== undefined) {
      r.criaturas = this.lista(o, 'criaturas', ruta).flatMap((v, i) => {
        const c = this.objeto(v, `${ruta}.criaturas[${i}]`);
        return c ? [{ id: this.texto(c, 'id', `${ruta}.criaturas[${i}]`), nombre: this.texto(c, 'nombre', `${ruta}.criaturas[${i}]`) }] : [];
      });
    }
    if (o.huevo !== undefined) {
      const h = this.objeto(o.huevo, `${ruta}.huevo`) ?? {};
      r.huevo = { nombre: this.texto(h, 'nombre', `${ruta}.huevo`), precio: this.precio(h.precio, `${ruta}.huevo.precio`) };
      if (!r.criaturas?.length) this.error(`${ruta}.huevo`, 'la Isla necesita al menos una Criatura para tener Huevo');
    }
    return r;
  }

  private mision(valor: unknown, ruta: string): Mision | undefined {
    const o = this.objeto(valor, ruta);
    if (!o) return undefined;
    const mision: Mision = {
      id: this.texto(o, 'id', ruta),
      nombre: this.texto(o, 'nombre', ruta),
      habilidad: this.texto(o, 'habilidad', ruta),
      parada: this.texto(o, 'parada', ruta),
    };
    if (o.posicion !== undefined) mision.posicion = this.posicion(o.posicion, `${ruta}.posicion`);
    if (o.etiqueta !== undefined) mision.etiqueta = this.desplazamientoEtiqueta(o.etiqueta, `${ruta}.etiqueta`);
    return mision;
  }

  private parada(valor: unknown, ruta: string): Parada | undefined {
    const o = this.objeto(valor, ruta);
    if (!o) return undefined;
    const parada: Parada = { id: this.texto(o, 'id', ruta), arte: this.texto(o, 'arte', ruta), altura: this.entero(o, 'altura', ruta, 1) };
    if (o.orientable !== undefined) parada.orientable = o.orientable === true;
    return parada;
  }

  private desplazamientoEtiqueta(valor: unknown, ruta: string): DesplazamientoEtiqueta {
    const o = this.objeto(valor, ruta) ?? {};
    const coord = (c: 'x' | 'y'): number => {
      const v = o[c];
      if (typeof v === 'number' && Number.isInteger(v) && Math.abs(v) <= DESPLAZAMIENTO_ETIQUETA_MAX) return v;
      this.error(`${ruta}.${c}`, `debe ser un entero entre -${DESPLAZAMIENTO_ETIQUETA_MAX} y ${DESPLAZAMIENTO_ETIQUETA_MAX} (píxeles)`);
      return 0;
    };
    return { x: coord('x'), y: coord('y') };
  }

  private posicion(valor: unknown, ruta: string): Posicion {
    const o = this.objeto(valor, ruta) ?? {};
    const coord = (c: 'x' | 'y'): number => {
      const v = o[c];
      if (typeof v === 'number' && v >= 0 && v <= 1) return v;
      this.error(`${ruta}.${c}`, 'debe ser un número entre 0 y 1 (proporción del fondo)');
      return 0.5;
    };
    return { x: coord('x'), y: coord('y') };
  }

  private jefe(valor: unknown, ruta: string): Jefe {
    const o = this.objeto(valor, ruta) ?? {};
    const jefe: Jefe = {
      nombre: this.texto(o, 'nombre', ruta),
      retos: [],
      accesorio: this.texto(o, 'accesorio', ruta),
      arte: '',
    };
    if (o.habilidad !== undefined || o.grado !== undefined) {
      this.error(ruta, 'formato antiguo: el Jefe ya no usa "habilidad" y "grado"; declara "retos": [{ "habilidad", "cantidad" }]');
      return jefe;
    }
    jefe.arte = this.texto(o, 'arte', ruta);
    if (o.altura !== undefined) jefe.altura = this.entero(o, 'altura', ruta, 1);
    const retos = this.lista(o, 'retos', ruta);
    if (Array.isArray(o.retos) && retos.length === 0) this.error(`${ruta}.retos`, 'debe tener al menos una Habilidad');
    retos.forEach((v, j) => {
      const r = this.objeto(v, `${ruta}.retos[${j}]`);
      if (r) jefe.retos.push({ habilidad: this.texto(r, 'habilidad', `${ruta}.retos[${j}]`), cantidad: this.entero(r, 'cantidad', `${ruta}.retos[${j}]`, 1) });
    });
    if (o.posicion !== undefined) jefe.posicion = this.posicion(o.posicion, `${ruta}.posicion`);
    if (o.aciertos !== undefined) {
      jefe.aciertos = this.entero(o, 'aciertos', ruta, 1);
      const total = jefe.retos.reduce((a, r) => a + r.cantidad, 0);
      if (jefe.aciertos > total) this.error(`${ruta}.aciertos`, `no puede pasar de sus ${total} Retos`);
    }
    return jefe;
  }

  private accesorio(valor: unknown, ruta: string): Accesorio | undefined {
    const o = this.objeto(valor, ruta);
    if (!o) return undefined;
    const accesorio: Accesorio = {
      id: this.texto(o, 'id', ruta),
      nombre: this.texto(o, 'nombre', ruta),
      ranura: this.uno(o, 'ranura', ruta, RANURAS),
    };
    if (o.precio !== undefined) accesorio.precio = this.precio(o.precio, `${ruta}.precio`);
    return accesorio;
  }

  /** Un precio se paga en una sola moneda: Estrellas Azules, Rojas, Verdes o Doradas. */
  private precio(valor: unknown, ruta: string): Precio {
    const p = this.objeto(valor, ruta) ?? {};
    const precio: Precio = {};
    if (p.azules !== undefined) precio.azules = this.entero(p, 'azules', ruta);
    if (p.rojas !== undefined) precio.rojas = this.entero(p, 'rojas', ruta);
    if (p.verdes !== undefined) precio.verdes = this.entero(p, 'verdes', ruta);
    if (p.doradas !== undefined) precio.doradas = this.entero(p, 'doradas', ruta);
    if ([p.azules, p.rojas, p.verdes, p.doradas].filter((x) => x !== undefined).length !== 1)
      this.error(ruta, 'debe tener exactamente una moneda: azules, rojas, verdes o doradas');
    return precio;
  }

  private locucion(valor: unknown, ruta: string): Locucion | undefined {
    const o = this.objeto(valor, ruta);
    if (!o) return undefined;
    return { texto: this.texto(o, 'texto', ruta), idioma: this.uno(o, 'idioma', ruta, IDIOMAS) };
  }

  /** Una Locución o una secuencia no vacía de trozos (Locuciones). */
  private frase(valor: unknown, ruta: string): Trozos | undefined {
    if (!Array.isArray(valor)) return this.locucion(valor, ruta);
    if (valor.length === 0) {
      this.error(ruta, 'debe tener al menos un trozo');
      return undefined;
    }
    const trozos = valor.map((t, i) => this.locucion(t, `${ruta}[${i}]`));
    return trozos.every((t): t is Locucion => t !== undefined) ? trozos : undefined;
  }

  private umbrales(valor: unknown, ruta: string): Umbrales {
    const o = this.objeto(valor, ruta) ?? {};
    const u = {
      aciertos: this.entero(o, 'aciertos', ruta, 1),
      ventana: this.entero(o, 'ventana', ruta, 1),
      misionesMinimas: this.entero(o, 'misionesMinimas', ruta, 1),
    };
    if (u.aciertos > u.ventana) this.error(`${ruta}.aciertos`, 'no puede ser mayor que la ventana');
    return u;
  }
}
