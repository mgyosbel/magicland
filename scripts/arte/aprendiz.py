"""Despieza el arte modular del Aprendiz (magicland-estetica.md §2.1).

Uso:
  python3 scripts/arte/aprendiz.py

Lee docs/arte/fuentes/aprendiz-{chica,chico}.png y aprendiz-peinados.png (fondo magenta) y escribe en
public/arte/aprendiz/:
  cuerpo-<genero>.webp   vestuario base (capa, varita) sin la piel
  sombrero-<genero>.webp sombrero, por encima del pelo
  piel-<genero>.webp     piel en escala de grises, para teñir en Phaser
  pelo-<peinado>.webp    peinados en escala de grises, para teñir en Phaser
y src/escenas/ui/anclajesAprendiz.ts con los anclajes de la cara de cada cuerpo.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

from procesar import componentes, quitar_magenta

RAIZ = Path(__file__).resolve().parents[2]
FUENTES = RAIZ / "docs/arte/fuentes"
SALIDA = RAIZ / "public/arte/aprendiz"
ESCALA = 0.4  # fuente ~1100 px de alto → ~440 px
PEINADOS = ["suelto", "coleta", "trenzas", "rizos"]


def mascara_piel(a: np.ndarray) -> np.ndarray:
    r, g, b = (a[..., i].astype(int) for i in range(3))
    return (r > 200) & (g > 150) & (b > 145) & (r - g > 12) & (r - g < 70) & (g - b > 8) & (a[..., 3] > 0)


def gris(a: np.ndarray, aclarar: float) -> np.ndarray:
    lum = a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114
    lum = np.clip(lum * aclarar, 0, 255).astype(np.uint8)
    salida = np.zeros_like(a)
    salida[..., 0] = salida[..., 1] = salida[..., 2] = lum
    salida[..., 3] = a[..., 3]
    return salida


def cara(piel: np.ndarray) -> dict:
    """Caja de la cara: tramo de piel en la columna central y, a media altura, en horizontal."""
    alto, ancho = piel.shape
    cx = ancho // 2
    filas = np.where(piel[: alto // 2, cx - 3 : cx + 4].any(axis=1))[0]
    arriba = int(next(y for y in filas if all(y + k in filas for k in range(12))))
    abajo = arriba
    for y in range(arriba, alto // 2):  # se interrumpe en la barbilla (sin piel varias filas seguidas)
        if piel[y, cx - 40 : cx + 40].any():
            abajo = y
        elif y - abajo > 12:
            break
    medio = (arriba + abajo) // 2
    izq = der = cx
    while izq > 0 and piel[medio, izq - 4 : izq].any():
        izq -= 1
    while der < ancho - 1 and piel[medio, der : der + 4].any():
        der += 1
    return {"x": (izq + der) / 2, "arriba": arriba, "abajo": abajo, "ancho": der - izq}


def guardar(a: np.ndarray, nombre: str, escala: float = ESCALA) -> None:
    img = Image.fromarray(a, "RGBA")
    img = img.resize((round(img.width * escala), round(img.height * escala)), Image.LANCZOS)
    img.save(SALIDA / nombre, "WEBP", quality=88)


def main() -> None:
    SALIDA.mkdir(parents=True, exist_ok=True)
    anclajes = {}
    for genero in ("chica", "chico"):
        img = quitar_magenta(Image.open(FUENTES / f"aprendiz-{genero}.png"))
        a = np.asarray(img).copy()
        ys, xs = np.where(a[..., 3] > 20)
        # Recorte común: centrado en x respecto al lienzo, pies abajo.
        a = a[: ys.max() + 1]
        piel = mascara_piel(a)
        cuerpo = a.copy()
        cuerpo[piel, 3] = 0
        capa_piel = gris(np.where(piel[..., None], a, 0).astype(np.uint8), 1.18)
        c = cara(piel)
        # El sombrero es, en cada columna, el primer tramo opaco desde arriba (hasta media cara): va por
        # encima del pelo, que a su vez tapa orejas y hombros.
        limite = c["arriba"] + (c["abajo"] - c["arriba"]) // 2
        sombrero = np.zeros_like(cuerpo)
        for x in range(cuerpo.shape[1]):
            col = cuerpo[:limite, x, 3] > 40
            if not col.any():
                continue
            y0 = int(np.argmax(col))
            huecos = np.where(~col[y0:])[0]
            y1 = y0 + int(huecos[0]) if len(huecos) else limite
            sombrero[y0:y1, x] = cuerpo[y0:y1, x]
            cuerpo[y0:y1, x, 3] = 0
        guardar(cuerpo, f"cuerpo-{genero}.webp")
        guardar(sombrero, f"sombrero-{genero}.webp")
        guardar(capa_piel, f"piel-{genero}.webp")
        h, w = a.shape[:2]
        # Coordenadas relativas al origen (centro abajo) en píxeles del webp.
        anclajes[genero] = {
            "ancho": round(w * ESCALA),
            "alto": round(h * ESCALA),
            "caraX": round((c["x"] - w / 2) * ESCALA, 1),
            "caraArriba": round((c["arriba"] - h) * ESCALA, 1),
            "caraAbajo": round((c["abajo"] - h) * ESCALA, 1),
            "caraAncho": round(c["ancho"] * ESCALA, 1),
        }

    hoja = quitar_magenta(Image.open(FUENTES / "aprendiz-peinados.png"))
    pelos = {}
    escala = None
    for nombre, pieza in zip(PEINADOS, componentes(hoja, len(PEINADOS))):
        a = gris(np.asarray(pieza).copy(), 1.12)
        opaco = a[..., 3] > 120
        # La línea superior plana es la fila más llena del cuarto de arriba.
        fila = int(np.argmax(opaco[: opaco.shape[0] // 4].sum(axis=1)))
        xs = np.where(opaco[fila])[0]
        borde = (xs.min() + xs.max()) / 2  # centro de la línea superior (bajo el ala del sombrero)
        if escala is None:
            # Todos los peinados comparten escala: la línea superior del primero mide ~1,3 caras.
            escala = anclajes["chica"]["caraAncho"] * 1.3 / (xs.max() - xs.min())
        guardar(a, f"pelo-{nombre}.webp", escala)
        pelos[nombre] = {"origenX": round(borde / pieza.width, 3), "origenY": round(fila / pieza.height, 3)}

    ts = (
        "// Generado por scripts/arte/aprendiz.py: no editar a mano.\n"
        "/** Anclajes de la cara de cada cuerpo, en píxeles del arte, relativos al origen (centro de los pies). */\n"
        f"export const ANCLAJES_CUERPO = {json.dumps(anclajes, indent=2)} as const;\n\n"
        "/** Origen horizontal (0–1) de cada peinado: centro de su línea superior. */\n"
        f"export const ANCLAJES_PELO = {json.dumps(pelos, indent=2)} as const;\n"
    )
    (RAIZ / "src/escenas/ui/anclajesAprendiz.ts").write_text(ts)


if __name__ == "__main__":
    main()
