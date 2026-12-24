import Phaser from 'phaser';
import { irA, siguiente, type DatosPersonalizacion, type Destino } from './navegacion';
import {
  APARIENCIA_INICIAL,
  elegirGenero,
  esNombreValido,
  LIMITE_NOMBRE,
  nombreParaEditar,
  normalizarNombre,
  OPCIONES_APARIENCIA,
  personalizar,
  type Apariencia,
} from '../domain/perfil';
import { ANCHO, ALTO, FUENTE, PALETA } from './estilo';
import type { Partida } from '../partida';
import { PAGINAS_PROLOGO } from '../contenido/prologo';
import { cargarArte, type ClaveArte } from './recursos';
import { AprendizVisual, cargarAprendiz, TONO_OJOS, TONO_PELO, TONO_PIEL } from './ui/AprendizVisual';
import { Boton, estiloTexto, panel, sonar } from './ui/base';
import { cajaCentrada, forma } from './ui/forma';

type Rasgo = 'piel' | 'peinado' | 'colorPelo' | 'colorOjos';

const FILAS: { rasgo: Rasgo; etiqueta: string }[] = [
  { rasgo: 'piel', etiqueta: 'Piel' },
  { rasgo: 'peinado', etiqueta: 'Peinado' },
  { rasgo: 'colorPelo', etiqueta: 'Pelo' },
  { rasgo: 'colorOjos', etiqueta: 'Ojos' },
];

/** Color de cada muestra; el peinado se muestra con su dibujo sobre un fondo neutro. */
const TONOS_RASGO: Partial<Record<Rasgo, Record<string, number>>> = {
  piel: TONO_PIEL,
  colorPelo: TONO_PELO,
  colorOjos: TONO_OJOS,
};

const RADIO = 58;
const X_FILAS = 960;
const PASO = 150;

/** Personalización del Aprendiz: primero el Género, luego nombre y Apariencia con vista previa en vivo. */
export class EscenaPersonalizacion extends Phaser.Scene {
  private apariencia: Apariencia = APARIENCIA_INICIAL;
  private nombre = '';
  private despues: Destino = siguiente(undefined);
  /** Volver a personalizar un Perfil ya creado (el Espejo): sin paso de Género y con salida sin cambios. */
  private retoque = false;
  private vista?: AprendizVisual;
  private readonly minis = new Map<string, AprendizVisual>();
  private campo?: HTMLInputElement;
  private confirmar?: Boton;
  private readonly peinados: Phaser.GameObjects.Image[] = [];
  private readonly marcas: Partial<Record<Rasgo | 'genero', Phaser.GameObjects.Image>> = {};
  private readonly posiciones: Partial<Record<Rasgo | 'genero', Map<string, { x: number; y: number }>>> = {};

  constructor() {
    super('Personalizacion');
  }

  init(datos: DatosPersonalizacion): void {
    this.despues = siguiente(datos.despues);
  }

  preload(): void {
    cargarArte(this, ['fondoArchipielago']);
    cargarAprendiz(this);
  }

