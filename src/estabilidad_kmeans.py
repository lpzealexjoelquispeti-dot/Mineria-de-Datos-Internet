"""Diagnóstico de sensibilidad de los perfiles municipales de conectividad."""

import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import adjusted_rand_score, silhouette_samples, silhouette_score
from sklearn.preprocessing import RobustScaler, StandardScaler
from threadpoolctl import threadpool_limits


OUTPUTS = Path(__file__).resolve().parents[1] / "outputs"
CODIGO = "municipio_codigo"
VARIABLES = ["pct_fijo", "pct_movil"]
EXTREMOS = {"20101", "20105"}
SEMILLAS = (11, 23, 42, 77, 101)
SEMILLA_BASE = 42
MINIMO_PERFIL = 5


def ajustar(datos, escalador, k, semilla=SEMILLA_BASE):
    entrada = escalador.fit_transform(datos[VARIABLES].to_numpy())
    modelo = KMeans(n_clusters=k, n_init=10, random_state=semilla)
    with threadpool_limits(limits=1):
        etiquetas = modelo.fit_predict(entrada)
    tamanos = np.bincount(etiquetas, minlength=k)
    metricas = {
        "k": k,
        "inercia": float(modelo.inertia_),
        "silueta": float(silhouette_score(entrada, etiquetas)),
        "menor_grupo": int(tamanos.min()),
    }
    asignaciones = pd.DataFrame(
        {
            "grupo": etiquetas,
            "silueta_individual": silhouette_samples(entrada, etiquetas),
            "distancia_centroide": modelo.transform(entrada)[np.arange(len(datos)), etiquetas],
        },
        index=datos.index,
    )
    return asignaciones, metricas


def describir_perfiles(datos, asignaciones):
    detalle = datos.join(asignaciones)
    grupos = detalle.groupby("grupo", sort=True)
    perfiles = grupos[VARIABLES + ["pct_algun"]].mean()
    perfiles["municipios"] = grupos.size()
    perfiles["municipio_representativo"] = [
        grupo.loc[grupo["distancia_centroide"].idxmin(), "municipio"] for _, grupo in grupos
    ]
    return perfiles.reset_index(), detalle


def graficar_perfiles(referencia, exploratorio, k, ruta):
    figura, ejes = plt.subplots(1, 2, figsize=(10, 4.7), sharex=True, sharey=True, layout="constrained")
    colores = ["#00776a", "#b65832", "#285a9e", "#916a11", "#76598c", "#47674c", "#00809b", "#a0375c", "#59626c", "#253a54"]
    for eje, datos, titulo in zip(
        ejes, (referencia, exploratorio), ("87 municipios · referencia", f"85 municipios · exploración con k={k}")
    ):
        for grupo, filas in datos.groupby("grupo"):
            eje.scatter(filas["pct_fijo"], filas["pct_movil"], color=colores[grupo], s=30, label=f"Grupo {grupo + 1}")
        eje.set_title(titulo, loc="left", fontsize=11)
        eje.set_xlabel("Internet fijo (%)")
        eje.grid(alpha=0.2)
        eje.spines[["top", "right"]].set_visible(False)
        eje.legend(loc="lower right", fontsize=7, frameon=False)
    ejes[0].set_ylabel("Internet móvil (%)")
    figura.savefig(ruta, dpi=160)
    plt.close(figura)


def ejecutar(outputs=OUTPUTS):
    datos = pd.read_csv(outputs / "tablas/municipios.csv", dtype={CODIGO: "string"})
    datos = datos.sort_values(CODIGO).set_index(CODIGO)
    if datos.index.hasnans or not datos.index.is_unique:
        raise ValueError("Se requiere una fila identificada por municipio.")
    interior = datos.loc[~datos.index.isin(EXTREMOS)]
    evaluacion = pd.read_csv(outputs / "modelado/kmeans_evaluacion.csv")
    k_referencia = int(evaluacion.loc[evaluacion["silueta"].idxmax(), "k"])
    base, metricas_base = ajustar(datos, StandardScaler(), k_referencia)
    publicado = pd.read_csv(outputs / "modelado/kmeans_municipios.csv", dtype={CODIGO: "string"}).set_index(CODIGO)

    semillas = []
    for semilla in SEMILLAS:
        ajuste, metricas = ajustar(datos, StandardScaler(), k_referencia, semilla)
        semillas.append({"semilla": semilla, **metricas, "ari_vs_referencia": adjusted_rand_score(base["grupo"], ajuste["grupo"])})

    ajustes_interiores = {k: ajustar(interior, StandardScaler(), k) for k in range(2, 11)}
    candidatos = pd.DataFrame(metricas for _, metricas in ajustes_interiores.values())
    elegibles = candidatos.loc[candidatos["menor_grupo"] >= MINIMO_PERFIL]
    if elegibles.empty:
        raise ValueError("Ningún k interior contiene al menos cinco municipios por perfil")
    k_exploratorio = int(elegibles.sort_values(["silueta", "k"], ascending=[False, True]).iloc[0]["k"])
    candidatos["seleccionado"] = candidatos["k"] == k_exploratorio
    interior_mismo_k, _ = ajustes_interiores[k_referencia]
    exploratorio, metricas_exploratorias = ajustes_interiores[k_exploratorio]

    escalados = []
    for nombre, muestra, ajuste_estandar, k in (
        ("87 municipios", datos, base, k_referencia),
        ("85 municipios", interior, exploratorio, k_exploratorio),
    ):
        alternativo, metricas = ajustar(muestra, RobustScaler(), k)
        escalados.append(
            {"muestra": nombre, **metricas, "ari_robusto_vs_estandar": adjusted_rand_score(ajuste_estandar["grupo"], alternativo["grupo"])}
        )

    perfiles_base, detalle_base = describir_perfiles(datos, base)
    perfiles_interior, detalle_interior = describir_perfiles(interior, exploratorio)
    comparacion_interior = adjusted_rand_score(base.loc[interior.index, "grupo"], interior_mismo_k["grupo"])
    resumen = {
        "referencia": metricas_base,
        "coincidencia_ari_con_asignacion_publicada": adjusted_rand_score(base["grupo"], publicado.reindex(base.index)["perfil"]),
        "ari_minimo_entre_semillas": min(fila["ari_vs_referencia"] for fila in semillas),
        "ari_sin_la_paz_y_el_alto_mismo_k": comparacion_interior,
        "interior": metricas_exploratorias,
        "minimo_municipios_por_perfil": MINIMO_PERFIL,
        "escalados": escalados,
    }
    destino = outputs / "estabilidad_kmeans"
    destino.mkdir(parents=True, exist_ok=True)
    detalle_base.to_csv(destino / "referencia_municipios.csv")
    detalle_interior.to_csv(destino / "interior_municipios.csv")
    perfiles_base.to_csv(destino / "referencia_perfiles.csv", index=False)
    perfiles_interior.to_csv(destino / "interior_perfiles.csv", index=False)
    pd.DataFrame(semillas).to_csv(destino / "semillas.csv", index=False)
    pd.DataFrame(escalados).to_csv(destino / "escalado.csv", index=False)
    candidatos.to_csv(destino / "seleccion_k_interior.csv", index=False)
    (destino / "resumen.json").write_text(json.dumps(resumen, indent=2) + "\n", encoding="utf-8")
    graficar_perfiles(detalle_base, detalle_interior, k_exploratorio, destino / "perfiles.png")
    return resumen


if __name__ == "__main__":
    print(json.dumps(ejecutar(), indent=2))
