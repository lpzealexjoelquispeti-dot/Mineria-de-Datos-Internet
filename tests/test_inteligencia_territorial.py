import json
from pathlib import Path

import pandas as pd
import pytest

from src.inteligencia_territorial import EQUIPOS_DISJUNTOS, GEOGRAFIA, agregar_bloque, conciliar


RAIZ = Path(__file__).resolve().parents[1]


def test_cruces_disjuntos_y_validez_de_personas():
    base = dict(idep="02", iprov="01", imun="01", urbrur="2", v19e_f="2", v19e_inetfijo="2",
                v19f_inetmovil="2", v09_energia="1")
    combinaciones = [("1", "1", "4"), ("1", "2", "3"), ("2", "1", "1"), ("2", "2", "0"),
                     ("1", "9", "2"), ("9", "", ""), ("2", "2", "2.5")]
    filas = [dict(base, v19d_celular=cel, v19c_compu=compu, tot_pers=n) for cel, compu, n in combinaciones]
    filas += [dict(filas[0], v19e_f="1", v19f_inetmovil="1"), dict(filas[0], v19e_f="9", tot_pers="3")]
    agregado, calidad = agregar_bloque(pd.DataFrame(filas, dtype="string"))
    celda = agregado.loc[("20101", "rural")]
    assert [celda[f"sin_{c}"] for c in EQUIPOS_DISJUNTOS] == [1, 1, 1, 2, 1, 1]
    assert (celda.algun_no, celda.sin_celular, celda.sin_computadora, celda.sin_equipado) == (7, 3, 2, 4)
    assert (celda.sin_equipado_energia, celda.movil_sin_fijo, celda.algun_sin_especificar) == (4, 1, 1)
    assert (celda.personas_con, celda.personas_sin, celda.personas_ind, celda.sin_personas_validas) == (4, 10, 3, 4)
    assert calidad == {"tot_pers_vacio": 1, "tot_pers_cero": 1, "tot_pers_otro_invalido": 1}
    with pytest.raises(ValueError, match="histórico"):
        agregar_bloque(pd.DataFrame([dict(filas[0], v19e_f="0")], dtype="string"))


def test_artefactos_conciliados_y_geografia_sin_identificadores():
    carpeta = RAIZ / "results/inteligencia"
    datos = pd.read_csv(carpeta / "municipio_area.csv", dtype={"municipio_codigo": "string"}).set_index(GEOGRAFIA)
    meta = json.loads((carpeta / "metadatos.json").read_text(encoding="utf-8"))
    mapa = json.loads((RAIZ / "frontend/public/mapas/la-paz-municipios.json").read_text(encoding="utf-8"))
    conciliar(datos, RAIZ)
    assert len(datos) == 126 and datos.index.is_unique
    assert set(datos.index.get_level_values(0)) == set(mapa["formas"])
    assert "i00" not in datos.columns and "i00" not in meta["variables"]
    assert datos.sum().to_dict() == meta["conteos_control"]
    assert (datos.personas_sin.sum(), datos.sin_equipado.sum(), datos.sin_equipado_personas.sum()) == (680504, 206437, 495499)
    assert datos.groupby("area").personas_sin.sum().to_dict() == {"rural": 479214, "urbana": 201290}
    assert not datos[["con_personas_validas", "sin_personas_validas", "ind_personas_validas",
                      "sin_equipado_personas_validas"]].apply(lambda c: c.between(1, 4)).any().any()
