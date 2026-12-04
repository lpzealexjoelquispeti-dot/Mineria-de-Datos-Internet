"""Evalúa el árbol municipal al reservar una provincia completa por prueba."""

import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.dummy import DummyRegressor
from sklearn.model_selection import GridSearchCV, GroupKFold, LeaveOneGroupOut

from src.decision_tree_regression import (
    FEATURE_SETS,
    SCORING,
    TARGET,
    calcular_metricas,
    crear_pipeline,
    seleccionar_predictores,
    seleccionar_variante,
)
import matplotlib.pyplot as plt


OUTPUTS = Path(__file__).resolve().parents[1] / "results"
CODIGO = "municipio_codigo"
PROVINCIA = "provincia_codigo"
GRID = {
    "modelo__max_depth": [1, 2, 3, 5],
    "modelo__min_samples_leaf": [2, 4, 8],
}


def cargar_municipios(outputs):
    datos = pd.read_csv(
        outputs / "modelado/dataset_regresion_municipal.csv", dtype={CODIGO: "string"}
    )
    catalogo = pd.read_csv(
        outputs / "tablas/correspondencia_geografica.csv",
        usecols=[CODIGO, PROVINCIA, "provincia"],
        dtype={CODIGO: "string", PROVINCIA: "string"},
    )
    eda = pd.read_csv(
        outputs / "tablas/municipios.csv",
        usecols=[CODIGO, "pct_algun"],
        dtype={CODIGO: "string"},
    )
    datos = datos.merge(catalogo, on=CODIGO, how="left", validate="one_to_one")
    if datos.empty or datos[[CODIGO, PROVINCIA, "provincia"]].isna().any().any():
        raise ValueError("Cada municipio evaluado requiere un código y una provincia oficial.")
    if not np.isfinite(datos[TARGET]).all() or not datos[TARGET].between(0, 100).all():
        raise ValueError("La tasa observada debe estar entre 0 y 100.")
    control = datos[[CODIGO, TARGET]].merge(
        eda, on=CODIGO, how="outer", indicator=True, validate="one_to_one"
    )
    if not control["_merge"].eq("both").all():
        raise ValueError("La validación y el EDA deben contener el mismo conjunto de municipios.")
    if not np.allclose(control[TARGET], control["pct_algun"], atol=1e-8, rtol=0):
        raise ValueError("Hay tasas observadas que difieren del EDA municipal.")
    return datos.sort_values(CODIGO).reset_index(drop=True)


def ajustar_en_provincias_entrenamiento(train, grid):
    grupos = train[PROVINCIA]
    # Generar los pares una vez y reutilizarlos para que A y B sean comparables.
    cv = GroupKFold(n_splits=min(5, grupos.nunique()))
    divisiones = list(cv.split(train, groups=grupos))
    ajustes = {}
    resultados = []
    for variante in ("A", "B"):
        x = seleccionar_predictores(train, FEATURE_SETS[variante])
        busqueda = GridSearchCV(
            crear_pipeline(), grid, cv=divisiones, scoring=SCORING, error_score="raise"
        )
        busqueda.fit(x, train[TARGET])
        ajustes[variante] = busqueda
        resultados.append({"variante": variante, "best_mse_cv": -float(busqueda.best_score_)})
    seleccion = seleccionar_variante(resultados, incluir_variante_c=False)
    return ajustes[seleccion["variante"]], seleccion


def evaluar_por_provincia(datos, grid=GRID):
    if datos[PROVINCIA].nunique() < 3:
        raise ValueError("Se necesitan al menos tres provincias para la evaluación anidada.")
    predicciones, ajustes = [], []
    for i_train, i_test in LeaveOneGroupOut().split(datos, groups=datos[PROVINCIA]):
        train = datos.iloc[i_train]
        test = datos.iloc[i_test]
        busqueda, seleccion = ajustar_en_provincias_entrenamiento(train, grid)
        variables = seleccion["variables"]
        x_train = seleccionar_predictores(train, variables)
        x_test = seleccionar_predictores(test, variables)
        base = DummyRegressor(strategy="mean").fit(x_train, train[TARGET])

        resultado = test[[CODIGO, "municipio", PROVINCIA, "provincia", TARGET]].copy()
        resultado["pred_arbol_pp"] = busqueda.predict(x_test)
        resultado["pred_base_pp"] = base.predict(x_test)
        for modelo in ("arbol", "base"):
            error = resultado[f"pred_{modelo}_pp"] - resultado[TARGET]
            resultado[f"residuo_{modelo}_pp"] = error
            resultado[f"error_abs_{modelo}_pp"] = error.abs()
        predicciones.append(resultado)

        ajustes.append({
            PROVINCIA: test[PROVINCIA].iat[0],
            "provincia": test["provincia"].iat[0],
            "municipios_prueba": len(test),
            "provincias_entrenamiento": train[PROVINCIA].nunique(),
            "variante": seleccion["variante"],
            "profundidad_maxima": busqueda.best_params_["modelo__max_depth"],
            "min_municipios_hoja": busqueda.best_params_["modelo__min_samples_leaf"],
            "mse_cv_entrenamiento_pp2": -float(busqueda.best_score_),
        })
    detalle = pd.concat(predicciones, ignore_index=True).sort_values(CODIGO)
    return detalle.reset_index(drop=True), pd.DataFrame(ajustes)


