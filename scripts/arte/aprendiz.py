"""Despieza el arte modular del Aprendiz (magicland-estetica.md §2.1).

Uso:
  python3 scripts/arte/aprendiz.py

Lee docs/arte/fuentes/aprendiz-{chica,chico}.png, aprendiz-peinados.png y aprendiz-pelo-corto.png
(fondo magenta) y escribe en public/arte/aprendiz/:
  ala-<genero>.webp      envés trasero del ala del sombrero, por detrás del pelo y la cabeza
  piel-<genero>.webp     piel en escala de grises (cara, orejas, cuello, manos, piernas), para teñir
  cuerpo-<genero>.webp   vestuario base (capa, ropa, varita, boca, trazos) sin piel ni sombrero
  sombrero-<genero>.webp copa, banda y frente del ala del sombrero, por encima del pelo
  pelo-<peinado>.webp    peinados en escala de grises, normalizados a la cara de referencia
y src/escenas/ui/anclajesAprendiz.ts con los anclajes de cada cuerpo y peinado.
"""
from collections import deque
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

from procesar import componentes, quitar_magenta, recortar

RAIZ = Path(__file__).resolve().parents[2]
FUENTES = RAIZ / "docs/arte/fuentes"
SALIDA = RAIZ / "public/arte/aprendiz"
ESCALA = 0.4  # fuente ~1150 px de alto → ~460 px
PEINADOS_HOJA = ["suelto", "coleta", "trenzas", "rizos"]


def gris(a: np.ndarray, aclarar: float) -> np.ndarray:
    lum = a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114
    lum = np.clip(lum * aclarar, 0, 255).astype(np.uint8)
    salida = np.zeros_like(a)
    salida[..., 0] = salida[..., 1] = salida[..., 2] = lum
    salida[..., 3] = a[..., 3]
    return salida


def dilatar(mascara: np.ndarray, radio: int) -> np.ndarray:
    im = Image.fromarray((mascara * 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.MaxFilter(2 * radio + 1))) > 127


def regiones_conexas(mascara: np.ndarray) -> tuple[np.ndarray, list[tuple[int, int, int, int, int, int]]]:
    """Etiqueta componentes conexas 4-vecinas: devuelve (etiquetas, [(id, area, x0, x1, y0, y1)])."""
    h, w = mascara.shape
    etiquetas = np.zeros((h, w), dtype=np.int32)
    actual = 0
    comps: list[tuple[int, int, int, int, int, int]] = []
    for y in range(h):
        for x in range(w):
            if mascara[y, x] and etiquetas[y, x] == 0:
                actual += 1
                q = deque([(y, x)])
                etiquetas[y, x] = actual
                area = 0
                x0 = x1 = x
                y0 = y1 = y
                while q:
                    cy, cx = q.popleft()
                    area += 1
                    if cx < x0:
                        x0 = cx
                    if cx > x1:
                        x1 = cx
                    if cy < y0:
                        y0 = cy
                    if cy > y1:
                        y1 = cy
                    for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and mascara[ny, nx] and etiquetas[ny, nx] == 0:
                            etiquetas[ny, nx] = actual
                            q.append((ny, nx))
                comps.append((actual, area, x0, x1, y0, y1))
    return etiquetas, comps


def quitar_islas_pequenas(a: np.ndarray, area_min: int = 500) -> np.ndarray:
    """Elimina fragmentos desconectados diminutos que puedan quedar tras recortar el borde del ala."""
    etiquetas, comps = regiones_conexas(a[..., 3] > 20)
    salida = a.copy()
    for cid, area, *_ in comps:
        if area < area_min:
            salida[etiquetas == cid, 3] = 0
    return salida


def guardar(a: np.ndarray, nombre: str, escala: float = ESCALA) -> None:
    img = Image.fromarray(a, "RGBA")
    img = img.resize((round(img.width * escala), round(img.height * escala)), Image.LANCZOS)
    img.save(SALIDA / nombre, "WEBP", quality=88)


