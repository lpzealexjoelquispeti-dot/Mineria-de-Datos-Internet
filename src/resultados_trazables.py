"""Reconcilia los resultados de una ejecución y genera la matriz de evidencia."""

import csv
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, f1_score, mean_absolute_error, mean_squared_error, precision_score, recall_score, r2_score, roc_auc_score

COLUMNS = ("Identificador del resultado", "Fase CRISP-DM", "Técnica de Minería de Datos", "Hallazgo",
           "Valor", "Unidad de medida", "Fuente de datos", "Notebook o script responsable", "Archivo de resultados",
           "Gráfico correspondiente", "Interpretación", "Limitaciones")


def _invalido(value):
    raise ValueError(f"Constante JSON no estándar: {value}")


def _read_json(path):
    return json.loads(path.read_text(encoding="utf-8"), parse_constant=_invalido)


def _check(observed, reference, label):
    if not np.allclose(observed, reference, rtol=1e-10, atol=1e-10, equal_nan=False):
        raise ValueError(f"Resultados inconsistentes: {label}")


def _clasificar(frame, label):
    y, pred, probability = frame.valor_real, frame[label], frame.probabilidad_acceso_internet
    return {"accuracy": accuracy_score(y, pred), "precision": precision_score(y, pred, zero_division=0),
            "recall": recall_score(y, pred, zero_division=0), "f1": f1_score(y, pred, zero_division=0),
            "roc_auc": roc_auc_score(y, probability)}


def _regresion(real, prediction):
    mse = mean_squared_error(real, prediction)
    return {"mse": mse, "rmse": float(np.sqrt(mse)), "mae": mean_absolute_error(real, prediction),
            "r2": r2_score(real, prediction)}


