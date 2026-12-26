"""Recorta una ilustración generada sobre fondo blanco y la guarda como WebP con transparencia.

Uso: python scripts/arte/recortar.py fuente.png destino.webp ANCHOxALTO [--exacto]
  ANCHOxALTO   caja máxima (la figura se encaja manteniendo proporción)
  --exacto     el lienzo final mide exactamente ANCHOxALTO (figura centrada)
  --bolsas     también vuelve transparentes las zonas blancas grandes encerradas
               (no usar con figuras blancas: osos, nieve...)
"""
import sys
from collections import deque

import numpy as np
from PIL import Image

UMBRAL = 40          # distancia máxima al blanco para considerarlo fondo
ANILLO = 3           # px de borde que se suavizan con color-to-alpha
BOLSA_MIN = 400      # px: bolsas blancas encerradas mayores que esto también son fondo


def _casi_blanco(rgb):
    return (255 - rgb.min(axis=2)) <= UMBRAL


def _relleno(mascara_blanca, semillas):
    h, w = mascara_blanca.shape
    fondo = np.zeros((h, w), bool)
    cola = deque(s for s in semillas if mascara_blanca[s])
    for s in cola:
        fondo[s] = True
    while cola:
        y, x = cola.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and not fondo[ny, nx] and mascara_blanca[ny, nx]:
                fondo[ny, nx] = True
                cola.append((ny, nx))
    return fondo


def _bolsas_grandes(blanco, fondo):
    restante = blanco & ~fondo
    h, w = restante.shape
    visto = np.zeros_like(restante)
    salida = np.zeros_like(restante)
    for y, x in zip(*np.nonzero(restante)):
        if visto[y, x]:
            continue
        region = _relleno(restante & ~visto, [(y, x)])
        visto |= region
        if region.sum() >= BOLSA_MIN:
            salida |= region
    return salida


def _dilatar(m, n):
    out = m.copy()
    for _ in range(n):
        d = out.copy()
        d[1:] |= out[:-1]; d[:-1] |= out[1:]
        d[:, 1:] |= out[:, :-1]; d[:, :-1] |= out[:, 1:]
        out = d
    return out


def _ajustar(im, destino, caja, exacto):
    im = im.crop(im.getbbox())
    im.thumbnail(caja, Image.LANCZOS)
    if exacto:
        lienzo = Image.new("RGBA", caja, (0, 0, 0, 0))
        lienzo.paste(im, ((caja[0] - im.width) // 2, caja[1] - im.height))
        im = lienzo
    im.save(destino, "WEBP", lossless=True)
    return im.size


def recortar(fuente, destino, caja, exacto=False, bolsas=False):
    original = Image.open(fuente)
    if original.mode in ("RGBA", "LA") or "transparency" in original.info:
        rgba = original.convert("RGBA")
        if rgba.getextrema()[3][0] < 255:
            # La fuente ya trae transparencia: se respeta, descartando el halo casi invisible.
            datos = np.asarray(rgba).copy()
            datos[datos[..., 3] < 32] = 0
            return _ajustar(Image.fromarray(datos, "RGBA"), destino, caja, exacto)
    rgb = np.asarray(original.convert("RGB")).astype(np.float32)
    h, w, _ = rgb.shape
    blanco = _casi_blanco(rgb)
    bordes = [(y, x) for y in range(h) for x in (0, w - 1)] + [(y, x) for x in range(w) for y in (0, h - 1)]
    fondo = _relleno(blanco, bordes)
    if bolsas:
        fondo |= _bolsas_grandes(blanco, fondo)

    alfa = np.where(fondo, 0.0, 1.0)
    anillo = _dilatar(fondo, ANILLO) & ~fondo
    a = (255 - rgb.min(axis=2)) / 255.0
    alfa[anillo] = a[anillo]
    seguro = np.maximum(alfa, 1e-6)[..., None]
    color = np.where(anillo[..., None], 255 - (255 - rgb) / seguro, rgb).clip(0, 255)

    rgba = np.dstack([color, alfa * 255]).astype(np.uint8)
    return _ajustar(Image.fromarray(rgba, "RGBA"), destino, caja, exacto)


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    ancho, alto = (int(v) for v in args[2].split("x"))
    print(recortar(args[0], args[1], (ancho, alto), "--exacto" in sys.argv, "--bolsas" in sys.argv))