def resumir(detalle):
    por_provincia = detalle.groupby([PROVINCIA, "provincia"], as_index=False).agg(
        municipios=(CODIGO, "size"),
        mae_arbol_pp=("error_abs_arbol_pp", "mean"),
        mae_base_pp=("error_abs_base_pp", "mean"),
        sesgo_arbol_pp=("residuo_arbol_pp", "mean"),
        sesgo_base_pp=("residuo_base_pp", "mean"),
    )
    por_provincia["mejora_arbol_pp"] = por_provincia["mae_base_pp"] - por_provincia["mae_arbol_pp"]
    mejora = por_provincia["mejora_arbol_pp"]
    empate = np.isclose(mejora, 0, atol=1e-9, rtol=0)
    por_provincia["menor_error"] = np.select(
        [empate, mejora.gt(0)], ["empate", "arbol"], default="base"
    )
    resumen = {
        "municipios": len(detalle),
        "provincias": len(por_provincia),
        "provincias_con_menor_mae_del_arbol": int(por_provincia["menor_error"].eq("arbol").sum()),
        "provincias_con_menor_mae_de_la_base": int(por_provincia["menor_error"].eq("base").sum()),
        "provincias_con_empate": int(empate.sum()),
        "arbol": calcular_metricas(detalle[TARGET], detalle["pred_arbol_pp"].to_numpy()),
        "base": calcular_metricas(detalle[TARGET], detalle["pred_base_pp"].to_numpy()),
        "mae_promedio_por_provincia": {
            modelo: float(por_provincia[f"mae_{modelo}_pp"].mean()) for modelo in ("arbol", "base")
        },
    }
    return por_provincia.sort_values("mae_arbol_pp", ascending=False), resumen


def graficar_provincias(provincias, destino):
    orden = provincias.sort_values("mae_arbol_pp")
    y = np.arange(len(orden))
    fig, ax = plt.subplots(figsize=(9, 7), layout="constrained")
    ax.hlines(y, orden["mae_arbol_pp"], orden["mae_base_pp"], color="#b3c6cd", alpha=0.85)
    ax.scatter(orden["mae_base_pp"], y, color="#a25737", label="Media del entrenamiento", zorder=3)
    ax.scatter(orden["mae_arbol_pp"], y, color="#006f60", label="Árbol municipal", zorder=3)
    ax.set_yticks(y, [f"{p} ({n})" for p, n in zip(orden["provincia"], orden["municipios"])])
    ax.set_xlabel("Error absoluto medio en la provincia reservada (puntos porcentuales)")
    ax.set_title("Error al evaluar provincias completas", loc="left")
    ax.set_xlim(left=0)
    ax.spines[["top", "right"]].set_visible(False)
    ax.grid(axis="x", alpha=0.22)
    ax.legend(loc="lower right", frameon=False)
    fig.savefig(destino, dpi=160)
    plt.close(fig)


def ejecutar(outputs=OUTPUTS):
    detalle, ajustes = evaluar_por_provincia(cargar_municipios(outputs))
    provincias, resumen = resumir(detalle)
    destino = outputs / "validacion_provincial"
    destino.mkdir(parents=True, exist_ok=True)
    detalle.to_csv(destino / "predicciones.csv", index=False)
    ajustes.to_csv(destino / "ajustes.csv", index=False)
    provincias.to_csv(destino / "errores_por_provincia.csv", index=False)
    (destino / "resumen.json").write_text(json.dumps(resumen, indent=2) + "\n", encoding="utf-8")
    graficar_provincias(provincias, destino / "errores_por_provincia.png")
    return resumen


if __name__ == "__main__":
    print(json.dumps(ejecutar(), indent=2))
