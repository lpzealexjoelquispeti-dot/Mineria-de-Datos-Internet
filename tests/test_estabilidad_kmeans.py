import pandas as pd
from sklearn.preprocessing import StandardScaler

from src.estabilidad_kmeans import ajustar, describir_perfiles


def test_ajuste_reporta_tamanos_y_perfiles_en_porcentajes_originales():
    municipios = pd.DataFrame(
        [
            ("A", 2, 30, 32),
            ("B", 4, 40, 44),
            ("C", 52, 76, 90),
            ("D", 48, 72, 83),
        ],
        columns=["municipio", "pct_fijo", "pct_movil", "pct_algun"],
        index=["01", "02", "03", "04"],
    )

    asignaciones, metricas = ajustar(municipios, StandardScaler(), k=2)
    perfiles, detalle = describir_perfiles(municipios, asignaciones)

    assert asignaciones.index.equals(municipios.index)
    assert metricas["menor_grupo"] == 2
    assert metricas["silueta"] > 0.85
    assert sorted(perfiles["pct_fijo"]) == [3, 50]
    assert set(perfiles["municipio_representativo"]) <= set(municipios["municipio"])
    assert len(detalle) == 4
