import pandas as pd
import pytest

from src.decision_tree_regression import DATASET_FEATURES, TARGET
from src.validacion_provincial import PROVINCIA, evaluar_por_provincia, resumir


def test_reserva_la_provincia_completa_para_ambos_modelos():
    filas = []
    for provincia in range(4):
        for municipio in range(3):
            valor = 20 + provincia * 15 + municipio
            filas.append({
                **dict.fromkeys(DATASET_FEATURES, valor),
                "municipio_codigo": f"{provincia}{municipio}",
                "municipio": f"Municipio {provincia}{municipio}",
                PROVINCIA: str(provincia),
                "provincia": f"Provincia {provincia}",
                TARGET: valor,
            })
    datos = pd.DataFrame(filas)
    detalle, ajustes = evaluar_por_provincia(
        datos, grid={"modelo__max_depth": [1], "modelo__min_samples_leaf": [2]}
    )
    assert detalle["municipio_codigo"].tolist() == datos["municipio_codigo"].tolist()
    assert ajustes["provincias_entrenamiento"].tolist() == [3] * 4
    assert ajustes["municipios_prueba"].tolist() == [3] * 4
    for provincia, prueba in detalle.groupby(PROVINCIA):
        train = datos.loc[datos[PROVINCIA] != provincia, TARGET]
        assert prueba["pred_base_pp"].tolist() == pytest.approx([train.mean()] * len(prueba))
        assert prueba["pred_arbol_pp"].between(train.min(), train.max()).all()

    provincias, resumen = resumir(detalle)
    assert resumen["municipios"] == 12
    assert resumen["provincias"] == 4
    assert resumen["base"]["mae"] == pytest.approx(provincias["mae_base_pp"].mean())