def extraer_cuerpo(ruta: Path) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, dict]:
    """Separa sombrero (frente), ala (envés trasero), cuerpo (vestuario) y piel de una lámina fuente."""
    img = quitar_magenta(Image.open(ruta))
    a = np.asarray(img).copy()
    ys, _ = np.where(a[..., 3] > 20)
    a = a[: ys.max() + 1]
    h, w = a.shape[:2]
    r, g, b, al = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int), a[..., 3]
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    yy, xx = np.indices((h, w))

    # Excluye la estrella de la varita en el borde izquierdo para que nunca se fusione con el ala.
    zona_varita = (xx < 215) & (yy > 390) & (r > b + 20)
    brillante = (al > 150) & (lum > 75) & ~zona_varita
    lbl_b, comps_b = regiones_conexas(brillante)

    # Cara: mayor región clara en la mitad superior.
    cara_cid = max((c for c in comps_b if c[4] > 200 and c[5] < 650 and c[1] > 20000), key=lambda c: c[1])[0]
    mascara_cara = lbl_b == cara_cid
    fy, fx = np.where(mascara_cara)
    cara_y0, cara_y1 = int(fy.min()), int(fy.max())
    cara_cx = (int(fx.min()) + int(fx.max())) // 2

    # Relleno del sombrero delantero (copa, cinta dorada, estrella y frente brillante del ala).
    sombrero_fill = np.zeros((h, w), dtype=bool)
    for cid, area, x0, _, y0, y1 in comps_b:
        if area < 40 or y0 > cara_y0 + 180:
            continue
        m = lbl_b == cid
        mr, mg, mb = r[m].mean(), g[m].mean(), b[m].mean()
        es_morado = mb > mr + 25 and mb > 130
        es_dorado = mr > 170 and mg > 100 and mb < 140 and x0 > 240 and y1 < cara_y0 + 120
        if es_morado or es_dorado:
            sombrero_fill |= m

    # Regiones morado oscuro: sombras de la copa van al sombrero; los dos lóbulos traseros del ala van detrás.
    morado_oscuro = (al > 150) & (b > r + 35) & (b > g + 45) & (b > 90) & (lum <= 85) & (yy < cara_y1 + 20)
    lbl_d, comps_d = regiones_conexas(morado_oscuro)
    ala_fill = np.zeros((h, w), dtype=bool)
    for cid, area, x0, x1, y0, y1 in comps_d:
        if area < 80:
            continue
        if area > 3000 and y0 < 430 and y1 > 420 and (x1 < cara_cx or x0 > cara_cx):
            ala_fill |= lbl_d == cid
        elif y1 < cara_y0 + 120:
            sombrero_fill |= lbl_d == cid

    # Protege la varita y sus destellos al expandir contornos del sombrero.
    varita = dilatar((al > 100) & (xx < 230) & (yy > 240) & (yy < 550) & (r > b + 20), 6)
    contorno = (al > 0) & ((lum <= 85) | (al < 180)) & ~varita

    sombrero_mask = sombrero_fill.copy()
    for _ in range(9):
        sombrero_mask |= dilatar(sombrero_mask, 1) & contorno & ~mascara_cara & ~ala_fill
    sombrero_mask |= dilatar(sombrero_mask, 4) & (al > 0) & (al < 140) & ~varita & ~mascara_cara

    ala_mask = ala_fill.copy()
    for _ in range(9):
        ala_mask |= dilatar(ala_mask, 1) & contorno & ~sombrero_mask & ~mascara_cara
    ala_mask |= dilatar(ala_mask, 4) & (al > 0) & (al < 140) & ~varita & ~mascara_cara & ~sombrero_mask
    # Solapa 3 px bajo el borde del sombrero para evitar cualquier costura al reescalar.
    ala_export = ala_mask | (dilatar(ala_mask, 3) & sombrero_mask)

    # Piel: solo regiones cálidas de piel (R-G > 46), nunca la camisa crema (R-G <= 41) ni la boca.
    no_trazo = (al > 150) & (np.maximum(np.maximum(r, g), b) > 105) & ~sombrero_mask & ~ala_mask
    lbl_s, comps_s = regiones_conexas(no_trazo)
    boca_centro = (
        (al > 150)
        & (r > 165)
        & (g < 150)
        & (b < 145)
        & (r - g > 55)
        & (yy > cara_y0 + (cara_y1 - cara_y0) * 0.55)
        & (yy < cara_y1)
        & (np.abs(xx - cara_cx) < 80)
    )
    boca_mask = boca_centro | (dilatar(boca_centro, 4) & (lum < 110))

    piel_core = np.zeros((h, w), dtype=bool)
    for cid, area, x0, x1, y0, y1 in comps_s:
        if area < 50:
            continue
        m = lbl_s == cid
        mr, mg, mb = r[m].mean(), g[m].mean(), b[m].mean()
        if mr > 200 and mg > 130 and mb > 100 and (mr - mg > 46) and (mg - mb > 12):
            if y0 > 590 and y1 < 640 and 400 < x0 and x1 < 470:
                continue  # rombo crema bajo el cordón de la camisa
            piel_core |= m
    # Sombra del cuello bajo la barbilla (sin invadir el borde dorado de la capa).
    cuello = (
        (yy >= cara_y1 - 15)
        & (yy <= cara_y1 + 26)
        & (np.abs(xx - cara_cx) < 52)
        & (al > 150)
        & (r > 175)
        & (r - g > 30)
        & (b > 95)
        & (g - b < 48)
    )
    piel_core |= cuello
    piel_core &= ~boca_mask

    # En cuerpo se elimina la piel y su halo claro de antialiasing; se conservan intactos los trazos oscuros.
    halo_piel = dilatar(piel_core, 3) & (lum > 105) & (r - g > 28) & ~boca_mask & (g - b < 52)
    cuerpo_mask = ~(sombrero_mask | ala_mask | piel_core | halo_piel)

    # La capa de piel sangra 5 px bajo los trazos oscuros del cuerpo para no dejar grietas en ningún tono.
    piel_sangre = dilatar(piel_core, 5) & (al > 20) & ~sombrero_mask & ~ala_mask
    piel_rgba = gris(np.where(piel_core[..., None], a, 0).astype(np.uint8), 1.18)
    solo_sangre = piel_sangre & ~piel_core
    piel_rgba[solo_sangre, :3] = 240
    piel_rgba[solo_sangre, 3] = a[solo_sangre, 3]

    sombrero_img = np.where(sombrero_mask[..., None], a, 0).astype(np.uint8)
    ala_img = np.where(ala_export[..., None], a, 0).astype(np.uint8)
    cuerpo_img = np.where(cuerpo_mask[..., None], a, 0).astype(np.uint8)
    # Limpia cualquier mota diminuta de contorno que haya quedado por encima de la frente.
    cuerpo_img[:cara_y0, :, 3] = np.where(varita[:cara_y0], cuerpo_img[:cara_y0, :, 3], 0)

    # Medidas de la cara (sin orejas) y contorno superior del ala del sombrero.
    y_arriba = int(cara_y0 + (cara_y1 - cara_y0) * 0.35)
    xs_cara = np.where(mascara_cara[y_arriba])[0]
    ys_centro = np.where(mascara_cara[:, cara_cx - 20 : cara_cx + 20].any(axis=1))[0]

    _, s_xs = np.where(sombrero_mask)
    ala_x0, ala_x1 = int(s_xs.min()), int(s_xs.max())
    techo_y = np.zeros(w, dtype=np.int32)
    for x in range(w):
        ys_col = np.where(sombrero_mask[:, x])[0]
        if len(ys_col) == 0:
            continue
        saltos = np.where(np.diff(ys_col) > 30)[0]
        techo_y[x] = int(ys_col[saltos[-1] + 1]) if len(saltos) else int(ys_col[0])
    # Suaviza el borde izquierdo donde roza la varita y prolonga 30 px la punta derecha del ala.
    for x in range(cara_cx, ala_x0, -1):
        if x < cara_cx - 100 and techo_y[x] > techo_y[x + 1] + 8:
            techo_y[x] = techo_y[x + 1] + 2
    punta_der = int(techo_y[ala_x1])
    for x in range(ala_x1 + 1, min(w, ala_x1 + 32)):
        techo_y[x] = punta_der

    info = {
        "w": w,
        "h": h,
        "cara_cx": (int(xs_cara.min()) + int(xs_cara.max())) / 2,
        "cara_w": int(xs_cara.max() - xs_cara.min()),
        "cara_arriba": int(ys_centro.min()),
        "cara_abajo": int(ys_centro.max()),
        "techo_y": techo_y,
    }
    return sombrero_img, ala_img, cuerpo_img, piel_rgba, info


