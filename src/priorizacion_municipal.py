"""Diagnóstico reproducible de viviendas sin Internet a escala municipal."""

import json
from pathlib import Path

import matplotlib.pyplot as plt
import pandas as pd


OUTPUTS = Path(__file__).resolve().parents[1] / "outputs"
CODIGO = "municipio_codigo"
TASA = "pct_sin_internet"
CONTEO = "algun_no"


def preparar_ranking(municipios):
    columnas = [CODIGO, "municipio", "universo", CONTEO, "algun_sin_especificar", "validos_algun"]
    ranking = municipios[columnas].copy()
    ranking[TASA] = 100 * ranking[CONTEO] / ranking["universo"]
    ranking["pct_sin_especificar"] = 100 * ranking["algun_sin_especificar"] / ranking["universo"]
    ranking["pct_sin_internet_determinadas"] = (
        100 * ranking[CONTEO] / ranking["validos_algun"].where(ranking["validos_algun"] > 0)
    )
    for posicion, indicador in {
        "puesto_por_tasa": TASA,
        "puesto_por_cantidad": CONTEO,
        "puesto_entre_determinadas": "pct_sin_internet_determinadas",
    }.items():
        ranking[posicion] = ranking[indicador].rank(method="min", ascending=False).astype("Int64")
    ranking["cambio_puesto_por_denominador"] = (
        ranking["puesto_por_tasa"] - ranking["puesto_entre_determinadas"]
    )
    ranking["diferencia_puestos_tasa_cantidad"] = (
        ranking["puesto_por_tasa"] - ranking["puesto_por_cantidad"]
    )
    return ranking.sort_values(["puesto_por_tasa", CODIGO])


def comparar_areas(por_area):
    columnas = {
        "universo": "viviendas",
        "pct_algun": "pct_con_internet",
        "pct_sin_internet": "pct_sin_internet",
    }
    comparacion = por_area.pivot(
        index=[CODIGO, "municipio"], columns="area_label", values=list(columnas)
    ).dropna()
    comparacion.columns = [
        f"{columnas[indicador]}_{area.lower()}" for indicador, area in comparacion.columns
    ]
    comparacion["brecha_acceso_urbano_rural_pp"] = (
        comparacion["pct_con_internet_urbana"] - comparacion["pct_con_internet_rural"]
    )
    return comparacion.reset_index().sort_values(
        ["brecha_acceso_urbano_rural_pp", CODIGO], ascending=[False, True]
    )


def seleccionar_casos(ranking):
    mayor_cantidad = ranking.sort_values(["puesto_por_cantidad", CODIGO]).iloc[0]
    restantes = ranking.loc[ranking[CODIGO] != mayor_cantidad[CODIGO]]
    mayor_tasa = restantes.iloc[0]
    restantes = restantes.loc[restantes[CODIGO] != mayor_tasa[CODIGO]]
    mayor_cambio = restantes.assign(
        cambio=restantes["cambio_puesto_por_denominador"].abs()
    ).sort_values(["cambio", CODIGO], ascending=[False, True]).iloc[0]
    casos = pd.DataFrame([mayor_cantidad, mayor_tasa, mayor_cambio])
    casos["criterio"] = [
        "Mayor cantidad de viviendas sin Internet",
        "Mayor tasa entre los otros municipios",
        "Mayor cambio por denominador entre los casos restantes",
    ]
    casos["siguiente_paso"] = [
        "Identificar zonas internas que concentran más viviendas sin acceso.",
        "Revisar infraestructura y disponibilidad local con fuentes complementarias.",
        "Contrastar el patrón de respuestas sin especificar antes de priorizar.",
    ]
    return casos


def graficar_prioridades(ranking, casos, ruta):
    figura, eje = plt.subplots(figsize=(9, 5), layout="constrained")
    eje.scatter(ranking[TASA], ranking[CONTEO], s=30, color="#92a8b2", alpha=0.7)
    eje.scatter(casos[TASA], casos[CONTEO], s=67, color="#00776a", zorder=3)
    for indice, fila in enumerate(casos.itertuples(index=False)):
        eje.annotate(
            fila.municipio, (fila.pct_sin_internet, fila.algun_no),
            textcoords="offset points", xytext=(6, -12 if indice == 0 else 9), fontsize=8,
        )
    eje.set_yscale("log")
    eje.set_xlabel("Viviendas que declararon no tener Internet (%)")
    eje.set_ylabel("Viviendas que declararon no tener Internet (escala log.)")
    eje.set_title("La prioridad municipal cambia según la tasa o la cantidad", loc="left")
    eje.grid(axis="y", alpha=0.2)
    eje.spines[["top", "right"]].set_visible(False)
    figura.savefig(ruta, dpi=160)
    plt.close(figura)


def ejecutar(outputs=OUTPUTS):
    municipios = pd.read_csv(outputs / "tablas/municipios.csv", dtype={CODIGO: "string"})
    por_area = pd.read_csv(outputs / "tablas/municipios_area.csv", dtype={CODIGO: "string"})
    ranking = preparar_ranking(municipios)
    areas = comparar_areas(por_area)
    casos = seleccionar_casos(ranking)
    top_total = ranking.loc[ranking["puesto_por_tasa"] <= 10, CODIGO]
    top_determinadas = ranking.loc[ranking["puesto_entre_determinadas"] <= 10, CODIGO]
    resumen = {
        "municipios": len(ranking),
        "municipios_con_ambas_areas": len(areas),
        "coincidencias_top_10": len(set(top_total) & set(top_determinadas)),
        "cuantos_top_10_universo": len(top_total),
        "cuantos_top_10_determinadas": len(top_determinadas),
        "mediana_cambio_absoluto_puestos": float(ranking["cambio_puesto_por_denominador"].abs().median()),
        "maximo_cambio_absoluto_puestos": int(ranking["cambio_puesto_por_denominador"].abs().max()),
    }
    destino = outputs / "priorizacion"
    destino.mkdir(parents=True, exist_ok=True)
    ranking.to_csv(destino / "ranking.csv", index=False)
    areas.to_csv(destino / "brechas_por_municipio.csv", index=False)
    casos.to_csv(destino / "casos.csv", index=False)
    (destino / "resumen.json").write_text(json.dumps(resumen, indent=2) + "\n", encoding="utf-8")
    graficar_prioridades(ranking, casos, destino / "tasa_y_cantidad.png")
    return resumen


if __name__ == "__main__":
    print(json.dumps(ejecutar(), indent=2))
