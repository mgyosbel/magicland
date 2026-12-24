"""Genera los 128 fragmentos de voz del Eco del Mago (0–9999) en MP3.

- 0–99: un clip entero por número, con entonación final.
- Centenas y "mil": un clip con entonación final (`n-300`) y otro de continuación (`n-300-sigue`).
- 2–9 delante de "mil": solo continuación (`n-2-sigue`).

La entonación de continuación se obtiene sintetizando una frase portadora ("trescientos cuarenta",
"dos mil") y cortando la primera palabra en el límite que devuelve edge-tts (WordBoundary, calibrado con la
energía del audio): así la
voz la pronuncia sabiendo que algo viene detrás. Ver docs/adr/0003-voz-pregrabada-y-locuciones.md.

Uso:
  python3 scripts/audio/generar_eco.py [--voz es-ES-AlvaroNeural] [--salida public/audio/eco]

Requiere `edge-tts` (pip install edge-tts) y `ffmpeg`/`ffprobe` en el PATH.
"""
import argparse
import asyncio
import tempfile
from pathlib import Path

from voz import comprobar_ffmpeg, en_paralelo, punto_de_corte, recortar_y_codificar, sintetizar

# Mismos fragmentos que `FRAGMENTOS` en src/audio/numeros.ts (tests/dictado.test.ts comprueba los archivos).
UNIDADES = [
    "cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve",
    "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve",
    "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete",
    "veintiocho", "veintinueve",
]
DECENAS = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"]
CENTENAS = [
    "", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos",
    "seiscientos", "setecientos", "ochocientos", "novecientos",
]
# Segunda palabra de la frase portadora: empieza por /k/ (oclusiva sorda), así el corte cae en silencio.
DESPUES = "cuarenta"


def menor_de_cien(n: int) -> str:
    if n < 30:
        return UNIDADES[n]
    d = DECENAS[n // 10]
    return d if n % 10 == 0 else f"{d} y {UNIDADES[n % 10]}"


# (id, texto que se sintetiza, ¿cortar en la segunda palabra?)
FRAGMENTOS: list[tuple[str, str, bool]] = [
    *[(f"n-{n}", menor_de_cien(n), False) for n in range(100)],
    ("n-100", "cien", False),
    ("n-100-sigue", f"ciento {DESPUES}", True),
    *[(f"n-{c * 100}", CENTENAS[c], False) for c in range(2, 10)],
    *[(f"n-{c * 100}-sigue", f"{CENTENAS[c]} {DESPUES}", True) for c in range(2, 10)],
    ("n-1000", "mil", False),
    ("n-1000-sigue", f"mil {DESPUES}", True),
    *[(f"n-{m}-sigue", f"{UNIDADES[m]} mil", True) for m in range(2, 10)],
    # Mismas palabras que `PALABRAS` en src/audio/numeros.ts (Tablas Mágicas: "tres por siete, ¿cuántas son?").
    ("p-por", f"por {DESPUES}", True),
    ("p-cuantas-son", "¿Cuántas son?", False),
]


async def generar(voz: str, salida: Path, tmp: Path) -> list[tuple[str, float, int]]:
    async def uno(fid: str, texto: str, portadora: bool):
        crudo = tmp / f"{fid}.mp3"
        palabras = await sintetizar(texto, voz, crudo)
        hasta = punto_de_corte(crudo, palabras) if portadora else None
        destino = salida / f"{fid}.mp3"
        dur = recortar_y_codificar(crudo, destino, hasta)
        return fid, dur, destino.stat().st_size

    return await en_paralelo([uno(*f) for f in FRAGMENTOS])


def main() -> None:
    parser = argparse.ArgumentParser(description="Genera los fragmentos de voz del Eco del Mago.")
    parser.add_argument("--voz", default="es-ES-AlvaroNeural", help="Voz de edge-tts (por defecto es-ES-AlvaroNeural)")
    parser.add_argument("--salida", default="public/audio/eco", help="Directorio de salida")
    args = parser.parse_args()
    comprobar_ffmpeg()

    salida = Path(args.salida)
    salida.mkdir(parents=True, exist_ok=True)
    ids = {fid for fid, _, _ in FRAGMENTOS}
    for viejo in salida.glob("*.mp3"):
        if viejo.stem not in ids:
            viejo.unlink()
            print(f"eliminado  {viejo.name}")

    with tempfile.TemporaryDirectory(prefix="magicland-eco-") as tmp:
        resultados = asyncio.run(generar(args.voz, salida, Path(tmp)))
    total = 0
    for fid, dur, tam in resultados:
        total += tam
        print(f"{fid:12s}  {dur:5.2f}s  {tam:6d} B")
    print(f"\nGenerados {len(resultados)} fragmentos en {salida} ({total / 1024:.1f} KiB).")


if __name__ == "__main__":
    main()