  create(): void {
    this.vista = undefined;
    this.minis.clear();
    this.peinados.length = 0;
    for (const k of Object.keys(this.marcas)) delete this.marcas[k as Rasgo];
    const { aprendiz } = this.registry.get('partida') as Partida;
    this.apariencia = { ...aprendiz.apariencia };
    this.retoque = !aprendiz.porPersonalizar;
    this.nombre = nombreParaEditar(aprendiz);
    this.add.image(ANCHO / 2, ALTO / 2, 'fondoArchipielago').setDisplaySize(ANCHO, ALTO);
    this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, PALETA.nocheProfunda, 0.6);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.quitarCampo());
    if (this.retoque) this.pasoApariencia();
    else {
      this.pasoGenero();
      // El Prólogo viene después: su arte se descarga mientras se personaliza.
      cargarArte(this, [...PAGINAS_PROLOGO.map((p) => p.arte as ClaveArte), 'bicicleta']);
      this.load.start();
    }
  }

  /** Primera elección: dos botones grandes con el Aprendiz de cada Género, sin texto. */
  private pasoGenero(): void {
    const capa = this.add.container(0, 0);
    capa.add(this.add.text(ANCHO / 2, 110, '¿Quién entra al Club?', estiloTexto(80, '#ffd45e')).setOrigin(0.5));
    OPCIONES_APARIENCIA.genero.forEach((genero, i) => {
      const x = ANCHO / 2 + (i === 0 ? -380 : 380);
      const boton = this.add.container(x, 600);
      boton.add(panel(this, 0, 0, 600, 780, i === 0 ? 0x5a2a7e : 0x2a3a7e));
      boton.add(new AprendizVisual(this, 0, 360, elegirGenero(this.apariencia, genero), 680));
      boton.setSize(600, 780).setInteractive({ useHandCursor: true });
      boton.on('pointerdown', () => {
        sonar(this, 'tecla');
        this.tweens.add({ targets: boton, scale: 0.94, duration: 80, yoyo: true });
        this.time.delayedCall(180, () => {
          capa.destroy();
          this.apariencia = elegirGenero(this.apariencia, genero);
          this.pasoApariencia();
        });
      });
      capa.add(boton);
    });
  }

  private pasoApariencia(): void {
    panel(this, 400, 560, 640, 940, 0x2a1a5e);
    this.redibujarVista();

    // Género (se puede cambiar hasta confirmar) y nombre.
    this.posiciones.genero = new Map();
    OPCIONES_APARIENCIA.genero.forEach((genero, i) => {
      const x = X_FILAS + i * 190;
      const fondo = this.add.circle(x, 130, 82, 0x4b2f8f).setStrokeStyle(6, PALETA.contornoHex);
      const mini = new AprendizVisual(this, x, 230, elegirGenero(this.apariencia, genero), 230);
      this.minis.set(genero, mini);
      const mascara = this.make.graphics({}, false).fillCircle(x, 130, 78);
      mini.setMask(mascara.createGeometryMask());
      fondo.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        if (this.apariencia.genero === genero) return;
        sonar(this, 'tecla');
        this.apariencia = elegirGenero(this.apariencia, genero);
        this.actualizar();
      });
      this.posiciones.genero!.set(genero, { x, y: 130 });
    });
    this.crearCampoNombre();

    FILAS.forEach(({ rasgo, etiqueta }, fila) => {
      const y = 330 + fila * 165;
      this.add.text(X_FILAS - 100, y, etiqueta, estiloTexto(40)).setOrigin(1, 0.5);
      const mapa = new Map<string, { x: number; y: number }>();
      (OPCIONES_APARIENCIA[rasgo] as readonly string[]).forEach((opcion, i) => {
        const x = X_FILAS + i * PASO;
        mapa.set(opcion, { x, y });
        this.muestra(rasgo, opcion, x, y).on('pointerdown', () => {
          sonar(this, 'tecla');
          this.apariencia = { ...this.apariencia, [rasgo]: opcion };
          this.actualizar();
        });
      });
      this.posiciones[rasgo] = mapa;
    });

    this.confirmar = new Boton(this, ANCHO - 250, ALTO - 95, {
      ancho: 400,
      alto: 130,
      texto: '¡Listo! ✨',
      tamano: 60,
      color: 0x3aa05a,
      alPulsar: () => this.terminar(),
    });
    if (this.retoque) {
      new Boton(this, ANCHO - 640, ALTO - 95, {
        ancho: 300, alto: 110, texto: '← Volver', tamano: 44, color: 0xe08a1e,
        alPulsar: () => irA(this, this.despues),
      });
    }
    this.actualizar();
  }

  private muestra(rasgo: Rasgo, opcion: string, x: number, y: number): Phaser.GameObjects.Arc {
    const relleno = (TONOS_RASGO[rasgo] as Record<string, number> | undefined)?.[opcion] ?? 0x4b2f8f;
    const circulo = this.add.circle(x, y, RADIO, relleno).setStrokeStyle(6, PALETA.contornoHex);
    if (rasgo === 'peinado') {
      const img = this.add.image(x, y, `aprendiz-pelo-${opcion}`).setTint(TONO_PELO[this.apariencia.colorPelo]);
      img.setScale((RADIO * 1.6) / Math.max(img.width, img.height));
      this.peinados.push(img);
    }
    return circulo.setInteractive({ useHandCursor: true });
  }

  private actualizar(): void {
    this.redibujarVista();
    for (const [genero, mini] of this.minis) mini.aplicar({ ...this.apariencia, genero: genero as Apariencia['genero'] });
    for (const img of this.peinados) img.setTint(TONO_PELO[this.apariencia.colorPelo]);
    for (const rasgo of ['genero', ...FILAS.map((f) => f.rasgo)] as const) {
      const pos = this.posiciones[rasgo]?.get(this.apariencia[rasgo]);
      if (!pos) continue;
      const radio = rasgo === 'genero' ? 92 : RADIO + 12;
      const marca = (this.marcas[rasgo] ??= forma(this, 0, 0, `marca:${radio}`, cajaCentrada(radio * 2, radio * 2), (g) => {
        g.lineStyle(10, PALETA.luzCalida, 1).strokeCircle(0, 0, radio);
      }));
      marca.setPosition(pos.x, pos.y);
    }
    this.confirmar?.habilitar(esNombreValido(this.nombre));
  }

  private redibujarVista(): void {
    if (this.vista) this.vista.aplicar(this.apariencia);
    else this.vista = new AprendizVisual(this, 400, 990, this.apariencia, 820, (this.registry.get('partida') as Partida).accesoriosEquipados);
  }

  /** Campo HTML sobre el lienzo para usar el teclado del dispositivo. */
  private crearCampoNombre(): void {
    this.add.text(X_FILAS + 300, 130, '✏️', estiloTexto(56)).setOrigin(0.5);
    const campo = document.createElement('input');
    campo.type = 'text';
    campo.maxLength = LIMITE_NOMBRE;
    campo.value = this.nombre;
    campo.placeholder = 'Tu nombre';
    campo.autocomplete = 'off';
    campo.setAttribute('aria-label', 'Tu nombre');
    Object.assign(campo.style, {
      position: 'fixed',
      fontFamily: FUENTE,
      fontWeight: '800',
      color: PALETA.texto,
      background: '#2a1a5e',
      border: `4px solid #ffd45e`,
      borderRadius: '24px',
      padding: '0 0.5em',
      boxSizing: 'border-box',
      outline: 'none',
      zIndex: '10',
    } satisfies Partial<CSSStyleDeclaration>);
    campo.addEventListener('input', () => {
      this.nombre = normalizarNombre(campo.value);
      this.confirmar?.habilitar(esNombreValido(this.nombre));
    });
    campo.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') campo.blur();
    });
    document.body.appendChild(campo);
    this.campo = campo;
    const colocar = () => this.colocarCampo(X_FILAS + 360, 75, 560, 110);
    colocar();
    this.scale.on(Phaser.Scale.Events.RESIZE, colocar);
    window.addEventListener('resize', colocar);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, colocar);
      window.removeEventListener('resize', colocar);
    });
  }

  private colocarCampo(x: number, y: number, ancho: number, alto: number): void {
    if (!this.campo) return;
    const r = this.game.canvas.getBoundingClientRect();
    const k = r.width / ANCHO;
    Object.assign(this.campo.style, {
      left: `${r.left + x * k}px`,
      top: `${r.top + y * k}px`,
      width: `${ancho * k}px`,
      height: `${alto * k}px`,
      fontSize: `${alto * k * 0.5}px`,
    });
  }

  private quitarCampo(): void {
    this.campo?.remove();
    this.campo = undefined;
  }

  private terminar(): void {
    if (!esNombreValido(this.nombre)) return;
    const partida = this.registry.get('partida') as Partida;
    partida.guardar(personalizar(partida.perfil, this.nombre, this.apariencia));
    sonar(this, 'acierto');
    this.quitarCampo();
    const saludo = this.retoque ? `¡Qué bien te ves, ${this.nombre}!` : `¡Te damos la bienvenida, ${this.nombre}!`;
    this.add.text(ANCHO / 2 + 200, ALTO / 2, saludo, estiloTexto(90, '#ffd45e')).setOrigin(0.5).setDepth(5);
    this.time.delayedCall(1200, () => irA(this, this.despues));
  }
}