def limpiar_pelo_hoja(pieza: Image.Image) -> tuple[np.ndarray, dict]:
    """Mide el hueco de la cara y borra la barra superior y el óvalo fino de barbilla de la hoja fuente."""
    a = np.asarray(pieza).copy()
    h, w = a.shape[:2]
    trans = a[..., 3] < 40
    vis = np.zeros_like(trans)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if trans[y, x] and not vis[y, x]:
                vis[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if trans[y, x] and not vis[y, x]:
                vis[y, x] = True
                q.append((y, x))
    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and trans[ny, nx] and not vis[ny, nx]:
                vis[ny, nx] = True
                q.append((ny, nx))
    hy, hx = np.where(trans & ~vis)

    lum = a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114
    relleno = (a[..., 3] > 180) & (lum > 115)
    mantener = dilatar(relleno, 5)
    limpio = gris(a, 1.12)
    limpio[~mantener, 3] = 0
    hueco = {
        "cx": (int(hx.min()) + int(hx.max())) / 2,
        "w": int(hx.max() - hx.min()),
        "arriba": int(hy.min()),
        "alto": int(hy.max() - hy.min()),
    }
    return limpio, hueco


def encima_del_ala(cuerpos: dict[str, dict], dx: np.ndarray, dy: np.ndarray, margen: int = 4) -> np.ndarray:
    """True si el punto normalizado (dx, dy) respecto a la cara asomaría por encima del ala en chica o chico."""
    resultado = np.zeros_like(dx, dtype=bool)
    for info in cuerpos.values():
        fh = info["cara_abajo"] - info["cara_arriba"]
        x = np.clip(np.round(info["cara_cx"] + dx * info["cara_w"]).astype(int), 0, info["w"] - 1)
        y = np.round(info["cara_arriba"] + dy * fh).astype(int)
        ty = info["techo_y"][x]
        resultado |= (ty > 0) & (y < ty + margen)
    return resultado


def recortar_y_registrar(
    a: np.ndarray,
    ax: int,
    ay: int,
    ref_w: float,
    ref_h: float,
    cuerpos: dict[str, dict],
    detras: bool,
) -> tuple[np.ndarray, dict]:
    yy, xx = np.indices(a.shape[:2])
    asoma = encima_del_ala(cuerpos, (xx - ax) / ref_w, (yy - ay) / ref_h) & (a[..., 3] > 0)
    limpio = a.copy()
    limpio[asoma, 3] = 0
    limpio = quitar_islas_pequenas(limpio, 500)
    ys, xs = np.where(limpio[..., 3] > 10)
    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())
    recortado = limpio[y0 : y1 + 1, x0 : x1 + 1]
    h, w = recortado.shape[:2]
    anclaje = {
        "origenX": round((ax - x0) / w, 3),
        "origenY": round((ay - y0) / h, 3),
        "detras": detras,
    }
    return recortado, anclaje


