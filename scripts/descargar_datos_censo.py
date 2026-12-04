"""Obtiene los originales CPV 2024. Basado en el descargador de Crisr (8819a14)."""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import tempfile
import urllib.request
import zipfile
from contextlib import contextmanager
from pathlib import Path, PurePosixPath
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data/originales"
MANIFEST = ROOT / "data/manifiestos/integridad_originales.json"
SOURCE_PAGE = "https://cpv2024.ine.gob.bo/index.php/principal/descargas/"
URL = "https://nimbus.ine.gob.bo/index.php/s/qEmK9gnkGCZ3K7D/download"
ZIP_NAME = "Base de datos CSV.zip"
ZIP_BYTES = 430272612
ZIP_SHA256 = "9c41c13e655b99bbe4944801953b70678317e3ae9599f35d791e1262ab372160"


def sha256(path: Path) -> str:
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def comprobar(path: Path, size: int, digest: str) -> None:
    if path.stat().st_size != size or sha256(path) != digest:
        raise ValueError(f"Tamaño o SHA-256 distinto del original: {path}")


def verificar_locales(folder: Path, manifest: Path = MANIFEST, *, completos: bool = True) -> list[dict]:
    records = json.loads(manifest.read_text(encoding="utf-8"))
    missing = []
    for record in records:
        name = record["archivo"]
        if name in (".", "..") or "/" in name or "\\" in name or ":" in name:
            raise ValueError(f"Nombre inválido en el manifiesto: {name}")
        local = folder / name
        if local.is_file():
            comprobar(local, record["bytes"], record["sha256"])
        elif local.exists() or local.is_symlink():
            raise ValueError(f"La ruta no es un archivo ordinario disponible: {local}")
        else:
            missing.append(record)
    if completos and missing:
        raise FileNotFoundError("Faltan originales: " + ", ".join(item["archivo"] for item in missing))
    return missing


class RedireccionINE(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        url = urlsplit(newurl)
        if url.scheme != "https" or url.hostname != "nimbus.ine.gob.bo":
            raise ValueError(f"Redirección fuera del servidor oficial esperado: {newurl}")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


@contextmanager
def archivo_temporal(directory: Path):
    with tempfile.NamedTemporaryFile(dir=directory, suffix=".part", delete=False) as stream:
        path = Path(stream.name)
    try:
        yield path
    finally:
        path.unlink(missing_ok=True)


def descargar(archive: Path) -> None:
    request = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
    opener = urllib.request.build_opener(RedireccionINE())
    print(f"Descarga oficial: {SOURCE_PAGE}", flush=True)
    try:
        with archivo_temporal(archive.parent) as temporary:
            with opener.open(request, timeout=60) as response, temporary.open("wb") as target:
                shutil.copyfileobj(response, target, length=8 * 1024 * 1024)
            comprobar(temporary, ZIP_BYTES, ZIP_SHA256)
            temporary.replace(archive)
    except OSError as error:
        raise RuntimeError(f"Falló la descarga. Obtén el ZIP en {SOURCE_PAGE} y repite con --zip RUTA.") from error


def extraer(archive: Path, folder: Path, missing: list[dict]) -> None:
    comprobar(archive, ZIP_BYTES, ZIP_SHA256)
    with zipfile.ZipFile(archive) as package:
        members = {}
        for member in package.infolist():
            if member.is_dir():
                continue
            name = PurePosixPath(member.filename).name
            if name in members:
                raise ValueError(f"Nombre duplicado en el ZIP: {name}")
            members[name] = member
        for record in missing:
            name = record["archivo"]
            if name not in members or members[name].file_size != record["bytes"]:
                raise ValueError(f"Miembro ausente o de tamaño incorrecto: {name}")
        for record in missing:
            name = record["archivo"]
            with archivo_temporal(folder) as temporary:
                with package.open(members[name]) as source, temporary.open("wb") as target:
                    shutil.copyfileobj(source, target, length=8 * 1024 * 1024)
                comprobar(temporary, record["bytes"], record["sha256"])
                # El temporal y el destino comparten volumen. El enlace falla si ya existe el original.
                (folder / name).hardlink_to(temporary)
            print(f"Extraído y verificado: {name}", flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--datos", type=Path, default=DATA_DIR, help="Carpeta de originales")
    parser.add_argument("--zip", type=Path, help="Copia local del ZIP oficial, incluso con espacios")
    parser.add_argument("--solo-verificar", action="store_true", help="Solo leer y verificar originales")
    args = parser.parse_args()
    try:
        missing = verificar_locales(args.datos, completos=args.solo_verificar)
        if missing:
            args.datos.mkdir(parents=True, exist_ok=True)
            archive = args.zip if args.zip is not None else args.datos / ZIP_NAME
            if args.zip is None and not archive.exists():
                descargar(archive)
            extraer(archive, args.datos, missing)
        print("Los seis originales coinciden con el manifiesto.", flush=True)
    except (OSError, ValueError, RuntimeError, zipfile.BadZipFile) as error:
        parser.exit(1, f"Error: {error}\n")


if __name__ == "__main__":
    main()
