import Phaser from 'phaser';
import { destinos, irA, siguiente, type DatosMision } from './navegacion';
import { capituloTrasJefe } from '../domain/capitulos';
import type { EventoGrado } from '../domain/grados';
import type { TipoReto } from '../domain/misiones';
import {
  aciertosParaVencer,
  INTENTOS_ANTES_DE_AYUDA,
  iniciarExploracion,
  iniciarJefe,
  iniciarMision,
  iniciarRepaso,
  misionTerminada,
  registrarReto,
  retoActual,
  terminarMision,
  type SesionMision,
} from '../domain/sesion';
import { crearRng, type Rng } from '../mecanicas/azar';
import { ANCHO, ALTO, PALETA } from './estilo';
import type { Partida } from '../partida';
import type { Perfil } from '../domain/perfil';
import { cargarArte, cargarArteIsla, cargarEco, cargarLocuciones, claveArteGrimorio, texturaChispa } from './recursos';
import { locucionesDeIsla } from '../contenido/locuciones';
import type { Isla } from '../contenido';
import type { Estampa } from '../contenido/tipos';
import { siguienteEstampa } from '../domain/rincones';
import { Boton, estiloTexto, panel, sonar } from './ui/base';
import { BotonLeer } from './ui/BotonLeer';
import { CuervoGuia } from './ui/CuervoGuia';
import { cargarCriaturas } from './ui/arteCriaturas';
import { mostrarEclosion } from './ui/Eclosion';
import { Teclado } from './ui/Teclado';
import { presentarRetoDeGrado, type VistaDeReto } from './vistas';
import { EVENTO_RESPONDER, type Evaluacion } from '../mecanicas/contrato';
import { EVENTO_PISTA } from './ui/OperacionVertical';
// PROTOTIPO #100: variantes de Transformación (?variante=A|B|C). NO FUSIONAR.
import { MundoPrototipo, montarSelectorVariantes, TRANSFORMACION_DE_PARADA, transformacionPedida, variantePedida, type Escenario } from './prototipo/transformacionPROTOTIPO';
import { cargarAprendiz } from './ui/AprendizVisual';


const SALUDOS: Record<TipoReto, string[]> = {
  calentamiento: ['¡Calentemos la varita!', 'Empecemos con uno suave.'],
  actual: ['¡Tú puedes con este hechizo!', 'Concéntrate y lanza tu magia.', '¡Otro hechizo más!'],
  sonda: ['¡Un reto de magia mayor! Si no sale, no pasa nada.'],
  repaso: ['¡Repasemos un hechizo de tu Libro!'],
};
const ELOGIOS = ['¡Hechizo perfecto!', '¡Lo has conseguido!', '¡Qué magia tan precisa!', '¡Brillante!'];
const ELOGIOS_CON_PISTA = ['¡Bien hecho! Lo encontraste.', '¡Eso es! Paso a paso.', '¡Muy bien, no te rendiste!'];

const POS_OPERACION = { x: 700, y: 528 } as const;
const ALTURA_PUERTA_JEFE = 165;

/** Escena de Misión: encadena los Retos del plan, guarda tras cada uno y celebra al final. */
export class EscenaMision extends Phaser.Scene {
  private datos!: DatosMision;
  private partida!: Partida;
  private sesion!: SesionMision;
  private rng!: Rng;
  private vista?: VistaDeReto;
  private comprobar?: () => Evaluacion;
  private teclado!: Teclado;
  private cuervo!: CuervoGuia;
  private orbes: Phaser.GameObjects.Container[] = [];
  private intentos = 0;
  private esperandoSeguir = false;
  private esperando = false;
  /** PROTOTIPO #100 */
  private mundo?: MundoPrototipo;
  private velo!: Phaser.GameObjects.Rectangle;

  constructor() {
    super('Mision');
  }

