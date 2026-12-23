"""Pregraba las Locuciones de todos los Grimorios en public/audio/locuciones/<id>.mp3 y escribe el manifiesto.

Recorre src/contenido/grimorios/*.json, reúne sus Locuciones (hoy, la lista `audio`; igual que
`locucionesDe` en src/contenido/locuciones.ts) y genera solo los clips que faltan.

Uso:
  python3 scripts/audio/generar_locuciones.py [--grimorios 'src/contenido/grimorios/*.json']
      [--salida public/audio/locuciones] [--limpiar] [--comprobar-ids tests/fixtures/ids-locuciones.json]

  --limpiar        borra los clips huérfanos (que ya no pide ningún Grimorio).
  --comprobar-ids  solo comprueba que los ids calculados aquí coinciden con los de TypeScript.

Requiere `edge-tts` (pip install edge-tts) y `ffmpeg`/`ffprobe` en el PATH.
"""
import argparse
import asyncio
import glob
import json
import re
import tempfile
import unicodedata
from pathlib import Path

from voz import comprobar_ffmpeg, en_paralelo, recortar_y_codificar, sintetizar

# es: la misma voz que el Eco del Mago. en: voz masculina adulta, cálida y muy clara, que hace de
# "el mismo mago hablando inglés"; una voz adulta modela mejor la pronunciación que una infantil.
VOCES = {"es": "es-ES-AlvaroNeural", "en": "en-US-GuyNeural"}


def normalizar_texto(texto: str) -> str:
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", texto)).strip()


def _fnv1a(texto: str) -> str:
    h = 0x811C9DC5
    for byte in texto.encode("utf-8"):
        h ^= byte
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


def _slug(texto: str) -> str:
    sin_marcas = "".join(c for c in unicodedata.normalize("NFD", texto) if not unicodedata.category(c).startswith("M"))
    s = re.sub(r"[^a-z0-9]+", "-", sin_marcas.lower()).lstrip("-")
    return s[:24].rstrip("-")


def id_locucion(texto: str, idioma: str) -> str:
    """Igual que `idLocucion` en src/contenido/locuciones.ts."""
    normal = normalizar_texto(texto)
    legible = _slug(normal)
    h = _fnv1a(f"{idioma}:{normal}")
    return f"{idioma}-{legible}-{h}" if legible else f"{idioma}-{h}"


def locuciones_de(grimorio: dict) -> dict[str, dict]:
    resultado: dict[str, dict] = {}
    for l in grimorio.get("audio") or []:
        texto, idioma = normalizar_texto(l["texto"]), l["idioma"]
        if idioma not in VOCES:
            raise SystemExit(f"Idioma desconocido en {grimorio.get('id')}: {idioma}")
        resultado.setdefault(id_locucion(texto, idioma), {"idioma": idioma, "texto": texto})
    return resultado


def comprobar_ids(fixture: Path) -> None:
    casos = json.loads(fixture.read_text(encoding="utf-8"))
    fallos = [c for c in casos if id_locucion(c["texto"], c["idioma"]) != c["id"]]
    for c in fallos:
        print(f"DISTINTO  {c!r} → {id_locucion(c['texto'], c['idioma'])}")
    if fallos:
        raise SystemExit(1)
    print(f"{len(casos)} ids coinciden con TypeScript.")


async def generar(pendientes: dict[str, dict], salida: Path, tmp: Path):
    async def uno(lid: str, l: dict):
        crudo = tmp / f"{lid}.mp3"
        await sintetizar(l["texto"], VOCES[l["idioma"]], crudo)
        destino = salida / f"{lid}.mp3"
        return lid, recortar_y_codificar(crudo, destino), destino.stat().st_size

    return await en_paralelo([uno(lid, l) for lid, l in pendientes.items()])


def main() -> None:
    parser = argparse.ArgumentParser(description="Pregraba las Locuciones de los Grimorios.")
    parser.add_argument("--grimorios", default="src/contenido/grimorios/*.json")
    parser.add_argument("--salida", default="public/audio/locuciones")
    parser.add_argument("--limpiar", action="store_true", help="Borra los clips huérfanos")
    parser.add_argument("--comprobar-ids", type=Path, help="Fixture JSON [{texto, idioma, id}] generado en TypeScript")
    args = parser.parse_args()

    if args.comprobar_ids:
        comprobar_ids(args.comprobar_ids)
        return
    comprobar_ffmpeg()

    locuciones: dict[str, dict] = {}
    for ruta in sorted(glob.glob(args.grimorios)):
        for lid, l in locuciones_de(json.loads(Path(ruta).read_text(encoding="utf-8"))).items():
            locuciones.setdefault(lid, l)

    salida = Path(args.salida)
    salida.mkdir(parents=True, exist_ok=True)
    for archivo in sorted(salida.glob("*.mp3")):
        if archivo.stem not in locuciones:
            if args.limpiar:
                archivo.unlink()
                print(f"eliminado  {archivo.name}")
            else:
                print(f"huérfano   {archivo.name} (usa --limpiar para borrarlo)")

    pendientes = {lid: l for lid, l in locuciones.items() if not (salida / f"{lid}.mp3").exists()}
    with tempfile.TemporaryDirectory(prefix="magicland-locuciones-") as tmp:
        for lid, dur, tam in asyncio.run(generar(pendientes, salida, Path(tmp))):
            print(f"generado   {lid}  {dur:5.2f}s  {tam:6d} B")

    manifiesto = {"version": 1, "locuciones": dict(sorted(locuciones.items()))}
    (salida / "manifest.json").write_text(json.dumps(manifiesto, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(locuciones)} Locuciones ({len(pendientes)} nuevas) → {salida / 'manifest.json'}")


if __name__ == "__main__":
    main()
