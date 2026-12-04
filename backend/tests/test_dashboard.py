import csv
import json
from collections import Counter
from pathlib import Path
from shutil import copyfile

import pytest

from app.main import app
from app.services.data_service import DataService, get_data_service
from test_api import anyio_backend, get


ROOT = Path(__file__).resolve().parents[2]
RESULTS = ROOT / "results"


def rows(path: Path):
    with path.open(encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file))


@pytest.fixture
def isolated_results(tmp_path: Path):
    (tmp_path / "modelado").mkdir()
    (tmp_path / "tablas").mkdir()
    for name in ("kmeans_evaluacion", "kmeans_municipios", "kmeans_perfiles"):
        copyfile(RESULTS / "modelado" / f"{name}.csv", tmp_path / "modelado" / f"{name}.csv")
    copyfile(RESULTS / "tablas/municipios.csv", tmp_path / "tablas/municipios.csv")
    app.dependency_overrides[get_data_service] = lambda: DataService(tmp_path)
    try:
        yield tmp_path
    finally:
        app.dependency_overrides.pop(get_data_service, None)


@pytest.mark.anyio
async def test_kmeans_uses_only_csv_and_matches_published_evaluation(isolated_results: Path):
    response = await get("/api/mineria/kmeans")
    assert response.status_code == 200
    body = response.json()
    raw = rows(isolated_results / "modelado/kmeans_evaluacion.csv")
    best = max(raw, key=lambda row: float(row["silueta"]))
    assert body["variables"] == ["pct_fijo", "pct_movil"]
    assert body["k_seleccionado"] == int(best["k"]) == 2
    assert body["k_codo"] == 4
    assert body["silueta_media"] == float(best["silueta"])
    assert body["municipios_analizados"] == len(rows(isolated_results / "tablas/municipios.csv"))
    assert len(body["evaluacion"]) == len(raw)
    assert Counter(item["perfil"] for item in body["municipios"]) == {
        item["perfil"]: item["municipios"] for item in body["perfiles"]
    }


@pytest.mark.anyio
@pytest.mark.parametrize(
    ("file", "field", "replacement"),
    [
        ("kmeans_municipios", "universo", "1"),
        ("kmeans_perfiles", "pct_movil", "99"),
        ("kmeans_evaluacion", "silueta", "NaN"),
        ("kmeans_evaluacion", "inercia", "inf"),
    ],
)
async def test_kmeans_rejects_invalid_or_inconsistent_evidence(isolated_results: Path, file, field, replacement):
    path = isolated_results / "modelado" / f"{file}.csv"
    data = rows(path)
    data[0][field] = replacement
    with path.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(data[0]))
        writer.writeheader()
        writer.writerows(data)
    response = await get("/api/mineria/kmeans")
    assert response.status_code == 503
    assert response.json() == {"detail": "Los artefactos de K-Means faltan o son inconsistentes."}


@pytest.mark.anyio
async def test_kmeans_handles_missing_file(isolated_results: Path):
    (isolated_results / "modelado/kmeans_perfiles.csv").unlink()
    assert (await get("/api/mineria/kmeans")).status_code == 503


@pytest.mark.anyio
async def test_preparation_and_municipality_match_json_and_correspondence():
    preparation = await get("/api/preparacion")
    assert preparation.status_code == 200
    body = preparation.json()
    census = json.loads((RESULTS / "resumen_eda.json").read_text(encoding="utf-8"))
    logistic = json.loads((RESULTS / "modelado/metricas_regresion_logistica.json").read_text(encoding="utf-8"))
    assert body["registros_lapaz"] == census["registros_lapaz"]
    assert body["universo_tic"] == census["universo_tic"]
    assert body["clasificacion_validos"] == logistic["registros"]["registros_target_valido"]
    assert body["clasificacion_validos"] + sum(body["exclusiones_clasificacion"].values()) == body["registros_lapaz"]
    municipalities = await get("/api/conectividad/municipios?limit=100&area=rural")
    assert municipalities.status_code == 200
    correspondence = {row["municipio_codigo"]: row["provincia_codigo"] for row in rows(RESULTS / "tablas/correspondencia_geografica.csv")}
    assert all(correspondence[row["codigo"]] == row["provincia_codigo"] for row in municipalities.json()["items"])


@pytest.mark.anyio
async def test_traceability_serves_all_reference_findings():
    response = await get("/api/trazabilidad")
    assert response.status_code == 200
    data = response.json()["items"]
    reference = rows(ROOT / "docs/metodologia/10_MATRIZ_TRAZABILIDAD.csv")
    assert len(data) == len(reference) == 48
    assert {item["id"]: item["valor"] for item in data} == {
        row["Identificador del resultado"]: float(row["Valor"]) for row in reference
    }
    assert all(item["fuente"] and item["resultado"] and item["limitaciones"] for item in data)
    assert next(item for item in data if item["id"] == "H41-k")["generado_en"] is None


@pytest.mark.anyio
async def test_tree_levels_and_image_serve_only_public_artifacts():
    response = await get("/api/mineria/arbol-clasificacion/niveles")
    assert response.status_code == 200
    tree = response.json()
    raw = json.loads((RESULTS / "graficos/arbol_clasificacion_niveles_0_3.json").read_text(encoding="utf-8"))
    assert tree == raw
    expected = json.loads((RESULTS / "modelado/metricas_arbol_clasificacion.json").read_text(encoding="utf-8"))
    assert tree["nivel"] == 0
    assert tree["casos_train"] == expected["particion"]["train"]

    def verify(node):
        assert 0 <= node["nivel"] <= 3
        children = node["hijos"]
        if children:
            assert len(children) == 2 and not node["truncado"]
            assert sum(child["casos_train"] for child in children) == node["casos_train"]
            assert all(child["nivel"] == node["nivel"] + 1 for child in children)
        for child in children:
            verify(child)

    verify(tree)
    png = await get("/api/graficos/arbol-clasificacion")
    assert png.status_code == 200 and png.headers["content-type"] == "image/png"
    assert png.content == (RESULTS / "graficos/arbol_clasificacion_niveles_0_3.png").read_bytes()
    assert (await get("/api/graficos/vivienda")).status_code == 422
