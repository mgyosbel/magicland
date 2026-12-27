import { MAXIMO_PERFILES, NOMBRE_PROVISIONAL, nombreVisible } from '../domain/perfil';
import type { Partida } from '../partida';
import { exportar, importar } from '../persistencia';
import { recordarPerfilActivo } from './perfiles';
import { preguntaPuerta, respuestaCorrecta } from './puerta';
import { resumirProgreso, type ResumenHabilidad } from './resumen';

const CSS = `
.familia{position:fixed;inset:0;z-index:1000;background:rgba(10,5,28,.94);color:#f4ecff;
  font:600 20px/1.45 "Baloo 2","Trebuchet MS",sans-serif;display:flex;justify-content:center;overflow:auto}
.familia *{box-sizing:border-box;font-family:inherit}
.familia .caja{width:min(1100px,100%);margin:24px;padding:28px 36px;background:#120a2e;border:3px solid #3d2a78;
  border-radius:24px;box-shadow:0 0 40px rgba(255,212,94,.15);align-self:flex-start}
.familia h1{margin:0;color:#ffd45e;font-size:34px;font-weight:800}
.familia h2{color:#ffd45e;font-size:26px;margin:22px 0 10px}
.familia .cabecera{display:flex;justify-content:space-between;align-items:center;gap:16px}
.familia button,.familia .boton{background:#ffd45e;color:#120a2e;border:0;border-radius:14px;padding:10px 20px;
  font-size:20px;font-weight:800;cursor:pointer}
.familia button.secundario,.familia .boton.secundario{background:#2a1c5c;color:#f4ecff;border:2px solid #4c3a8f}
.familia button:disabled{opacity:.45;cursor:default}
.familia .pestanas{display:flex;gap:10px;margin:20px 0 4px;flex-wrap:wrap}
.familia .pestanas button{background:#2a1c5c;color:#f4ecff;border:2px solid #4c3a8f}
.familia .pestanas button.activa{background:#ffd45e;color:#120a2e;border-color:#ffd45e}
.familia .tarjeta{background:#1c1242;border:2px solid #34246a;border-radius:16px;padding:14px 18px;margin:10px 0}
.familia .fila{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}
.familia .nombre{font-size:22px;font-weight:800}
.familia .tenue{color:#b9aee0;font-size:18px}
.familia .estado{padding:2px 12px;border-radius:999px;font-size:17px;font-weight:800}
.familia .Dominada{background:#2e7d4f;color:#eafff0}
.familia .En{background:#3b5bb5;color:#eef3ff}
.familia .Sellada{background:#4a3d66;color:#d8cff0}
.familia .reforzar{border-color:#ffd45e;background:#2a1f3d}
.familia .aviso{background:#3a2e12;border:2px solid #ffd45e;border-radius:14px;padding:12px 16px;margin:10px 0}
.familia .error{background:#4a1626;border:2px solid #ff7a8a;border-radius:14px;padding:12px 16px;margin:10px 0}
.familia .ok{background:#163d2a;border:2px solid #6fdc9b;border-radius:14px;padding:12px 16px;margin:10px 0}
.familia ul{margin:6px 0;padding-left:24px}
.familia textarea{width:100%;min-height:180px;background:#0b0620;color:#f4ecff;border:2px solid #4c3a8f;border-radius:12px;
  padding:12px;font:16px/1.4 ui-monospace,monospace}
.familia input[type=text],.familia input[inputmode]{background:#0b0620;color:#fff;border:2px solid #4c3a8f;border-radius:12px;
  padding:8px 14px;font-size:32px;width:160px;text-align:center}
.familia .puerta{text-align:center;padding:30px 0}
.familia .puerta .op{font-size:72px;font-weight:800;color:#ffd45e;margin:10px 0}
.familia .interruptor{display:flex;align-items:center;gap:10px;font-size:20px;cursor:pointer}
.familia .interruptor input{width:28px;height:28px;accent-color:#ffd45e}
.familia input[type=file]{font-size:18px;color:#b9aee0}
.familia input[type=file]::file-selector-button{background:#2a1c5c;color:#f4ecff;border:2px solid #4c3a8f;border-radius:12px;padding:8px 16px;margin-right:12px;font:800 18px "Baloo 2",sans-serif;cursor:pointer}
.familia .perfiles{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:18px}
.familia .perfiles select{background:#0b0620;color:#fff;border:2px solid #4c3a8f;border-radius:12px;padding:8px 14px;font-size:22px;font-weight:800}
.familia .perfiles input[type=text]{width:220px;font-size:22px;text-align:left}
.familia button.peligro{background:#4a1626;color:#ffd9de;border:2px solid #ff7a8a}
.familia .acciones{display:flex;gap:12px;flex-wrap:wrap;margin-top:12px}
`;