def construir_coleta(arr: np.ndarray, hi: dict, ref_w: float, ref_h: float) -> tuple[np.ndarray, int, int]:
    """Baja e inclina la coleta para que nazca limpia bajo el ala derecha del sombrero."""
    h0, w0 = arr.shape[:2]
    yy0, xx0 = np.indices((h0, w0))
    linea = np.where(yy0 < 105, 162 + (yy0 / 105.0) * 30, 192)
    es_coleta = (xx0 >= linea - 2) | ((yy0 < 62) & (xx0 >= 152))
    es_cabeza = xx0 < linea + 2

    sx = (ref_w * 1.04) / hi["w"]
    sy = (ref_h * 0.98) / hi["alto"]
    nw, nh = round(w0 * sx), round(h0 * sy)

    cabeza_arr = arr.copy()
    cabeza_arr[~es_cabeza, 3] = 0
    coleta_arr = arr.copy()
    coleta_arr[~es_coleta, 3] = 0
    # Queda solo la componente principal de la coleta (sin restos del mechón lateral).
    etq, comps = regiones_conexas(coleta_arr[..., 3] > 20)
    mayor = max(comps, key=lambda c: c[1])[0]
    coleta_arr[etq != mayor, 3] = 0

    cabeza_im = Image.fromarray(cabeza_arr, "RGBA").resize((nw, nh), Image.LANCZOS)
    coleta_im = recortar(Image.fromarray(coleta_arr, "RGBA").resize((nw, nh), Image.LANCZOS))
    coleta_rot = coleta_im.resize(
        (round(coleta_im.width * 0.85), round(coleta_im.height * 0.85)), Image.LANCZOS
    ).rotate(-24, resample=Image.BICUBIC, expand=True)

    ax = round(hi["cx"] * sx)
    ay = round(hi["arriba"] * sy + 18)
    px = ax + round(ref_w * 0.28)
    py = ay + round(ref_h * 0.30)

    lienzo = Image.new("RGBA", (max(nw, px + coleta_rot.width + 10), max(nh, py + coleta_rot.height + 10)), (0, 0, 0, 0))
    lienzo.alpha_composite(coleta_rot, (px, py))
    lienzo.alpha_composite(cabeza_im, (0, 0))
    return np.asarray(lienzo).copy(), ax, ay