  init(datos: DatosMision): void {
    this.datos = datos;
    this.intentos = 0;
    this.esperandoSeguir = false;
    this.esperando = false;
    this.orbes = [];
    this.vista = undefined;
    this.mundo = undefined;
  }

  private islaDeLaMision(partida: Partida): Isla | undefined {
    const islas = partida.catalogo.grimorios.flatMap((g) => g.islas);
    const id = this.datos.jefe ?? this.datos.repaso ?? this.datos.exploracion;
    return id ? islas.find((i) => i.id === id) : islas.find((i) => i.misiones.some((m) => m.id === this.datos.mision));
  }

  preload(): void {
    cargarArte(this, ['cuervo']);
    const partida = this.registry.get('partida') as Partida;
    const isla = this.islaDeLaMision(partida);
    if (isla) {
      cargarArteIsla(this, isla);
      const estampa = this.datos.exploracion ? siguienteEstampa(partida.perfil.tesoro, isla) : undefined;
      cargarLocuciones(this, [
        ...locucionesDeIsla(partida.catalogo.grimorios.flatMap((g) => g.habilidades), isla),
        ...(estampa ? [estampa.frase] : []),
      ]);
      if (estampa && !this.textures.exists(claveArteGrimorio(estampa.arte))) this.load.image(claveArteGrimorio(estampa.arte), claveArteGrimorio(estampa.arte));
    }
    cargarEco(this);
    cargarCriaturas(this, partida.islas);
    if (variantePedida() && isla) {
      cargarAprendiz(this);
      cargarArteIsla(this, isla, { paradas: true });
      const rincon = isla.rincon?.arte.sellado;
      if (rincon && !this.textures.exists(claveArteGrimorio(rincon))) this.load.image(claveArteGrimorio(rincon), claveArteGrimorio(rincon));
    }
  }

  /** PROTOTIPO #100: qué cambia en el mundo durante esta Misión. */
  private escenarioPrototipo(isla: Isla | undefined): Escenario | null {
    if (!isla) return null;
    const imagen = (archivo: string) => () => this.add.image(0, 0, claveArteGrimorio(archivo));
    const pasos = this.sesion.plan.retos.length;
    if (this.sesion.tipo === 'jefe') return { crear: imagen(isla.jefe.arte), tipo: 'jefe', pasos: aciertosParaVencer(isla.jefe) };
    if (this.sesion.tipo === 'repaso') return { crear: () => this.add.text(0, 0, '📖', { fontSize: '200px' }), tipo: 'iluminar', pasos };
    if (this.sesion.tipo === 'exploracion') return isla.rincon ? { crear: imagen(isla.rincon.arte.sellado), tipo: 'iluminar', pasos } : null;
    const mision = isla.misiones.find((m) => m.id === this.datos.mision);
    const parada = isla.paradas.find((p) => p.id === mision?.parada);
    return parada ? { crear: imagen(parada.arte), tipo: transformacionPedida() ?? TRANSFORMACION_DE_PARADA[parada.id] ?? 'iluminar', pasos } : null;
  }

  create(): void {
    this.partida = this.registry.get('partida') as Partida;
    const isla = this.islaDeLaMision(this.partida);
    if (isla) this.add.image(ANCHO / 2, ALTO / 2, claveArteGrimorio(isla.tema.fondo)).setDisplaySize(ANCHO, ALTO).setDepth(-10);
    this.velo = this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, 0x0b0620, 0.55);
    this.cuervo = new CuervoGuia(this, 150, ALTO + 22);