def evaluar_y_exportar(root: Path, historical: Path | None = None) -> None:
    outputs = root / "results"
    rows, deltas = [], []

    def fila(identifier, phase, technique, finding, value, unit, source, script, result, graph, meaning, limit):
        rows.append((identifier, phase, technique, finding, value, unit, source, script, f"results/{result}", graph, meaning, limit))

    def change(technique, metric, current, previous):
        deltas.append((technique, metric, previous, current, current - previous))

    towns = pd.read_csv(outputs / "tablas/municipios.csv", dtype={"municipio_codigo": str}, encoding="utf-8-sig")
    areas = pd.read_csv(outputs / "tablas/areas.csv", encoding="utf-8-sig").set_index("area_label")
    summary = _read_json(outputs / "resumen_eda.json")
    for table in (towns, areas):
        _check(table.algun_si + table.algun_no + table.algun_sin_especificar, table.universo, "denominadores TIC")
        _check(table.universo.sum(), summary["universo_tic"], "universo TIC")
        _check(table.algun_si / table.universo * 100, table.pct_algun, "porcentajes de acceso")
    total = summary["universo_tic"]
    rural, urban = areas.at["Rural", "pct_algun"], areas.at["Urbana", "pct_algun"]
    _check(urban - rural, summary["brecha_urbano_rural_pp"], "brecha TIC")
    census = "Vivienda_CPV-2024.csv y Diccionario CPV 2024"
    eda_limit = "Declaración censal de 2024. Las tasas no miden causalidad ni calidad del servicio."
    for identifier, finding, value, unit, evidence, graph, meaning in (
        ("universo", "Universo TIC", total, "viviendas", "resumen_eda.json", "graficos/14_algun_internet.png", "Viviendas particulares con personas presentes"),
        ("general", "Algún Internet, universo completo", 100 * towns.algun_si.sum() / total, "%", "tablas/comparacion.csv", "graficos/14_algun_internet.png", "Incluye sin especificar en el denominador"),
        ("determinado", "Algún Internet entre respuestas Sí/No", 100 * towns.algun_si.sum() / (towns.algun_si.sum() + towns.algun_no.sum()), "%", "tablas/comparacion.csv", "graficos/14_algun_internet.png", "Base pertinente a clasificación"),
        ("movil", "Internet móvil", 100 * towns.movil_si.sum() / total, "%", "tablas/comparacion.csv", "graficos/13_internet_movil.png", "Tasa sobre universo TIC"),
        ("fijo", "Internet fijo", 100 * towns.fijo_si.sum() / total, "%", "tablas/comparacion.csv", "graficos/12_internet_fijo.png", "Tasa sobre universo TIC"),
        ("urbana", "Algún Internet urbano", urban, "%", "tablas/areas.csv", "graficos/16_urbano_rural.png", "Tasa sobre viviendas TIC urbanas"),
        ("rural", "Algún Internet rural", rural, "%", "tablas/areas.csv", "graficos/16_urbano_rural.png", "Tasa sobre viviendas TIC rurales"),
        ("brecha", "Brecha urbano-rural", urban - rural, "pp", "tablas/areas.csv", "graficos/16_urbano_rural.png", "Urbana menos rural"),
        ("no_respuesta", "Algún Internet sin especificar", towns.algun_sin_especificar.sum(), "viviendas", "tablas/comparacion.csv", "graficos/14_algun_internet.png", "Quedan en el denominador TIC"),
        ("municipios", "Cobertura municipal", len(towns), "municipios", "tablas/municipios.csv", "graficos/18_ranking_municipios.png", "Municipios en el análisis"),
        ("provincias", "Cobertura provincial", len(pd.read_csv(outputs / "tablas/provincias.csv")), "provincias", "tablas/provincias.csv", "graficos/17_provincias.png", "Provincias en el análisis"),
    ):
        fila(f"EDA-{identifier}", "Comprensión de datos", "EDA", finding, value, unit, census,
             "notebooks/EDA_Internet_LaPaz.ipynb · src/pipeline.py", evidence, f"results/{graph}", meaning, eda_limit)

    previous_split = None
    # La versión histórica de H3.2 tiene NaN en rótulos, no en las métricas que se comparan.
    for short, technique, model, predicted, script, graph in (
        ("H31", "Regresión logística", "regresion_logistica", "predicciones_test.csv.gz",
         "scripts/entrenar_regresion_logistica.py", "Curva ROC del panel de regresión logística"),
        ("H32", "Árbol de clasificación", "arbol_clasificacion", "predicciones_arbol_test.csv.gz",
         "scripts/entrenar_arbol_clasificacion.py", "results/graficos/arbol_clasificacion_niveles_0_3.png"),
    ):
        evidence = f"modelado/metricas_{model}.json"
        model_data = _read_json(outputs / evidence)
        pred = pd.read_csv(outputs / "modelado" / predicted, encoding="utf-8")
        identities = pred[["indice_registro_lapaz", "valor_real"]]
        if len(identities) != model_data["particion"]["test"] or not identities.indice_registro_lapaz.is_unique:
            raise ValueError(f"Partición inconsistente: {short}")
        if previous_split is not None and not identities.equals(previous_split):
            raise ValueError("Los clasificadores no usaron la misma partición")
        previous_split = identities
        thresholds = {"0.50": ("prediccion_umbral_0_5", model_data["metricas"]["test"])}
        if short == "H32":
            thresholds["Youden"] = ("prediccion_umbral_roc", model_data["seleccion_umbral_roc"]["metricas_test"])
        for label, (column, saved) in thresholds.items():
            for metric, value in _clasificar(pred, column).items():
                _check(value, saved[metric], f"{short} {label} {metric}")
                fila(f"{short}-{label}-{metric}", "Evaluación", technique, f"{metric} en test, umbral {label}", value,
                     "proporción", census, script, evidence, graph, "Clase positiva: vivienda con acceso",
                     "División aleatoria por vivienda. Recall y F1 se refieren a la clase positiva.")
                if historical is not None and label == "0.50":
                    previous = json.loads((historical / evidence).read_text(encoding="utf-8"))
                    change(short, metric, value, previous["metricas"]["test"][metric])

    regression_path = "modelado/metricas_arbol_regresion.json"
    regression = _read_json(outputs / regression_path)
    pred = pd.read_csv(outputs / "modelado/predicciones_arbol_regresion_test.csv", dtype={"municipio_codigo": str})
    reference = towns.set_index("municipio_codigo").loc[pred.municipio_codigo, "pct_algun"]
    _check(pred.valor_real, reference, "target observado H3.3")
    variants = regression["comparacion_features"]
    winner = next(item for item in variants if item["seleccionada"])
    h33_limit = "87 municipios, test pequeño y posible dependencia espacial. Generalización limitada a la población estudiada."
    for item in variants:
        fila(f"H33-CV-{item['variante']}", "Modelado", "Árbol municipal", f"MSE CV variante {item['variante']}",
             item["best_mse_cv"], "pp²", census, "scripts/entrenar_arbol_regresion.py", regression_path,
             "results/graficos/regresion_real_vs_predicho.png", "Cinco folds comunes en train", h33_limit)
    baseline = np.full(len(pred), regression["baseline"]["media_train"])
    for label, values, saved in ((winner["variante"], pred.valor_predicho, regression["metricas"]["test"]),
                                  ("base", baseline, regression["baseline"]["metricas_test"])):
        for metric, value in _regresion(pred.valor_real, values).items():
            _check(value, saved[metric], f"H3.3 {label} {metric}")
            fila(f"H33-{label}-{metric}", "Evaluación", "Árbol municipal", f"{metric} en test, {label}", value,
                 {"mse": "pp²", "r2": "adimensional"}.get(metric, "pp"), census, "scripts/entrenar_arbol_regresion.py",
                 regression_path, "results/graficos/regresion_real_vs_predicho.png", "Comparación con media de train", h33_limit)
            if historical is not None and label != "base":
                change("H33", metric, value, _read_json(historical / regression_path)["metricas"]["test"][metric])

    clusters = pd.read_csv(outputs / "modelado/kmeans_municipios.csv", dtype={"municipio_codigo": str})
    profiles = pd.read_csv(outputs / "modelado/kmeans_perfiles.csv").set_index("perfil")
    k_scores = pd.read_csv(outputs / "modelado/kmeans_evaluacion.csv").set_index("k")
    selected = k_scores.silueta.idxmax()
    for column in ("pct_fijo", "pct_movil", "pct_algun", "universo"):
        _check(clusters[column], towns.set_index("municipio_codigo").loc[clusters.municipio_codigo, column], f"K-Means {column}")
    _check(len(clusters), len(towns), "cobertura K-Means")
    _check(clusters.perfil.nunique(), selected, "k efectivo")
    _check(clusters.silueta.mean(), k_scores.loc[selected, "silueta"], "siluetas")
    k_limit = "Validación interna. Un perfil de pocos municipios es sensible a atípicos y a la escala."
    for metric, value, unit in (("k", selected, "perfiles"), ("silueta", k_scores.loc[selected, "silueta"], "adimensional"),
                                ("inercia", k_scores.loc[selected, "inercia"], "unidades estandarizadas²")):
        fila(f"H41-{metric}", "Evaluación", "K-Means", metric, value, unit, "Agregados municipales del EDA",
             "notebooks/H4_1_KMeans_Internet_LaPaz.ipynb · src/kmeans.py", "modelado/kmeans_evaluacion.csv",
             "results/graficos/kmeans_evaluacion.png", "Máxima silueta, codo como diagnóstico", k_limit)
    for profile, values in profiles.iterrows():
        municipal = clusters.loc[clusters.perfil.eq(profile)]
        _check(len(municipal), values.municipios, "tamaño de perfil")
        for column in ("pct_fijo", "pct_movil", "pct_algun"):
            _check(municipal[column].mean(), values[column], f"perfil {profile} {column}")
        for field in ("municipios", "pct_fijo", "pct_movil", "pct_algun"):
            fila(f"H41-P{profile}-{field}", "Evaluación", "K-Means", f"Perfil {profile}, {field}", values[field],
                 "municipios" if field == "municipios" else "%", "Agregados municipales del EDA", "src/kmeans.py",
                 "modelado/kmeans_perfiles.csv", "results/graficos/kmeans_perfiles.png", "Media de municipios del perfil", k_limit)

    export = outputs / "evaluacion"
    export.mkdir(parents=True, exist_ok=True)
    with (export / "matriz_trazabilidad.csv").open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.writer(stream)
        writer.writerow(COLUMNS)
        writer.writerows(rows)
    with (export / "comparacion_historica.csv").open("w", encoding="utf-8-sig", newline="") as stream:
        writer = csv.writer(stream)
        writer.writerow(("tecnica", "metrica", "historico", "actual", "diferencia"))
        writer.writerows(deltas)
