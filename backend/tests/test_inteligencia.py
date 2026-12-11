from math import exp

import pandas as pd
import pytest
from fastapi.testclient import TestClient
from joblib import load

from app.core.config import settings
from app.main import app


client = TestClient(app)


def test_panorama_concilia_universos_denominadores_y_perfiles():
    respuesta = client.get("/api/inteligencia/panorama")
    assert respuesta.status_code == 200
    data = respuesta.json()
    assert len(data["filas"]) == 87 and len(data["provincias"]) == 20
    assert sorted(perfil["municipios"] for perfil in data["kmeans"]["perfiles"]) == [2, 85]
    conteo = data["resumen"]
    assert conteo["universo"] == 1069838
    assert conteo["algun_si"] + conteo["algun_no"] + conteo["algun_sin_especificar"] == conteo["universo"]
    assert conteo["pct_sin_equipado"] == pytest.approx(100 * 206437 / 290940)
    assert conteo["personas_por_vivienda_sin"] == pytest.approx(680504 / 290940)
    assert conteo["pct_sin_determinadas"] == pytest.approx(100 * 290940 / (748401 + 290940))
    assert next(fila for fila in data["filas"] if fila["puestos"]["pct_sin"] == 1)["nombre"] == "Ayata"
    assert next(fila for fila in data["filas"] if fila["puestos"]["algun_no"] == 1)["indicadores"]["algun_no"] == 41606
    filtro = client.get("/api/inteligencia/panorama?nivel=provincia&provincia=201&area=rural").json()
    assert [fila["codigo"] for fila in filtro["filas"]] == ["201"]
    assert filtro["resumen"]["personas_sin"] < filtro["departamento"]["personas_sin"] == 479214
    assert client.get("/api/inteligencia/panorama?provincia=999").status_code == 422


def test_arbol_municipal_usa_particion_y_pipeline_oficiales():
    predicciones = client.get("/api/inteligencia/residuos").json()["municipios"]
    reserva = [p for p in predicciones if p["particion"] == "prueba"]
    assert len(reserva) == 18 and len(predicciones) - len(reserva) == 69
    caso = reserva[0]
    payload = client.get(f"/api/inteligencia/municipio/{caso['codigo']}/modelo").json()
    pipeline = load(settings.outputs_dir / "modelos/arbol_regresion.joblib")
    fila = pd.DataFrame([payload["variables"]])
    x = pipeline.named_steps["imputador"].transform(fila)
    ruta = pipeline.named_steps["modelo"].decision_path(x).indices
    assert payload["variante"] == "B"
    assert payload["estimado"] == pytest.approx(float(pipeline.predict(fila)[0]))
    assert payload["residuo"] == pytest.approx(payload["observado"] - payload["estimado"])
    assert [n["nodo"] for n in payload["ruta"]] + [payload["hoja"]] == list(ruta)
    assert client.get("/api/inteligencia/municipio/99999/modelo").status_code == 404


def test_logit_aditivo_y_ruta_explican_la_discrepancia_por_umbral():
    entrada = dict(urbrur=2, v01_tipoviv=1, v09_energia=1, v19c_compu=2,
                   v19d_celular=1, v13_habitac=2, tot_pers=4)
    datos = client.post("/api/solucion/vivienda", json=entrada).json()
    logistica, arbol = datos["logistica"], datos["arbol"]
    local = logistica
    assert local["intercepto"] + sum(c["logit"] for c in local["contribuciones"]) == pytest.approx(local["logit"])
    assert 1 / (1 + exp(-local["logit"])) == pytest.approx(logistica["acceso"])
    assert set(entrada) == {c["variable"] for c in local["contribuciones"]}
    assert .5 < arbol["acceso"] < arbol["umbral"] == .74
    assert logistica["acceso"] > logistica["umbral"] == .5 and datos["discrepan"]
    assert [p["siguiente"] for p in arbol["ruta"]] == [p["nodo"] for p in arbol["ruta"][1:]] + [arbol["hoja"]["nodo"]]


def test_presupuesto_comun_y_estrategias_sin_duplicados():
    respuesta = client.post("/api/inteligencia/estrategias", json={"conexiones": 3000, "objetivo": {"ambito": "rural", "incremento_pp": 1}})
    assert respuesta.status_code == 200
    escenarios = respuesta.json()["escenarios"]
    tasas = {e["tasas"]["departamento"]["tasa_propuesta"] for e in escenarios}
    assert len(tasas) == 1 and tasas.pop() == pytest.approx(100 * (748401 + 3000) / 1069838)
    assert {e["tasas"]["departamento"]["sin_especificar"] for e in escenarios} == {30497}
    assert {e["tasas"]["departamento"]["pendientes"] for e in escenarios} == {290940 - 3000}
    assert len({e["brecha"]["propuesta"] for e in escenarios}) > 1
    assert next(e for e in escenarios if e["id"] == "equipamiento")["personas_elegibles"] == 495499
    assert next(e for e in escenarios if e["id"] == "rural")["areas"] == {"rural": 3000}
    for e in escenarios:
        assert sum(f["nuevas"] for f in e["asignaciones"]) == 3000
        assert len({(f["codigo"], f["area"]) for f in e["asignaciones"]}) == len(e["asignaciones"])
        assert all(f["nuevas"] <= f["elegibles"] for f in e["asignaciones"])
        assert e["objetivo"]["necesarias"] == 4054 and e["personas_estimadas"] > 0


@pytest.mark.parametrize("entrada", [dict(conexiones=1000000), dict(municipios=["20101", "20101"]),
                        dict(area="urbana", conexiones=1), dict(estrategias=["personas", "personas"]),
                        dict(provincia="999"), dict(municipios=["20101"], provincia="202")])
def test_estrategias_invalidas(entrada):
    assert client.post("/api/inteligencia/estrategias", json=entrada).status_code == 422
