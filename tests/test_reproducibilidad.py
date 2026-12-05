import csv
import json
import zipfile
from pathlib import Path

import pandas as pd
import pytest

from scripts import descargar_datos_censo as census
from scripts.reproducir_proyecto import huellas, ordenar
from src.kmeans import segmentar
from src.resultados_trazables import _check


def test_rutas_publicadas_de_trazabilidad_sin_microdatos():
    root = Path(__file__).resolve().parents[1]
    manifest = json.loads((root / "data/manifiestos/integridad_originales.json").read_text(encoding="utf-8"))
    assert len({entry["archivo"] for entry in manifest}) == 6
    with (root / "docs/metodologia/10_MATRIZ_TRAZABILIDAD.csv").open(encoding="utf-8-sig", newline="") as stream:
        rows = list(csv.DictReader(stream))
    assert rows and len({row["Identificador del resultado"] for row in rows}) == len(rows)
    for row in rows:
        artifact = row["Archivo de resultados"]
        assert artifact.startswith("results/") and (root / artifact).is_file(), artifact
        figure = row["Gráfico correspondiente"]
        if figure.startswith("results/"):
            assert (root / figure).is_file(), figure


def test_zip_verificado_con_nombre_y_ruta_acentuados(tmp_path, monkeypatch):
    local = tmp_path / "fuentes con espacios"
    local.mkdir()
    name = "Vivienda de prueba á.csv"
    content = b"a;b\n1;2\n"
    archive = tmp_path / "paquete con espacios.zip"
    with zipfile.ZipFile(archive, "w") as package:
        package.writestr(f"origen/{name}", content)
    monkeypatch.setattr(census, "ZIP_BYTES", archive.stat().st_size)
    monkeypatch.setattr(census, "ZIP_SHA256", census.sha256(archive))
    import hashlib

    record = {"archivo": name, "bytes": len(content), "sha256": hashlib.sha256(content).hexdigest()}
    manifest = tmp_path / "manifiesto.json"
    manifest.write_text(json.dumps([record], ensure_ascii=False), encoding="utf-8")
    assert census.verificar_locales(local, manifest, completos=False) == [record]
    census.extraer(archive, local, [record])
    assert census.verificar_locales(local, manifest) == []
    with pytest.raises(FileExistsError):
        census.extraer(archive, local, [record])
    assert (local / name).read_bytes() == content
    (local / name).write_bytes(b"modificado")
    with pytest.raises(ValueError, match="distinto"):
        census.verificar_locales(local, manifest)


def test_reutilizacion_preserva_orden_y_detecta_alteracion(tmp_path):
    assert ordenar(["clasificacion", "kmeans"]) == ["eda", "logistica", "clasificacion", "kmeans"]
    assert set(ordenar(["evaluacion"])) == {"eda", "logistica", "clasificacion", "h33", "kmeans", "evaluacion"}
    evidence = tmp_path / "métricas.json"
    evidence.write_text("{}", encoding="utf-8")
    before = huellas(tmp_path)
    evidence.write_text('{"validacion":true}', encoding="utf-8")
    assert huellas(tmp_path) != before
    with pytest.raises(ValueError, match="inconsistentes"):
        _check([25, 75], [30, 70], "porcentajes")


def test_kmeans_determinista_sin_usar_acceso_combinado_en_el_ajuste():
    municipalities = pd.read_csv(Path(__file__).resolve().parents[1] / "results/tablas/municipios.csv",
                                 dtype={"municipio_codigo": str}, encoding="utf-8-sig")
    from threadpoolctl import threadpool_limits

    with threadpool_limits(limits=1):
        scores, assignments, profiles, _, selected, _ = segmentar(municipalities)
        reordered = municipalities.sample(frac=1, random_state=33).assign(pct_algun=50.0)
        alternative, updated, _, _, other_selected, _ = segmentar(reordered)
    pd.testing.assert_frame_equal(scores, alternative)
    assert selected == other_selected and profiles.municipios.sum() == len(municipalities)
    assert assignments.distancia_centroide.equals(updated.distancia_centroide)
    assert assignments.silueta.mean() == pytest.approx(scores.silueta.max())
