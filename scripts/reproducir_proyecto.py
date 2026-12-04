"""Ejecuta y registra el flujo CPV 2024 sin escribir sobre outputs/ del repositorio."""

from __future__ import annotations

import argparse
import json
import os
import platform
import re
import sys
import time
from datetime import datetime, timezone
from importlib.metadata import version
from pathlib import Path

from scripts.descargar_datos_censo import DATA_DIR, MANIFEST, ROOT, sha256, verificar_locales

DEPENDENCIES = {
    "eda": (), "logistica": ("eda",), "clasificacion": ("logistica",),
    "h33": ("eda",), "kmeans": ("eda",),
    "evaluacion": ("clasificacion", "h33", "kmeans"),
}


def ordenar(requested: list[str]) -> list[str]:
    ordered = []

    def agregar(name):
        if name not in ordered:
            for dependency in DEPENDENCIES[name]:
                agregar(dependency)
            ordered.append(name)

    for name in requested:
        agregar(name)
    return ordered


def huellas(directory: Path) -> dict[str, str]:
    return {file.relative_to(directory).as_posix(): sha256(file)
            for file in sorted(directory.rglob("*")) if file.is_file()}


def ejecutar_etapa(name: str, out: Path, data: Path) -> None:
    if name == "eda":
        from src.pipeline import build_outputs
        build_outputs(out, source_dir=data)
        from src.graficos_eda import graficar
        graficar(out)
    elif name == "logistica":
        from src.logistic_regression import ejecutar_entrenamiento
        ejecutar_entrenamiento(out, source_dir=data)
    elif name == "clasificacion":
        from src.decision_tree_classification import ejecutar_entrenamiento
        ejecutar_entrenamiento(out, source_dir=data)
    elif name == "h33":
        from src.decision_tree_regression import ejecutar_entrenamiento
        ejecutar_entrenamiento(out, source_dir=data, informar=True)
    elif name == "kmeans":
        from src.kmeans import ejecutar
        print(ejecutar(out), flush=True)
    elif name == "evaluacion":
        from src.resultados_trazables import evaluar_y_exportar
        evaluar_y_exportar(out, ROOT / "outputs")


def guardar(path: Path, state: dict) -> None:
    temporary = path.with_suffix(".tmp")
    temporary.write_text(json.dumps(state, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf-8")
    temporary.replace(path)


def ejecutar(out: Path, data: Path, stages: list[str], jobs: int) -> None:
    from threadpoolctl import threadpool_limits

    os.environ.setdefault("MPLBACKEND", "Agg")
    os.environ["LOKY_MAX_CPU_COUNT"] = str(jobs)
    out.mkdir(parents=True, exist_ok=True)
    progress = out / "ejecucion.json"
    lock = out / ".en_progreso"
    lock.mkdir()
    try:
        source_paths = sorted([*(ROOT / "src").glob("*.py"), *(ROOT / "scripts").glob("*.py"),
                               MANIFEST, ROOT / "requirements.txt"])
        fingerprint = {
            "codigo": {p.relative_to(ROOT).as_posix(): sha256(p) for p in source_paths},
            "python": platform.python_version(), "plataforma": platform.platform(),
            "bibliotecas": {name: version(name) for name in
                            ("numpy", "pandas", "scipy", "scikit-learn", "statsmodels", "matplotlib",
                             "openpyxl", "joblib", "threadpoolctl")},
        }
        artifacts = out / "outputs"
        state = {"entorno": fingerprint, "fuentes": str(data), "etapas": {}, "archivos": {}}
        if progress.exists():
            state = json.loads(progress.read_text(encoding="utf-8"))
            if (state["entorno"] != fingerprint
                    or any(item["estado"] != "completada" for item in state["etapas"].values())
                    or huellas(artifacts) != state["archivos"]):
                raise ValueError("Ejecución previa incompatible, incompleta o alterada. Usa otro --id para conservarla.")
        elif artifacts.exists():
            raise ValueError("Ya existen salidas sin registro. Usa otro --id para conservarlas.")
        with threadpool_limits(limits=1):
            pending = [name for name in stages if name not in state["etapas"]]
            for name in stages:
                if name not in pending:
                    print(f"{name}: reutilizada", flush=True)
                    continue
                event = {"inicio_utc": datetime.now(timezone.utc).isoformat(), "estado": "en ejecución"}
                state["etapas"][name] = event
                start = time.perf_counter()
                guardar(progress, state)
                print(f"{name}: iniciada", flush=True)
                try:
                    if name == pending[0]:
                        verificar_locales(data)
                    ejecutar_etapa(name, out, data)
                    state["archivos"] = huellas(artifacts)
                    event["estado"] = "completada"
                except BaseException as error:
                    event.update(estado="error", error=f"{type(error).__name__}: {error}")
                    raise
                finally:
                    event["segundos"] = round(time.perf_counter() - start, 3)
                    guardar(progress, state)
                print(f"{name}: completada en {event['segundos']} s", flush=True)
    finally:
        lock.rmdir()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--id", default=datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ"))
    parser.add_argument("--datos", type=Path, default=DATA_DIR)
    parser.add_argument("--etapas", choices=tuple(DEPENDENCIES), nargs="+", default=["evaluacion"])
    parser.add_argument("--jobs", type=int, default=4)
    args = parser.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,63}", args.id) or args.jobs < 1:
        parser.error("Usa un identificador simple y al menos un proceso")
    directory = ROOT / "ejecuciones" / args.id
    print(f"Salida: {directory}", flush=True)
    try:
        ejecutar(directory, args.datos.resolve(), ordenar(args.etapas), args.jobs)
    except (OSError, ValueError, RuntimeError) as error:
        print(f"Error: {error}", file=sys.stderr)
        raise SystemExit(1) from error


if __name__ == "__main__":
    main()
