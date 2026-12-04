import pandas as pd
import pytest

from src.decision_tree_regression import DATASET_FEATURES, TARGET
from src.validacion_provincial import PROVINCIA, cargar_municipios, evaluar_por_provincia, resumir


def test_carga_rechaza_cambios_de_universo_o_tasa(tmp_path):
    (tmp_path / "modelado").mkdir()
    (tmp_path / "tablas").mkdir()
    (tmp_path / "modelado/dataset_regresion_municipal.csv").write_text(
        f"municipio_codigo,municipio,{TARGET}\n001,A,40\n", encoding="utf-8"
    )
    (tmp_path / "tablas/correspondencia_geografica.csv").write_text(
        "municipio_codigo,provincia_codigo,provincia\n001,01,P\n", encoding="utf-8"
    )
    ruta = tmp_path / "tablas/municipios.csv"
    ruta.write_text("municipio_codigo,pct_algun\n001,40\n", encoding="utf-8")
    datos = cargar_municipios(tmp_path)
    assert datos["municipio_codigo"].tolist() == ["001"]
    assert datos[PROVINCIA].tolist() == ["01"]
    ruta.write_text("municipio_codigo,pct_algun\n001,39\n", encoding="utf-8")
    with pytest.raises(ValueError, match="tasas observadas"):
        cargar_municipios(tmp_path)
    ruta.write_text("municipio_codigo,pct_algun\n002,40\n", encoding="utf-8")
    with pytest.raises(ValueError, match="conjunto de municipios"):
        cargar_municipios(tmp_path)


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
    assert provincias["sesgo_base_pp"].abs().le(provincias["mae_base_pp"]).all()
    assert (
        resumen["provincias_con_menor_mae_del_arbol"]
        + resumen["provincias_con_menor_mae_de_la_base"]
        + resumen["provincias_con_empate"]
    ) == len(provincias)
