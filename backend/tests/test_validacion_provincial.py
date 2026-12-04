import csv
from pathlib import Path

import httpx
import pytest
from app.main import app
from app.services.data_service import DataService, get_data_service


RUTA = "/api/mineria/validacion-provincial"
SALIDAS = Path(__file__).resolve().parents[2] / "results" / "validacion_provincial"


@pytest.fixture
def anyio_backend():
    return "asyncio"


@pytest.fixture
async def client():
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://test"
    ) as instance:
        yield instance


@pytest.mark.anyio
async def test_resumen_y_detalle_coinciden_con_los_csv(client):
    response = await client.get(RUTA)
    assert response.status_code == 200
    datos = response.json()
    assert datos["resumen"]["municipios"] == 87
    assert len(datos["provincias"]) == 20
    assert datos["resumen"]["provincias_con_menor_mae_de_la_base"] == 3

    with (SALIDAS / "predicciones.csv").open(encoding="utf-8", newline="") as file:
        murillo = {row["municipio_codigo"]: row for row in csv.DictReader(file) if row["provincia_codigo"] == "201"}
    response = await client.get(f"{RUTA}/201")
    assert response.status_code == 200
    detalle = response.json()
    assert detalle["provincia"]["provincia"] == "Murillo"
    predicciones = detalle["predicciones"]
    assert len(predicciones) == len(murillo) == detalle["provincia"]["municipios"]
    errores = [abs(row["residuo_arbol_pp"]) for row in predicciones]
    assert errores == sorted(errores, reverse=True)
    for row in predicciones:
        esperado = murillo[row["municipio_codigo"]]
        assert row["observado_pp"] == float(esperado["PORCENTAJE_ACCESO_INTERNET"])
        assert row["residuo_arbol_pp"] == pytest.approx(row["pred_arbol_pp"] - row["observado_pp"])


@pytest.mark.anyio
async def test_provincia_desconocida_y_ausencia_de_artefactos(client, tmp_path):
    assert (await client.get(f"{RUTA}/000")).status_code == 404
    app.dependency_overrides[get_data_service] = lambda: DataService(tmp_path)
    try:
        assert (await client.get(RUTA)).status_code == 503
        assert (await client.get(f"{RUTA}/201")).status_code == 503
    finally:
        app.dependency_overrides.pop(get_data_service, None)