    this.rng = crearRng(Date.now() >>> 0);
    const { catalogo, perfil } = this.partida;
    const iniciar = (perfil: Perfil) => this.datos.jefe
      ? iniciarJefe(catalogo, perfil, this.datos.jefe, this.rng)
      : this.datos.repaso
        ? iniciarRepaso(catalogo, perfil, this.datos.repaso, this.rng)
        : this.datos.exploracion
          ? iniciarExploracion(catalogo, perfil, this.datos.exploracion, this.rng)
          : iniciarMision(catalogo, perfil, this.datos.mision ?? '', this.rng);
    let inicio = iniciar(perfil);
    // PROTOTIPO #100: con ?variante se puede abrir cualquier Misión (como si todo estuviera Dominado) y no se guarda nada.
    if (!inicio.ok && variantePedida()) {
      const todo = Object.fromEntries(catalogo.grimorios.flatMap((g) => g.habilidades).map((h) => [h.id, { ...perfil.habilidades[h.id], dominada: true }]));
      inicio = iniciar({ ...perfil, habilidades: todo });
    }
    if (!inicio.ok) {
      this.cuervo.decir(`Esta Misión aún no está lista: ${inicio.motivo}.`, null);
      new Boton(this, ANCHO / 2, ALTO / 2, { ancho: 420, alto: 130, texto: 'Volver', alPulsar: () => this.volver() });
      return;
    }
    this.sesion = inicio.sesion;
    const variante = variantePedida();
    const escenario = variante && this.escenarioPrototipo(isla);
    if (variante) montarSelectorVariantes(variante);
    if (variante && escenario) {
      this.mundo = new MundoPrototipo(this, {
        variante, escenario, apariencia: this.partida.aprendiz.apariencia, equipados: this.partida.accesoriosEquipados,
        cuervo: this.cuervo, velo: this.velo,
      });
    }

    this.add.text(60, 50, this.sesion.mision.nombre, estiloTexto(52, '#ffd45e')).setOrigin(0, 0.5);
    const subtitulo =
      this.sesion.tipo === 'exploracion' ? 'Rincón Secreto' : this.sesion.tipo === 'repaso' ? 'Hechizos de tu Libro' : this.sesion.tipo === 'jefe' ? 'Combate de hechizos' : this.sesion.habilidad.nombre;
    this.add.text(60, 108, subtitulo, estiloTexto(34)).setOrigin(0, 0.5).setAlpha(0.85);
    if (this.sesion.tipo === 'jefe') this.presentarJefe();
    this.crearOrbes();
    this.add.text(ANCHO - 60, 50, '✕', estiloTexto(60)).setOrigin(1, 0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.volver());