def main() -> None:
    SALIDA.mkdir(parents=True, exist_ok=True)
    anclajes: dict[str, dict] = {}
    info_cuerpos: dict[str, dict] = {}

    for genero in ("chica", "chico"):
        sombrero, ala, cuerpo, piel, info = extraer_cuerpo(FUENTES / f"aprendiz-{genero}.png")
        guardar(cuerpo, f"cuerpo-{genero}.webp")
        guardar(sombrero, f"sombrero-{genero}.webp")
        guardar(ala, f"ala-{genero}.webp")
        guardar(piel, f"piel-{genero}.webp")
        info_cuerpos[genero] = info
        w, h = info["w"], info["h"]
        anclajes[genero] = {
            "ancho": round(w * ESCALA),
            "alto": round(h * ESCALA),
            "caraX": round((info["cara_cx"] - w / 2) * ESCALA, 1),
            "caraArriba": round((info["cara_arriba"] - h) * ESCALA, 1),
            "caraAbajo": round((info["cara_abajo"] - h) * ESCALA, 1),
            "caraAncho": round(info["cara_w"] * ESCALA, 1),
        }

    ref = info_cuerpos["chica"]
    ref_w = float(ref["cara_w"])
    ref_h = float(ref["cara_abajo"] - ref["cara_arriba"])
    pelos: dict[str, dict] = {}

    # Peinado corto (fuente propia en docs/arte/fuentes/aprendiz-pelo-corto.png).
    im_corto = recortar(quitar_magenta(Image.open(FUENTES / "aprendiz-pelo-corto.png")))
    ac = gris(np.asarray(im_corto).copy(), 1.06)
    hc, wc = ac.shape[:2]
    xs_op = np.where(ac[int(hc * 0.78), :, 3] > 120)[0]
    gi = int(np.argmax(np.diff(xs_op)))
    c_x0, c_x1 = int(xs_op[gi]), int(xs_op[gi + 1])
    sc_c = (ref_w * 0.98) / (c_x1 - c_x0)
    im_c = Image.fromarray(ac, "RGBA").resize((round(wc * sc_c), round(hc * sc_c)), Image.LANCZOS)
    p_corto, anclaje_corto = recortar_y_registrar(
        np.asarray(im_c).copy(),
        round(((c_x0 + c_x1) / 2) * sc_c),
        round(im_c.height * 0.34),
        ref_w,
        ref_h,
        info_cuerpos,
        detras=False,
    )
    guardar(p_corto, "pelo-corto.webp")
    pelos["corto"] = anclaje_corto

    # Peinados de la hoja común (suelto, coleta, trenzas, rizos).
    hoja = quitar_magenta(Image.open(FUENTES / "aprendiz-peinados.png"))
    crudos = dict(zip(PEINADOS_HOJA, [limpiar_pelo_hoja(p) for p in componentes(hoja, len(PEINADOS_HOJA))]))

    for nombre in PEINADOS_HOJA:
        arr, hi = crudos[nombre]
        if nombre == "coleta":
            escalado, ax, ay = construir_coleta(arr, hi, ref_w, ref_h)
            detras = False
        elif nombre == "rizos":
            sx = (ref_w * 1.08) / hi["w"]
            sy = (ref_h * 1.04) / hi["alto"]
            escalado = np.asarray(
                Image.fromarray(arr, "RGBA").resize((round(arr.shape[1] * sx), round(arr.shape[0] * sy)), Image.LANCZOS)
            ).copy()
            ax, ay, detras = round(hi["cx"] * sx), round(hi["arriba"] * sy + 20), True
        else:
            sx = (ref_w * 1.04) / hi["w"]
            sy = (ref_h * 0.98) / hi["alto"]
            escalado = np.asarray(
                Image.fromarray(arr, "RGBA").resize((round(arr.shape[1] * sx), round(arr.shape[0] * sy)), Image.LANCZOS)
            ).copy()
            ax, ay, detras = round(hi["cx"] * sx), round(hi["arriba"] * sy + 18), False
        recortado, anclaje = recortar_y_registrar(escalado, ax, ay, ref_w, ref_h, info_cuerpos, detras=detras)
        guardar(recortado, f"pelo-{nombre}.webp")
        pelos[nombre] = anclaje

    ts = (
        "// Generado por scripts/arte/aprendiz.py: no editar a mano.\n"
        "/** Anclajes de la cara de cada cuerpo, en píxeles del arte, relativos al origen (centro de los pies). */\n"
        f"export const ANCLAJES_CUERPO = {json.dumps(anclajes, indent=2)} as const;\n\n"
        "/** Origen (0–1) de cada peinado respecto a la parte superior central de la cara y si va detrás de la cabeza. */\n"
        f"export const ANCLAJES_PELO = {json.dumps(pelos, indent=2)} as const;\n"
    )
    (RAIZ / "src/escenas/ui/anclajesAprendiz.ts").write_text(ts)


if __name__ == "__main__":
    main()
