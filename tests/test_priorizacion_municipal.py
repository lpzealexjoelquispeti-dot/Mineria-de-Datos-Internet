import pandas as pd

from src.priorizacion_municipal import comparar_areas, preparar_ranking


def test_ranking_distingue_tasa_cantidad_y_denominador():
    viviendas = pd.DataFrame(
        [
            ("01", "A", 1000, 240, 100, 900),
            ("02", "B", 100, 40, 0, 100),
            ("03", "C", 100, 23, 50, 50),
        ],
        columns=["municipio_codigo", "municipio", "universo", "algun_no",
                 "algun_sin_especificar", "validos_algun"],
    )
    ranking = preparar_ranking(viviendas).set_index("municipio_codigo")

    assert ranking.loc["01", "puesto_por_cantidad"] == 1
    assert ranking.loc["02", "puesto_por_tasa"] == 1
    assert ranking.loc["03", "puesto_entre_determinadas"] == 1
    assert ranking.loc["03", "pct_sin_internet"] == 23
    assert ranking.loc["03", "pct_sin_internet_determinadas"] == 46


def test_brecha_interna_requiere_datos_rurales_y_urbanos():
    areas = pd.DataFrame(
        [
            ("01", "A", "Urbana", 1000, 85, 14),
            ("01", "A", "Rural", 100, 45, 49),
            ("02", "B", "Rural", 20, 55, 40),
        ],
        columns=["municipio_codigo", "municipio", "area_label", "universo",
                 "pct_algun", "pct_sin_internet"],
    )
    comparacion = comparar_areas(areas)

    assert comparacion["municipio_codigo"].tolist() == ["01"]
    assert comparacion["brecha_acceso_urbano_rural_pp"].tolist() == [40]
