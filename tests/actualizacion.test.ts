import { describe, expect, it, vi } from 'vitest';
import { crearAvisoVersion } from '../src/actualizacion';

describe('Aviso de nueva versión', () => {
  it('sin versión nueva no avisa ni aplica nada', () => {
    const aplicar = vi.fn();
    const aviso = crearAvisoVersion(aplicar);
    expect(aviso.hayNueva()).toBe(false);
    expect(aplicar).not.toHaveBeenCalled();
  });

  it('durante el arranque aplica la versión nueva sin preguntar', () => {
    const aplicar = vi.fn();
    const aviso = crearAvisoVersion(aplicar);
    aviso.versionLista();
    expect(aplicar).toHaveBeenCalledOnce();
  });

  it('con el juego en marcha solo avisa a quien escucha y aplica al tocar', () => {
    const aplicar = vi.fn();
    const aviso = crearAvisoVersion(aplicar);
    aviso.arranqueTerminado();
    const oyente = vi.fn();
    aviso.alHaberNueva(oyente);
    aviso.versionLista();
    expect(aplicar).not.toHaveBeenCalled();
    expect(aviso.hayNueva()).toBe(true);
    expect(oyente).toHaveBeenCalledOnce();
    aviso.aplicar();
    expect(aplicar).toHaveBeenCalledOnce();
  });

  it('quien empieza a escuchar con la versión ya lista se entera al momento', () => {
    const aviso = crearAvisoVersion(vi.fn());
    aviso.arranqueTerminado();
    aviso.versionLista();
    const oyente = vi.fn();
    aviso.alHaberNueva(oyente);
    expect(oyente).toHaveBeenCalledOnce();
  });

  it('dejar de escuchar evita avisos a escenas ya cerradas', () => {
    const aviso = crearAvisoVersion(vi.fn());
    aviso.arranqueTerminado();
    const oyente = vi.fn();
    const dejar = aviso.alHaberNueva(oyente);
    dejar();
    aviso.versionLista();
    expect(oyente).not.toHaveBeenCalled();
  });
});