type Pestana = 'progreso' | 'grimorios' | 'copia';

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> & { clase?: string } = {},
  ...hijos: (Node | string | null | undefined | false)[]
): HTMLElementTagNameMap[K] {
  const { clase, ...resto } = props;
  const e = Object.assign(document.createElement(tag), resto);
  if (clase) e.className = clase;
  for (const h of hijos) if (h) e.append(h);
  return e;
}

function lista(clase: string, titulo: string, items: string[]): HTMLElement | null {
  if (!items.length) return null;
  return el('div', { clase }, el('strong', {}, titulo), el('ul', {}, ...items.map((t) => el('li', {}, t))));
}

function leerArchivo(input: HTMLInputElement): Promise<string | undefined> {
  const f = input.files?.[0];
  return f ? f.text() : Promise.resolve(undefined);
}

/** Abre el Modo Familia sobre el juego. Devuelve una función para cerrarlo. */
/** `alCerrar` recibe true si el Perfil activo cambió (se borró el que se jugaba). */
export function abrirModoFamilia(partida: Partida, alCerrar: (cambioPerfil: boolean) => void): () => void {
  if (!document.getElementById('familia-estilo')) {
    document.head.append(el('style', { id: 'familia-estilo', textContent: CSS }));
  }
  const raiz = el('div', { clase: 'familia' });
  raiz.setAttribute('role', 'dialog');
  const caja = el('div', { clase: 'caja' });
  raiz.append(caja);
  document.body.append(raiz);
  raiz.addEventListener('pointerdown', (e) => e.stopPropagation());
  raiz.addEventListener('keydown', (e) => e.stopPropagation());

  let pestana: Pestana = 'progreso';
  let cerrado = false;
  const restaurarPerfil = recordarPerfilActivo(partida);
  const cerrar = () => {
    if (cerrado) return;
    cerrado = true;
    void restaurarPerfil()
      .catch((e) => {
        console.error('No se pudo volver al Perfil activo', e);
        return true;
      })
      .then((cambioPerfil) => {
        raiz.remove();
        alCerrar(cambioPerfil);
      });
  };
  const botonCerrar = () => el('button', { clase: 'secundario', textContent: 'Volver al juego', onclick: cerrar });

  const puerta = () => {
    const pregunta = preguntaPuerta(Math.random);
    const campo = el('input', { inputMode: 'numeric', autocomplete: 'off' });
    const mensaje = el('div', { clase: 'tenue' }, 'Solo para adultos: resuelve la operación para entrar.');
    const probar = () => {
      if (respuestaCorrecta(pregunta, campo.value)) void panel();
      else {
        mensaje.textContent = 'No es correcto. Vuelve a intentarlo.';
        campo.value = '';
        campo.focus();
      }
    };
    campo.addEventListener('keydown', (e) => e.key === 'Enter' && probar());
    caja.replaceChildren(
      el('div', { clase: 'cabecera' }, el('h1', {}, 'Modo Familia'), botonCerrar()),
      el(
        'div',
        { clase: 'puerta' },
        mensaje,
        el('div', { clase: 'op' }, `${pregunta.texto} =`),
        el('div', { clase: 'acciones', style: 'justify-content:center' } as never, campo, el('button', { textContent: 'Entrar', onclick: probar })),
      ),
    );
    campo.focus();
  };

  const tarjetaHabilidad = (h: ResumenHabilidad, redibujar: () => void): HTMLElement => {
    const precision = h.intentos ? `${h.aciertos} de ${h.intentos} aciertos recientes (${Math.round((100 * h.aciertos) / h.intentos)} %)` : 'Aún sin Retos';
    const marcar =
      h.estado === 'Dominada'
        ? null
        : el('button', {
            clase: 'secundario',
            textContent: 'Marcar como Dominada',
            onclick: () => {
              const ok = confirm(
                `¿Marcar "${h.nombre}" como Dominada?\n\nTambién se marcarán sus Prerrequisitos. No se puede deshacer.`,
              );
              if (!ok) return;
              partida.marcarDominada(h.id);
              redibujar();
            },
          });
    return el(
      'div',
      { clase: `tarjeta${h.reforzar ? ' reforzar' : ''}` },
      el(
        'div',
        { clase: 'fila' },
        el('div', {}, el('span', { clase: 'nombre' }, h.nombre), ' ', el('span', { clase: 'tenue' }, `· ${h.grimorio}`)),
        el('span', { clase: `estado ${h.estado.split(' ')[0]}` }, h.estado),
      ),
      el(
        'div',
        { clase: 'fila' },
        el(
          'div',
          {},
          h.estado === 'Dominada' ? 'Todos los Grados superados' : `Grado ${h.grado} de ${h.totalGrados}: ${h.descripcionGrado}`,
          el('br'),
          el('span', { clase: 'tenue' }, precision),
          h.faltan.length ? el('div', { clase: 'tenue' }, `Se abrirá al dominar: ${h.faltan.join(', ')}`) : null,
        ),
        marcar,
      ),
    );
  };

  const vistaProgreso = (redibujar: () => void): Node[] => {
    const resumen = resumirProgreso(partida.catalogo.grimorios, partida.perfil.habilidades);
    const reforzar = resumen.filter((h) => h.reforzar);
    const t = partida.perfil.tesoro;
    return [
      el('div', { clase: 'tarjeta saldo' }, `${t.xp} XP · ★ ${t.azules} Azules · ★ ${t.rojas} Rojas · ★ ${t.verdes} Verdes · ★ ${t.doradas} Doradas`),
      reforzar.length
        ? el(
            'div',
            { clase: 'aviso' },
            el('strong', {}, 'Temas a Reforzar (sugerencia)'),
            el('div', {}, 'Le está costando un poco. Quizá os apetezca practicar juntas estas Habilidades fuera del juego:'),
            el('ul', {}, ...reforzar.map((h) => el('li', {}, `${h.nombre} — ${h.descripcionGrado}`))),
          )
        : el('div', { clase: 'ok' }, 'Ahora mismo no hay Temas a Reforzar. ¡Todo va bien!'),
      ...resumen.map((h) => tarjetaHabilidad(h, redibujar)),
    ];
  };

  const vistaGrimorios = (redibujar: () => void): Node[] => {
    const mensajes = el('div');
    const texto = el('textarea', { placeholder: 'Pega aquí el JSON del Grimorio…' });
    const archivo = el('input', { type: 'file', accept: '.json,application/json' });
    archivo.addEventListener('change', async () => {
      texto.value = (await leerArchivo(archivo)) ?? texto.value;
    });
    const importarBoton = el('button', {
      textContent: 'Añadir Grimorio',
      onclick: async () => {
        importarBoton.disabled = true;
        const r = await partida.importarGrimorio(texto.value);
        importarBoton.disabled = false;
        if (!r.ok) {
          mensajes.replaceChildren(lista('error', 'No se pudo añadir el Grimorio:', r.errores)!);
          return;
        }
        redibujar();
        tras.replaceChildren(
          el('div', { clase: 'ok' }, `«${r.grimorio.nombre}» se ha añadido y está activo.`),
          lista('aviso', 'Avisos:', r.avisos) ?? '',
        );
      },
    });
    return [
      ...partida.grimoriosCargados().map(({ grimorio, activo, base }) => {
        const casilla = el('input', { type: 'checkbox', checked: activo, disabled: base });
        casilla.addEventListener('change', () => {
          partida.activarGrimorio(grimorio.id, casilla.checked);
          redibujar();
        });
        return el(
          'div',
          { clase: 'tarjeta fila' },
          el(
            'div',
            {},
            el('div', { clase: 'nombre' }, grimorio.nombre),
            el('div', { clase: 'tenue' }, `${grimorio.habilidades.length} Habilidades · ${grimorio.islas.length} Islas · versión ${grimorio.version}${base ? ' · siempre activo' : ''}`),
          ),
          el('label', { clase: 'interruptor' }, casilla, activo ? 'Activo' : 'Inactivo'),
        );
      }),
      el('h2', {}, 'Añadir un Grimorio'),
      el('div', { clase: 'acciones' }, archivo),
      texto,
      el('div', { clase: 'acciones' }, importarBoton),
      mensajes,
    ];
  };
  const tras = el('div');

  const mensajesCopia = el('div');
  const vistaCopia = (): Node[] => {
    const mensajes = mensajesCopia;
    mensajes.replaceChildren();
    const archivo = el('input', { type: 'file', accept: '.json,application/json' });
    const descargar = () => {
      const blob = new Blob([exportar(partida.perfil)], { type: 'application/json' });
      const enlace = el('a', { href: URL.createObjectURL(blob), download: `magicland-${nombreVisible(partida.aprendiz)}-${new Date().toISOString().slice(0, 10)}.json` });
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
    };
    const restaurar = async () => {
      const texto = await leerArchivo(archivo);
      if (!texto) {
        mensajes.replaceChildren(el('div', { clase: 'error' }, 'Elige primero un archivo de copia de seguridad.'));
        return;
      }
      const r = importar(texto);
      if (!r.ok) {
        mensajes.replaceChildren(lista('error', 'El archivo no es una copia válida:', r.errores)!);
        return;
      }
      let resultado = await partida.importarPerfil(r.perfil);
      if (!resultado.ok && resultado.motivo === 'existe') {
        if (
          !confirm(
            `Ya hay un Perfil de esta copia en el dispositivo: «${resultado.existente.nombre}».\n\n¿Reemplazarlo por la copia? Su progreso actual en este dispositivo se sustituirá por el de la copia.`,
          )
        )
          return;
        resultado = await partida.importarPerfil(r.perfil, { reemplazar: true });
      }
      if (!resultado.ok) {
        mensajes.replaceChildren(el('div', { clase: 'error' }, resultado.mensaje));
        return;
      }
      await panel(resultado.perfil.id);
      mensajesCopia.replaceChildren(el('div', { clase: 'ok' }, `Copia de «${resultado.perfil.nombre}» añadida. Ahora ves su progreso.`));
    };
    return [
      el('div', { clase: 'tarjeta' }, el('div', { clase: 'nombre' }, 'Guardar copia'), el('div', { clase: 'tenue' }, `Descarga un archivo con todo el progreso de ${nombreVisible(partida.aprendiz)}.`), el('div', { clase: 'acciones' }, el('button', { textContent: 'Descargar copia', onclick: descargar }))),
      el('div', { clase: 'tarjeta' }, el('div', { clase: 'nombre' }, 'Restaurar copia'), el('div', { clase: 'tenue' }, `Añade el Perfil de un archivo descargado antes (también desde otro dispositivo). Caben hasta ${MAXIMO_PERFILES} Perfiles.`), el('div', { clase: 'acciones' }, archivo, el('button', { textContent: 'Añadir Perfil', onclick: () => void restaurar() }))),
      mensajes,
    ];
  };

  const barraPerfiles = async (): Promise<HTMLElement> => {
    const perfiles = await partida.listarPerfiles();
    const selector = el('select', { 'aria-label': 'Perfil' } as never, ...perfiles.map((p) => el('option', { value: p.id, textContent: p.nombre, selected: p.id === partida.perfil.id })));
    selector.addEventListener('change', () => void panel(selector.value));
    const sinNombre = partida.aprendiz.nombre === NOMBRE_PROVISIONAL;
    const campoNombre = el('input', { type: 'text', value: sinNombre ? '' : partida.aprendiz.nombre, placeholder: 'Sin nombre', maxLength: 20 });
    campoNombre.setAttribute('aria-label', 'Nombre');
    const guardarNombre = async () => {
      await partida.nombrarPerfil(partida.perfil.id, campoNombre.value);
      await panel(partida.perfil.id);
    };
    campoNombre.addEventListener('keydown', (e) => e.key === 'Enter' && void guardarNombre());
    const borrar = async () => {
      const nombre = nombreVisible(partida.aprendiz);
      const ok = confirm(
        `¿Borrar el Perfil «${nombre}»?\n\nSe perderá todo su progreso en este dispositivo: XP, Estrellas, Habilidades, Accesorios y Criaturas. No se puede deshacer.\n\nSi quieres conservarlo, descarga antes una copia de seguridad.`,
      );
      if (!ok) return;
      await partida.borrarPerfil(partida.perfil.id);
      await panel(partida.perfil.id);
    };
    return el(
      'div',
      { clase: 'perfiles' },
      el('strong', {}, 'Perfil:'),
      selector,
      el('span', { clase: 'tenue' }, 'Nombre:'),
      campoNombre,
      el('button', { clase: 'secundario', textContent: 'Guardar nombre', onclick: () => void guardarNombre() }),
      el('button', { clase: 'peligro', textContent: 'Borrar Perfil', onclick: () => void borrar() }),
    );
  };

  const panel = async (perfilId = partida.perfil.id) => {
    await partida.elegirPerfil(perfilId);
    const contenido = el('div');
    const pestanas: [Pestana, string][] = [
      ['progreso', 'Progreso'],
      ['grimorios', 'Grimorios'],
      ['copia', 'Copia de seguridad'],
    ];
    const redibujar = () => {
      contenido.replaceChildren(
        el('h2', {}, pestanas.find(([p]) => p === pestana)![1]),
        ...(pestana === 'progreso' ? vistaProgreso(redibujar) : pestana === 'grimorios' ? vistaGrimorios(redibujar) : vistaCopia()),
        pestana === 'grimorios' ? tras : '',
      );
      barra.querySelectorAll('button').forEach((b, i) => b.classList.toggle('activa', pestanas[i]![0] === pestana));
    };
    const barra = el(
      'div',
      { clase: 'pestanas' },
      ...pestanas.map(([p, t]) =>
        el('button', {
          textContent: t,
          onclick: () => {
            pestana = p;
            tras.replaceChildren();
            redibujar();
          },
        }),
      ),
    );
    caja.replaceChildren(
      el('div', { clase: 'cabecera' }, el('h1', {}, `Modo Familia · ${nombreVisible(partida.aprendiz)}`), botonCerrar()),
      await barraPerfiles(),
      barra,
      contenido,
    );
    redibujar();
  };

  puerta();
  return cerrar;
}
