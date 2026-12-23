"""Utilidades compartidas para generar audio pregrabado con edge-tts y ffmpeg."""
import array
import asyncio
import math
import shutil
import subprocess
from pathlib import Path

import edge_tts

VELOCIDAD = "-8%"


def comprobar_ffmpeg() -> None:
    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        raise SystemExit("Se necesitan ffmpeg y ffprobe en el PATH.")


async def sintetizar(texto: str, voz: str, destino: Path, velocidad: str = VELOCIDAD) -> list[tuple[float, str]]:
    """Sintetiza `texto` en `destino` (MP3 crudo) y devuelve el inicio en segundos de cada palabra."""
    for intento in range(3):
        try:
            palabras: list[tuple[float, str]] = []
            com = edge_tts.Communicate(texto, voice=voz, rate=velocidad, boundary="WordBoundary")
            with open(destino, "wb") as f:
                async for trozo in com.stream():
                    if trozo["type"] == "audio":
                        f.write(trozo["data"])
                    elif trozo["type"] == "WordBoundary":
                        palabras.append((trozo["offset"] / 1e7, trozo["text"]))
            return palabras
        except Exception:
            if intento == 2:
                raise
            await asyncio.sleep(1.0 * (intento + 1))
    raise RuntimeError(texto)


def _envolvente(crudo: Path, paso: float = 0.005) -> list[float]:
    """Energía en dB de ventanas de `paso` segundos del audio decodificado."""
    sr = 16000
    datos = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(crudo), "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"]
    )
    muestras = array.array("h", datos)
    n = int(sr * paso)
    return [
        10 * math.log10(sum(v * v for v in muestras[i:i + n]) / n + 1)
        for i in range(0, len(muestras) - n, n)
    ]


# Retardo medido entre los tiempos de WordBoundary y el audio MP3 decodificado (oclusivas de
# "trescientos cuarenta", "ciento cuarenta", "papá papá"...: entre 0,06 y 0,09 s).
RETARDO_PALABRAS = 0.08


def punto_de_corte(crudo: Path, palabras: list[tuple[float, str]], indice: int = 1, paso: float = 0.005) -> float:
    """Instante (s, en el audio decodificado) donde empieza la palabra `indice`.

    Parte del tiempo de WordBoundary más el retardo del MP3 y, si cerca hay un valle claro de
    energía (la oclusión de una /k/ o /t/), corta en él."""
    env = _envolvente(crudo, paso)
    estimado = int((palabras[indice][0] + RETARDO_PALABRAS) / paso)
    radio = int(0.05 / paso)
    ventana = range(max(0, estimado - radio), min(len(env), estimado + radio + 1))
    minimo = min(ventana, key=lambda i: env[i])
    elegido = minimo if env[minimo] < env[min(estimado, len(env) - 1)] - 6 else estimado
    return (elegido + 0.5) * paso


def recortar_y_codificar(crudo: Path, destino: Path, hasta: float | None = None) -> float:
    """Corta en `hasta` (s) si se indica, elimina silencios de los extremos, aplica fundidos breves
    y codifica a MP3 mono ligero. Devuelve la duración final."""
    filtro = (
        "silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB:detection=peak,"
        "areverse,"
        "silenceremove=start_periods=1:start_duration=0:start_threshold=-42dB:detection=peak,"
        "areverse,"
        "afade=t=in:d=0.005,"
        "areverse,afade=t=in:d=0.02,areverse"
    )
    corte = ["-to", f"{hasta:.3f}"] if hasta is not None else []
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", *corte, "-i", str(crudo),
         "-af", filtro, "-ac", "1", "-ar", "24000", "-b:a", "48k", str(destino)],
        check=True,
    )
    return duracion(destino)


def duracion(archivo: Path) -> float:
    salida = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(archivo)], text=True
    )
    return float(salida.strip())


async def en_paralelo(tareas, concurrencia: int = 4):
    semaforo = asyncio.Semaphore(concurrencia)

    async def limitada(t):
        async with semaforo:
            return await t

    return await asyncio.gather(*(limitada(t) for t in tareas))
