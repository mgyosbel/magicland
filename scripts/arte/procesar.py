"""Convierte arte fuente (fondo magenta) en sprites WebP con transparencia.

Uso:
  python3 scripts/arte/procesar.py sprite <fuente.png> <salida.webp> [alto]
  python3 scripts/arte/procesar.py hoja <fuente.png> <salida-prefijo> <n> [alto]
      Separa los <n> objetos más grandes (de izquierda a derecha) en <prefijo>-1.webp…
  python3 scripts/arte/procesar.py fondo <fuente.png> <salida.webp> [ancho]
"""
import sys
from PIL import Image, ImageFilter
import numpy as np


def quitar_magenta(img: Image.Image) -> Image.Image:
    a = np.asarray(img.convert("RGB")).astype(np.int32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    # Distancia al magenta puro; el modelo no siempre genera #FF00FF exacto.
    magenta = (np.minimum(r, b) > 175) & (g < 120) & (np.abs(r - b) < 70)
    fuerza = np.clip((np.minimum(r, b) - 175) / 50.0, 0, 1)
    alfa = np.where(magenta, 1 - fuerza, 1.0)
    alfa = Image.fromarray((alfa * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    # Quita el tinte magenta de los bordes.
    salida = a.copy()
    tinte = magenta | (np.asarray(alfa) < 250)
    salida[..., 0] = np.where(tinte, np.minimum(r, g + (b - g) // 3 + 40), r)
    salida[..., 2] = np.where(tinte, np.minimum(b, g + (r - g) // 3 + 40), b)
    rgba = Image.fromarray(salida.astype(np.uint8)).convert("RGBA")
    rgba.putalpha(alfa)
    return rgba


def recortar(img: Image.Image) -> Image.Image:
    caja = img.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()
    return img.crop(caja) if caja else img


def escalar_alto(img: Image.Image, alto: int) -> Image.Image:
    if img.height <= alto:
        return img
    return img.resize((round(img.width * alto / img.height), alto), Image.LANCZOS)


def componentes(img: Image.Image, n: int) -> list[Image.Image]:
    """Separa objetos dispuestos en fila usando las columnas vacías entre ellos."""
    columnas = (np.asarray(img.getchannel("A")) > 40).sum(axis=0) > 2
    tramos, inicio = [], None
    for x, lleno in enumerate(list(columnas) + [False]):
        if lleno and inicio is None:
            inicio = x
        elif not lleno and inicio is not None:
            tramos.append([inicio, x])
            inicio = None
    # Une tramos separados por huecos pequeños (partes de un mismo objeto).
    unidos = []
    for t in tramos:
        if unidos and t[0] - unidos[-1][1] < 25:
            unidos[-1][1] = t[1]
        else:
            unidos.append(t)
    mayores = sorted(sorted(unidos, key=lambda t: t[1] - t[0], reverse=True)[:n])
    return [recortar(img.crop((a, 0, b, img.height))) for a, b in mayores]


def main() -> None:
    modo, fuente, salida, *resto = sys.argv[1:]
    img = Image.open(fuente)
    if modo == "fondo":
        ancho = int(resto[0]) if resto else 1920
        img = img.convert("RGB")
        img = img.resize((ancho, round(img.height * ancho / img.width)), Image.LANCZOS)
        img.save(salida, "WEBP", quality=82)
    elif modo == "sprite":
        alto = int(resto[0]) if resto else 512
        escalar_alto(recortar(quitar_magenta(img)), alto).save(salida, "WEBP", quality=90)
    elif modo == "hoja":
        n = int(resto[0])
        alto = int(resto[1]) if len(resto) > 1 else 512
        for i, pieza in enumerate(componentes(quitar_magenta(img), n), 1):
            escalar_alto(pieza, alto).save(f"{salida}-{i}.webp", "WEBP", quality=90)
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
