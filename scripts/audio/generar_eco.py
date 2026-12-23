"""Genera los 49 fragmentos de voz del Eco del Mago (0–9999) en MP3.

Uso:
  python3 scripts/audio/generar_eco.py [--voz es-ES-AlvaroNeural] [--velocidad -8%] [--salida public/audio/eco]

Requiere `edge-tts` (pip install edge-tts) y `ffmpeg` en el PATH.
"""
import argparse
import asyncio
import shutil
import subprocess
import tempfile
from pathlib import Path

import edge_tts

# Mismos fragmentos que `FRAGMENTOS` en src/audio/numeros.ts (49 en total).
# Para la conjunción "y" pasamos "y," al sintetizador: sin coma, las voces es-ES
# la leen como el nombre de la letra ("i griega").
UNIDADES = [
    "cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve",
    "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve",
    "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete",
    "veintiocho", "veintinueve",
]
DECENAS = ["treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"]
CENTENAS = [
    "doscientos", "trescientos", "cuatrocientos", "quinientos",
    "seiscientos", "setecientos", "ochocientos", "novecientos",
]

FRAGMENTOS: list[tuple[str, str]] = [
    *[(f"n-{i}", texto) for i, texto in enumerate(UNIDADES)],
    *[(f"n-{(i + 3) * 10}", texto) for i, texto in enumerate(DECENAS)],
    ("y", "y,"),
    ("n-100", "cien"),
    ("n-ciento", "ciento"),
    *[(f"n-{(i + 2) * 100}", texto) for i, texto in enumerate(CENTENAS)],
    ("mil", "mil"),
]


def recortar_y_codificar(crudo: Path, destino: Path) -> float:
    """Elimina silencios largos, aplica fundidos suaves y codifica a MP3 mono ligero."""
    filtro = (
        "silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB:detection=peak,"
        "areverse,"
        "silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB:detection=peak,"
        "areverse,"
        "afade=t=in:d=0.008,"
        "areverse,afade=t=in:d=0.015,areverse,"
        "apad=pad_dur=0.04,"
        "adelay=12:all=1"
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(crudo),
            "-af", filtro, "-ac", "1", "-ar", "24000", "-b:a", "64k", str(destino),
        ],
        check=True,
    )
    salida = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(destino)],
        text=True,
    )
    return float(salida.strip())


async def sintetizar_todos(
    voz: str, velocidad: str, directorio_crudo: Path, concurrencia: int = 4
) -> list[tuple[str, Path]]:
    semaforo = asyncio.Semaphore(concurrencia)
    resultados: list[tuple[str, Path]] = []

    async def uno(fid: str, texto: str) -> tuple[str, Path]:
        crudo = directorio_crudo / f"{fid}.mp3"
        async with semaforo:
            for intento in range(3):
                try:
                    await edge_tts.Communicate(texto, voice=voz, rate=velocidad).save(str(crudo))
                    return fid, crudo
                except Exception:
                    if intento == 2:
                        raise
                    await asyncio.sleep(1.0 * (intento + 1))
        raise RuntimeError(f"No se pudo generar {fid}")

    resultados = await asyncio.gather(*(uno(fid, texto) for fid, texto in FRAGMENTOS))
    return list(resultados)


def main() -> None:
    parser = argparse.ArgumentParser(description="Genera los fragmentos de voz del Eco del Mago.")
    parser.add_argument("--voz", default="es-ES-AlvaroNeural", help="Voz de edge-tts (por defecto es-ES-AlvaroNeural)")
    parser.add_argument("--velocidad", default="-8%", help="Ajuste de velocidad (por defecto -8%%)")
    parser.add_argument("--salida", default="public/audio/eco", help="Directorio de salida")
    args = parser.parse_args()

    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        raise SystemExit("Se necesitan ffmpeg y ffprobe en el PATH.")

    salida = Path(args.salida)
    salida.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="magicland-eco-") as tmp:
        crudos = asyncio.run(sintetizar_todos(args.voz, args.velocidad, Path(tmp)))
        total_bytes = 0
        for fid, crudo in crudos:
            destino = salida / f"{fid}.mp3"
            dur = recortar_y_codificar(crudo, destino)
            tam = destino.stat().st_size
            total_bytes += tam
            print(f"{fid:10s}  {dur:5.2f}s  {tam:6d} B")
        print(f"\nGenerados {len(crudos)} fragmentos en {salida} ({total_bytes / 1024:.1f} KiB).")


if __name__ == "__main__":
    main()
