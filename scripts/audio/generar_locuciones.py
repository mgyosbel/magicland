"""Pregraba las Locuciones de todos los Grimorios en public/audio/locuciones/<id>.mp3 y escribe el manifiesto.

Recorre src/contenido/grimorios/*.json, reúne sus Locuciones (la lista `audio`, los textos de los Grados de `clasificar` y `corregir` las frases de las Estampas y de los Capítulos; igual que
`locucionesDe` en src/contenido/locuciones.ts) y genera solo los clips que faltan.
También narra el Prólogo (src/contenido/prologo.json) con la voz del narrador en public/audio/prologo.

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
# Narrador del Prólogo: voz distinta del Eco del Mago.
VOZ_NARRADOR = "es-ES-XimenaNeural"
GENEROS = ("chica", "chico")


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


def _textos(lista, campo: str) -> list[str]:
    if not isinstance(lista, list):
        return []
    return [x[campo] for x in lista if isinstance(x, dict) and isinstance(x.get(campo), str) and x[campo].strip()]


def _textos_elegir(preguntas) -> list[str]:
    if not isinstance(preguntas, list):
        return []
    return [t for q in preguntas if isinstance(q, dict) for t in _textos([q], "enunciado") + _textos(q.get("opciones"), "texto")]


def _consigna_frio_calor(modo: str, c: dict) -> str:
    """Igual que `consigna` en src/mecanicas/frio-calor/generador.ts."""
    desde = f"{c['desde']['articulo']} {c['desde']['nombre']}"
    if modo == "convertir":
        return f"Convierte {desde} en {c['hacia']['nombre']}."
    return f"¿Qué pasa si {'enfrías' if c['accion'] == 'frio' else 'calientas'} {desde}?"


def _textos_frio_calor(modo, casos) -> list[str]:
    if modo not in ("convertir", "predecir") or not isinstance(casos, list):
        return []
    return [_consigna_frio_calor(modo, c) for c in casos]


def locuciones_de_grado(grado: dict) -> list[dict]:
    """Igual que `locucionesDeGrado` en src/contenido/locuciones.ts: lo que lee el botón 🔊."""
    p = grado.get("parametros") or {}
    mecanica = grado.get("mecanica")
    lista = (
        _textos(p.get("retos"), "texto") if mecanica == "clasificar"
        else _textos(p.get("carteles"), "oracion") if mecanica == "corregir"
        else _textos_elegir(p.get("preguntas")) if mecanica == "elegir"
        else _textos_frio_calor(p.get("modo"), p.get("casos")) if mecanica == "frio-calor"
        else []
    )
    return [{"texto": t, "idioma": "es"} for t in lista]


def locuciones_de(grimorio: dict) -> dict[str, dict]:
    resultado: dict[str, dict] = {}
    de_grados = [l for h in grimorio.get("habilidades") or [] for g in h.get("grados") or [] for l in locuciones_de_grado(g)]
    de_estampas = [e["frase"] for i in grimorio.get("islas") or [] for e in ((i.get("rincon") or {}).get("estampas") or [])]
    de_capitulos = [p["frase"] for i in grimorio.get("islas") or [] for p in ((i.get("capitulo") or {}).get("paginas") or [])]
    for l in (grimorio.get("audio") or []) + de_grados + de_estampas + de_capitulos:
        texto, idioma = normalizar_texto(l["texto"]), l["idioma"]
        if idioma not in VOCES:
            raise SystemExit(f"Idioma desconocido en {grimorio.get('id')}: {idioma}")
        resultado.setdefault(id_locucion(texto, idioma), {"idioma": idioma, "texto": texto})
    return resultado


def resolver_genero(texto: str, genero: str) -> str:
    """Igual que `resolverGenero` en src/domain/perfil: `{femenino|masculino}`."""
    return re.sub(r"\{([^{}|]*)\|([^{}|]*)\}", lambda m: m.group(1) if genero == "chica" else m.group(2), texto)


def locuciones_del_prologo(prologo: dict) -> dict[str, dict]:
    """Igual que `locucionesDelPrologo` en src/contenido/prologo.ts: un clip por Género solo si cambia el texto."""
    resultado: dict[str, dict] = {}
    for pagina in prologo["paginas"]:
        for genero in GENEROS:
            texto = normalizar_texto(resolver_genero(pagina["texto"], genero))
            resultado.setdefault(id_locucion(texto, "es"), {"idioma": "es", "texto": texto})
    return resultado


def comprobar_ids(fixture: Path) -> None:
    casos = json.loads(fixture.read_text(encoding="utf-8"))
    fallos = [c for c in casos if id_locucion(c["texto"], c["idioma"]) != c["id"]]
    for c in fallos:
        print(f"DISTINTO  {c!r} → {id_locucion(c['texto'], c['idioma'])}")
    if fallos:
        raise SystemExit(1)
    print(f"{len(casos)} ids coinciden con TypeScript.")


async def generar(pendientes: dict[str, dict], salida: Path, tmp: Path, voz: str | None = None):
    async def uno(lid: str, l: dict):
        crudo = tmp / f"{lid}.mp3"
        await sintetizar(l["texto"], voz or VOCES[l["idioma"]], crudo)
        destino = salida / f"{lid}.mp3"
        return lid, recortar_y_codificar(crudo, destino), destino.stat().st_size

    return await en_paralelo([uno(lid, l) for lid, l in pendientes.items()])


def main() -> None:
    parser = argparse.ArgumentParser(description="Pregraba las Locuciones de los Grimorios.")
    parser.add_argument("--grimorios", default="src/contenido/grimorios/*.json")
    parser.add_argument("--salida", default="public/audio/locuciones")
    parser.add_argument("--prologo", default="src/contenido/prologo.json")
    parser.add_argument("--salida-prologo", default="public/audio/prologo")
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

    sincronizar(locuciones, Path(args.salida), args.limpiar)
    prologo = json.loads(Path(args.prologo).read_text(encoding="utf-8"))
    sincronizar(locuciones_del_prologo(prologo), Path(args.salida_prologo), args.limpiar, VOZ_NARRADOR)


def sincronizar(locuciones: dict[str, dict], salida: Path, limpiar: bool, voz: str | None = None) -> None:
    salida.mkdir(parents=True, exist_ok=True)
    for archivo in sorted(salida.glob("*.mp3")):
        if archivo.stem not in locuciones:
            if limpiar:
                archivo.unlink()
                print(f"eliminado  {archivo.name}")
            else:
                print(f"huérfano   {archivo.name} (usa --limpiar para borrarlo)")

    pendientes = {lid: l for lid, l in locuciones.items() if not (salida / f"{lid}.mp3").exists()}
    with tempfile.TemporaryDirectory(prefix="magicland-locuciones-") as tmp:
        for lid, dur, tam in asyncio.run(generar(pendientes, salida, Path(tmp), voz)):
            print(f"generado   {lid}  {dur:5.2f}s  {tam:6d} B")

    manifiesto = {"version": 1, "locuciones": dict(sorted(locuciones.items()))}
    (salida / "manifest.json").write_text(json.dumps(manifiesto, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(locuciones)} Locuciones ({len(pendientes)} nuevas) → {salida / 'manifest.json'}")


if __name__ == "__main__":
    main()
