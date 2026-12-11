from pathlib import Path

import numpy as np
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from joblib import load

from app.core.config import settings
from app.main import app


client = TestClient(app)
BASE = dict(urbrur=2, v01_tipoviv=1, v09_energia=1, v19c_compu=2,
            v19d_celular=1, v13_habitac=2, tot_pers=4)


@pytest.mark.parametrize("dispositivos", [(2, 2), (2, 1), (9, 9)])
def test_inferencia_probabilidades_y_ruta(dispositivos):
    entrada = BASE | dict(zip(("v19c_compu", "v19d_celular"), dispositivos, strict=True))
    result = client.post("/api/solucion/vivienda", json=entrada)
    assert result.status_code == 200
    payload = result.json()
    fila = pd.DataFrame([entrada])
    for campo in list(BASE)[:5]:
        fila[campo] = fila[campo].map(lambda v: np.nan if v == 9 else str(v)).astype(object)
    for nombre, archivo, umbral in (("logistica", "regresion_logistica", .50), ("arbol", "arbol_clasificacion", .74)):
        pipeline = load(settings.outputs_dir / "modelos" / f"{archivo}.joblib")
        clases = dict(zip(pipeline.classes_, pipeline.predict_proba(fila)[0], strict=True))
        dato = payload[nombre]
        assert (dato["acceso"], dato["sin_acceso"], dato["umbral"]) == pytest.approx((clases[1], clases[0], umbral))
        assert dato["clasificacion"] == ("acceso" if clases[1] >= umbral else "sin_acceso")
    x = pipeline.named_steps["preprocesador"].transform(fila)
    modelo = pipeline.named_steps["modelo"]
    assert [paso["nodo"] for paso in dato["ruta"]] + [dato["hoja"]["nodo"]] == list(modelo.decision_path(x).indices)
    assert payload["discrepan"] == (payload["logistica"]["clasificacion"] != payload["arbol"]["clasificacion"])
    if dispositivos == (2, 1):
        assert payload["discrepan"]
    if dispositivos == (9, 9):
        assert any(paso["imputado"] for paso in dato["ruta"])


@pytest.mark.parametrize("cambio", [{"urbrur": 3}, {"v01_tipoviv": 7}, {"v09_energia": 9},
    {"v19d_celular": True}, {"v19c_compu": "1"}, {"v13_habitac": 9}, {"tot_pers": 0}, {"v19e_f": 1}])
def test_rechaza_fuera_del_universo_o_diccionario(cambio):
    assert client.post("/api/solucion/vivienda", json=BASE | cambio).status_code == 422


def test_opciones_censales_y_prioridades_publicadas():
    preguntas = client.get("/api/solucion/vivienda").json()
    assert set(preguntas) == set(BASE)
    assert preguntas["v13_habitac"]["opciones"][-1] == {"codigo": 8, "etiqueta": "Ocho o más"}
    assert [i["codigo"] for i in preguntas["v19c_compu"]["opciones"]] == [1, 2, 9]
    municipios = client.get("/api/solucion/territorio").json()["municipios"]
    assert len(municipios) == len({m["codigo"] for m in municipios}) == 87
    assert sum(m["estimacion_prueba"] is not None for m in municipios) == 18
    assert next(m for m in municipios if m["puesto_por_tasa"] == 1)["nombre"] == "Ayata"
    assert next(m for m in municipios if m["puesto_por_cantidad"] == 1)["algun_no"] == 41606


def test_impacto_rural_sobre_universos_reales():
    r = client.post("/api/solucion/impacto", json={"area": "rural", "nuevas_rurales": 40540,
        "objetivo": {"ambito": "rural", "incremento_pp": 10}})
    assert r.status_code == 200
    data = r.json()
    areas = data["tasas"]
    assert data["objetivo"]["necesarias"] == 40540
    assert data["objetivo"]["faltan"] == 0
    assert data["objetivo"]["factible"]
    assert areas["departamento"]["universo"] == 1069838
    assert areas["departamento"]["tasa_propuesta"] == pytest.approx(100 * (748401 + 40540) / 1069838)
    assert areas["departamento"]["sin_especificar"] == 30497
    assert areas["departamento"]["pendientes"] == 290940 - 40540
    assert areas["urbana"]["variacion_pp"] == 0
    assert areas["rural"]["variacion_pp"] == pytest.approx(100 * 40540 / 405391)
    assert data["brecha"]["variacion_pp"] == pytest.approx(-areas["rural"]["variacion_pp"])


def test_objetivo_departamental_con_seleccion_restringida_y_municipios_multiples():
    codigos = ["20502", "21302"]  # Ayata y Umala
    r = client.post("/api/solucion/impacto", json={"municipios": codigos,
        "objetivo": {"ambito": "departamento", "incremento_pp": 10}})
    assert r.status_code == 200
    data = r.json()
    assert data["objetivo"]["necesarias"] == 106984
    assert data["objetivo"]["disponibles"] == 2401 + 1839
    assert not data["objetivo"]["factible"]
    assert data["tasas"]["seleccion"]["universo"] == 3494 + 3921
    assert data["tasas"]["seleccion"]["sin_especificar"] == 243 + 242


@pytest.mark.parametrize("payload", [{"nuevas_rurales": 199067}, {"area": "rural", "nuevas_urbanas": 1},
    {"municipios": ["20502", "20502"]}, {"municipios": ["99999"]}, {"nuevas_rurales": -1}])
def test_impacto_rechaza_escenarios_invalidos(payload):
    assert client.post("/api/solucion/impacto", json=payload).status_code == 422


def test_inferencia_devuelve_503_si_faltan_modelos(tmp_path: Path, monkeypatch):
    from app.services import solucion_service

    monkeypatch.setattr(solucion_service, "_pipeline", lambda _: load(tmp_path / "inexistente.joblib"))
    assert client.post("/api/solucion/vivienda", json=BASE).status_code == 503


def test_trazabilidad_y_cors_para_post():
    assert len(client.get("/api/trazabilidad").json()["items"]) == 48
    preflight = client.options("/api/solucion/vivienda", headers={"Origin": "http://127.0.0.1:5173",
        "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type"})
    assert preflight.status_code == 200