    this.teclado = new Teclado(this, 1560, 470, {
      cifra: (n) => !this.esperando && this.vista?.cifra(n),
      borrar: () => !this.esperando && this.vista?.borrar(),
      lanzar: () => this.lanzar(),
    });
    this.teclado.on('limpiar', () => !this.esperando && this.vista?.limpiar());
    this.siguienteReto();
  }

  private presentarJefe(): void {
    const jefe = this.sesion.isla!.jefe;
    if (this.mundo) {
      this.time.delayedCall(400, () => this.cuervo.decir(`¡${jefe.nombre} te reta! Resuelve ${aciertosParaVencer(jefe)} a la primera para vencerlo.`, null));
      return;
    }
    const puerta = this.add.image(1180, 1000, claveArteGrimorio(jefe.arte)).setOrigin(0.5, 1).setAlpha(0.9).setDepth(0);
    puerta.setScale(ALTURA_PUERTA_JEFE / puerta.height);
    this.tweens.add({ targets: puerta, alpha: 0.6, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.time.delayedCall(400, () =>
      this.cuervo.decir(`¡${jefe.nombre} te reta! Resuelve ${aciertosParaVencer(jefe)} a la primera para vencerlo.`, null),
    );
  }

  private crearOrbes(): void {
    const n = this.sesion.plan.retos.length;
    this.sesion.plan.retos.forEach((reto, i) => {
      const x = ANCHO / 2 + (n > 5 ? 380 : 140) + (i - (n - 1) / 2) * 110;
      const fondo = this.add.circle(0, 0, 36, PALETA.contornoHex).setStrokeStyle(6, PALETA.luzCalida, 0.5);
      const icono = this.add.text(0, -2, reto.tipo === 'sonda' ? '✦' : '', estiloTexto(40, '#ffd45e')).setOrigin(0.5);
      this.orbes.push(this.add.container(x, 60, [fondo, icono]));
    });
  }

  private pintarOrbe(i: number, estado: 'actual' | 'primera' | 'ayuda'): void {
    const orbe = this.orbes[i];
    if (!orbe) return;
    const [fondo, icono] = orbe.list as [Phaser.GameObjects.Arc, Phaser.GameObjects.Text];
    if (estado === 'actual') {
      fondo.setStrokeStyle(8, PALETA.luzCalida, 1);
      this.tweens.add({ targets: orbe, scale: 1.15, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      return;
    }
    this.tweens.killTweensOf(orbe);
    orbe.setScale(1);
    fondo.setFillStyle(estado === 'primera' ? 0xe0a21e : 0x6b5fa0).setStrokeStyle(6, PALETA.luzCalida, 1);
    icono.setText('★').setColor(estado === 'primera' ? '#fff6dc' : '#d8d0ff');
    this.tweens.add({ targets: orbe, scale: { from: 1.6, to: 1 }, duration: 400, ease: 'Back.out' });
  }

  private siguienteReto(): void {
    this.vista?.destroy();
    this.vista = undefined;
    this.intentos = 0;
    this.esperandoSeguir = false;
    this.esperando = false;
    this.teclado.textoLanzar('¡Lanzar! ✨');

    const reto = retoActual(this.sesion);
    if (!reto && this.mundo) this.teclado.setVisible(false);
    if (!reto) return this.mundo ? void this.time.delayedCall(1800, () => this.finalizar()) : this.finalizar();
    const habilidad = this.partida.catalogo.habilidad(reto.habilidad)!;
    const grado = habilidad.grados[reto.grado - 1] ?? habilidad.grados[habilidad.grados.length - 1]!;
    const ajuste = this.mundo?.ajusteReto ?? { dx: 0, dy: 0, escala: 1, alpha: 1 };
    const presentado = presentarRetoDeGrado(this, POS_OPERACION.x + ajuste.dx, POS_OPERACION.y + ajuste.dy, grado, this.rng);
    this.vista = presentado.vista;
    this.comprobar = presentado.comprobar;
    this.vista.on(EVENTO_PISTA, (texto: string) => this.cuervo.decir(texto));
    this.vista.on(EVENTO_RESPONDER, () => this.lanzar());
    this.teclado.setVisible(this.vista.entrada !== 'toque');
    this.teclado.soloLanzar(false);
    this.vista.setScale(0.85).setAlpha(0);
    this.tweens.add({ targets: this.vista, scale: ajuste.escala, alpha: ajuste.alpha, duration: 350, ease: 'Back.out' });
    this.pintarOrbe(this.sesion.indice, 'actual');
    if (!(this.sesion.tipo === 'jefe' && this.sesion.indice === 0)) this.cuervo.decir(Phaser.Utils.Array.GetRandom(SALUDOS[reto.tipo]), null);
  }

  private lanzar(): void {
    if (!this.vista || this.esperando) return;
    if (this.esperandoSeguir) {
      if (this.mundo) {
        this.esperando = true;
        this.mundo.lanzar(false, () => this.time.delayedCall(500, () => this.completarReto(false)));
        return;
      }
      return this.completarReto(false);
    }

    const evaluacion = this.comprobar!();
    if (evaluacion.parcial) return;
    if (evaluacion.correcta) {
      const aLaPrimera = this.intentos === 0;
      this.cuervo.decir(Phaser.Utils.Array.GetRandom(aLaPrimera ? ELOGIOS : ELOGIOS_CON_PISTA), 'acierto');
      this.celebrar();
      this.esperando = true;
      this.mundo?.lanzar(this.sesion.tipo === 'jefe' ? aLaPrimera : true);
      this.time.delayedCall(1300, () => this.completarReto(aLaPrimera));
      return;
    }
    this.intentos += 1;
    this.mundo?.fallo();
    if (this.intentos >= INTENTOS_ANTES_DE_AYUDA) {
      this.vista.mostrarSolucion();
      this.cuervo.decir('Mira, te enseño cómo se hace. ¡La próxima vez será tuya!');
      this.esperandoSeguir = true;
      this.teclado.setVisible(true);
      if (this.vista.entrada === 'toque') this.teclado.soloLanzar(true);
      this.teclado.textoLanzar('Seguir ➜', 0x3f8a6b);
      return;
    }
    this.cuervo.decir(evaluacion.pista ?? '¡Casi! Prueba otra vez.');
  }

  private completarReto(aLaPrimera: boolean): void {
    this.esperando = true;
    const indice = this.sesion.indice;
    const r = registrarReto(this.partida.catalogo, this.partida.perfil, this.sesion, aLaPrimera);
    this.sesion = r.sesion;
    this.guardarPerfil(r.perfil);
    this.pintarOrbe(indice, aLaPrimera ? 'primera' : 'ayuda');
    if (r.evento.tipo !== 'ninguno') {
      this.anunciar(r.evento);
      this.time.delayedCall(2600, () => this.siguienteReto());
    } else {
      this.siguienteReto();
    }
  }

  private anunciar(evento: EventoGrado): void {
    const nombre = this.sesion.habilidad.nombre;
    const texto =
      evento.tipo === 'dominada'
        ? `¡Has dominado el ${nombre}! Ya está en tu Libro de Hechizos.`
        : evento.tipo === 'subida'
          ? `¡Tu ${nombre} sube a Grado ${evento.a}!`
          : '';
    this.cuervo.decir(texto, 'acierto');
    const cartel = this.add.text(ANCHO / 2, ALTO / 2, evento.tipo === 'dominada' ? '¡Dominado!' : `¡Grado ${evento.tipo === 'subida' ? evento.a : ''}!`, estiloTexto(160, '#ffd45e')).setOrigin(0.5).setDepth(10);
    this.tweens.add({ targets: cartel, scale: { from: 0.2, to: 1 }, duration: 500, ease: 'Back.out' });
    this.tweens.add({ targets: cartel, alpha: 0, y: cartel.y - 80, delay: 1800, duration: 600, onComplete: () => cartel.destroy() });
    this.celebrar(ANCHO / 2, ALTO / 2, 160);
    if (evento.tipo === 'dominada') this.guardarEnLibro(nombre);
  }

  /** La Habilidad Dominada vuela como una página hacia el Libro de Hechizos. */
  private guardarEnLibro(nombre: string): void {
    const pagina = this.add.container(ANCHO / 2, ALTO / 2 + 140).setDepth(11);
    pagina.add(panel(this, 0, 0, 520, 130, 0x6b3fa0));
    pagina.add(this.add.text(0, 0, `✦ ${nombre}`, estiloTexto(48, '#ffd45e')).setOrigin(0.5));
    const libro = this.add.text(ANCHO - 120, ALTO - 140, '📖', { fontSize: '120px' }).setOrigin(0.5).setDepth(11).setScale(0);
    this.tweens.add({ targets: libro, scale: 1, duration: 400, ease: 'Back.out' });
    this.tweens.add({
      targets: pagina, x: libro.x, y: libro.y, scale: 0.1, angle: 20, delay: 900, duration: 900, ease: 'Cubic.in',
      onComplete: () => {
        pagina.destroy();
        sonar(this, 'estrella');
        this.tweens.add({ targets: libro, scale: 1.3, duration: 150, yoyo: true, onComplete: () => this.tweens.add({ targets: libro, alpha: 0, delay: 500, duration: 400 }) });
      },
    });
  }

  private celebrar(x: number = POS_OPERACION.x, y: number = POS_OPERACION.y + 200, cantidad = 70): void {
    const emisor = this.add.particles(x, y, texturaChispa(this), {
      speed: { min: 300, max: 900 }, angle: { min: 200, max: 340 }, gravityY: 900,
      scale: { start: 1.4, end: 0 }, lifespan: 1200, tint: [0xffd45e, 0xffe9a8, 0xd8ff7a, 0xff9ad5],
      blendMode: Phaser.BlendModes.ADD, emitting: false,
    }).setDepth(9);
    emisor.explode(cantidad);
    this.time.delayedCall(1500, () => emisor.destroy());
  }

  private finalizar(): void {
    if (!misionTerminada(this.sesion)) return;
    const { perfil, recompensa, accesorio, nacida, estampa, coleccionCompleta } = terminarMision(this.partida.perfil, this.sesion, {
      catalogo: this.partida.catalogo,
      rng: this.rng,
    });
    this.guardarPerfil(perfil);
    this.teclado.setVisible(false);
    const esJefe = this.sesion.tipo === 'jefe';
    const nombreAccesorio = accesorio && this.partida.catalogo.grimorios.flatMap((g) => g.accesorios).find((a) => a.id === accesorio)?.nombre;
    this.cuervo.decir(
      nombreAccesorio
        ? `¡Lo has vencido! Has ganado: ${nombreAccesorio}.`
        : esJefe
          ? `¡Qué valiente! ${this.sesion.isla?.jefe.nombre} te espera para otra ronda cuando quieras.`
          : this.sesion.tipo === 'exploracion'
            ? estampa
              ? '¡Exploración completada! Has encontrado una Estampa nueva.'
              : '¡Exploración completada! Ya tienes todas las Estampas de este Rincón.'
            : '¡Misión completada! Mira todo lo que has ganado.',
      'acierto',
    );

    const cx = ANCHO / 2 + 440;
    const cy = ALTO / 2 - 20;
    const contenido = this.add.container(cx, cy).setDepth(5);
    contenido.add(panel(this, 0, 0, 820, 720));
    const titulo = nombreAccesorio
      ? '¡Jefe vencido!'
      : esJefe
        ? '¡Buen combate!'
        : this.sesion.tipo === 'repaso'
          ? '¡Repaso completado!'
          : this.sesion.tipo === 'exploracion'
            ? '¡Exploración completada!'
            : '¡Misión completada!';
    contenido.add(this.add.text(0, -270, titulo, estiloTexto(80, '#ffd45e')).setOrigin(0.5));
    const total = this.sesion.plan.retos.length;
    const filas = [
      `★ ${this.sesion.aciertos} de ${total} a la primera`,
      `+${recompensa.xp} XP`,
      recompensa.azules ? `+${recompensa.azules} Estrellas Azules` : recompensa.rojas ? `+${recompensa.rojas} Estrellas Rojas` : '',
      nombreAccesorio ? `🎁 ${nombreAccesorio}` : '',
      coleccionCompleta ? '¡Colección completa!' : '',
    ].filter(Boolean);
    filas.forEach((f, i) => {
      const t = this.add.text(0, -150 + i * 85, f, estiloTexto(f.startsWith('🎁') ? 52 : 56, f.startsWith('🎁') || f === '¡Colección completa!' ? '#ffd45e' : PALETA.texto)).setOrigin(0.5).setAlpha(0);
      contenido.add(t);
      this.tweens.add({ targets: t, alpha: 1, x: { from: -60, to: 0 }, delay: 300 + i * 350, duration: 350, ease: 'Back.out', onStart: () => sonar(this, 'estrella') });
    });
    const isla = this.sesion.isla;
    if (isla && capituloTrasJefe(perfil.tesoro, isla, accesorio)) {
      // La primera victoria sobre el Jefe sigue con su Capítulo y luego vuelve a la Isla.
      let iniciado = false;
      const escuchar = (): void => {
        if (iniciado) return;
        iniciado = true;
        irA(this, destinos.capitulo(isla.id, destinos.isla(isla.id)));
      };
      contenido.add(new Boton(this, 0, 250, { ancho: 480, alto: 130, texto: 'Continuar ▶', tamano: 56, color: 0xe08a1e, alPulsar: escuchar }));
      this.time.delayedCall(6000, escuchar);
    } else {
      contenido.add(new Boton(this, -190, 250, { ancho: 340, alto: 130, texto: 'Otra vez', tamano: 56, color: 0x4b2f8f, alPulsar: () => this.scene.restart(this.datos) }));
      contenido.add(new Boton(this, 190, 250, { ancho: 340, alto: 130, texto: 'Volver', tamano: 56, color: 0xe08a1e, alPulsar: () => this.volver() }));
    }
    contenido.setScale(0.6).setAlpha(0);
    this.tweens.add({ targets: contenido, scale: 1, alpha: 1, duration: 450, ease: 'Back.out' });
    this.celebrar(cx, cy, 120);
    if (nacida) this.time.delayedCall(2200, () => this.eclosionar(nacida));
    if (estampa) this.time.delayedCall(1600, () => this.revelarEstampa(estampa));
  }

  /** La Estampa ganada aparece sobre el resumen y el Eco del Mago narra su frase; un toque la cierra. */
  private revelarEstampa(estampa: Estampa): void {
    const capa = this.add.container(0, 0).setDepth(20);
    const velo = this.add.rectangle(ANCHO / 2, ALTO / 2, ANCHO, ALTO, 0x0b0620, 0.75).setInteractive();
    capa.add(velo);
    const tarjeta = this.add.container(ANCHO / 2, ALTO / 2);
    capa.add(tarjeta);
    tarjeta.add(panel(this, 0, 0, 760, 900, 0x6b3fa0));
    tarjeta.add(this.add.text(-60, -380, '¡Estampa nueva!', estiloTexto(60, '#ffd45e')).setOrigin(0.5));
    const clave = claveArteGrimorio(estampa.arte);
    if (this.textures.exists(clave)) {
      const img = this.add.image(0, -40, clave);
      img.setScale(Math.min(600 / img.width, 520 / img.height));
      tarjeta.add(img);
    } else {
      tarjeta.add(this.add.text(0, -40, '🖼️', { fontSize: '260px' }).setOrigin(0.5));
    }
    tarjeta.add(this.add.text(0, 300, estampa.frase.texto, { ...estiloTexto(40), wordWrap: { width: 600 }, align: 'center' }).setOrigin(0.5));
    const leer = new BotonLeer(this, 290, -380, estampa.frase.texto);
    tarjeta.add(leer);
    tarjeta.add(new Boton(this, 0, 400, { ancho: 320, alto: 110, texto: '¡Genial!', tamano: 52, color: 0xe08a1e, alPulsar: () => capa.destroy() }));
    tarjeta.setScale(0.2).setAlpha(0);
    sonar(this, 'estrella');
    this.tweens.add({ targets: tarjeta, scale: 1, alpha: 1, duration: 600, ease: 'Back.out', onComplete: () => leer.leer() });
    this.celebrar(ANCHO / 2, ALTO / 2, 140);
  }

  /** El Huevo acaba de eclosionar: se muestra antes de volver a la Isla. */
  private eclosionar(id: string): void {
    const isla = this.partida.islas.find((i) => i.criaturas?.some((c) => c.id === id));
    const criatura = isla?.criaturas?.find((c) => c.id === id);
    if (!isla || !criatura) return;
    mostrarEclosion(this, isla.id, criatura, () => {
      this.cuervo.decir(`¡Ha nacido ${criatura.nombre}! Ya te acompaña en tus viajes.`, 'acierto');
    });
  }

  /** PROTOTIPO #100: en modo variante no se toca el Perfil guardado. */
  private guardarPerfil(perfil: Perfil): void {
    if (!variantePedida()) this.partida.guardar(perfil);
  }

  private volver(): void {
    irA(this, siguiente(this.datos.volver));
  }
}
