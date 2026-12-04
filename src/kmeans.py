"""H4.1. Segmentación de municipios con las tasas de Internet fijo y móvil."""

from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_samples, silhouette_score
from sklearn.preprocessing import StandardScaler

VARIABLES = ["pct_fijo", "pct_movil"]


def segmentar(municipios: pd.DataFrame):
    municipios = municipios.sort_values("municipio_codigo").reset_index(drop=True)
    tasas = municipios[VARIABLES + ["pct_algun"]]
    if municipios.municipio_codigo.isna().any() or municipios.municipio_codigo.duplicated().any():
        raise ValueError("Se requiere una fila identificada por municipio")
    if not tasas.apply(lambda col: col.between(0, 100)).all().all():
        raise ValueError("Las tasas deben estar completas y entre 0 y 100")
    scale = StandardScaler()
    X = scale.fit_transform(municipios[VARIABLES])
    upper = min(10, len(X) - 1, len(municipios[VARIABLES].drop_duplicates()))
    if upper < 2:
        raise ValueError("Se necesitan al menos tres municipios y dos perfiles distintos")
    evaluations, models = [], {}
    for k in range(2, upper + 1):
        model = KMeans(n_clusters=k, init="k-means++", n_init=10, random_state=42).fit(X)
        if len(set(model.labels_)) != k:
            raise ValueError(f"K-Means no produjo {k} grupos distintos")
        models[k] = model
        evaluations.append({"k": k, "inercia": model.inertia_, "silueta": silhouette_score(X, model.labels_),
                            "menor_grupo": int(np.bincount(model.labels_).min())})
    evaluation = pd.DataFrame(evaluations).set_index("k")
    selected = int(evaluation.silueta.idxmax())
    # Mayor distancia vertical a la cuerda tras normalizar los dos ejes.
    inertia = evaluation.inercia.to_numpy()
    elbow = None
    if len(inertia) >= 3 and inertia[0] > inertia[-1]:
        curve = (inertia - inertia[-1]) / (inertia[0] - inertia[-1])
        distances = np.linspace(1.0, 0.0, len(inertia)) - curve
        if distances.max() > 0:
            elbow = int(evaluation.index[distances.argmax()])
    final = models[selected]
    assignments = municipios[["municipio_codigo", "municipio", "universo", *VARIABLES, "pct_algun"]].copy()
    order = assignments.groupby(final.labels_).pct_algun.mean().sort_values().index
    labels = {value: number for number, value in enumerate(order, 1)}
    assignments["perfil"] = pd.Series(final.labels_).map(labels)
    assignments["distancia_centroide"] = final.transform(X).min(axis=1)
    assignments["silueta"] = silhouette_samples(X, final.labels_)
    groups = assignments.groupby("perfil")
    profiles = groups[VARIABLES + ["pct_algun"]].mean()
    profiles.insert(0, "municipios", groups.size())
    profiles["municipio_representativo"] = assignments.loc[groups.distancia_centroide.idxmin()].set_index("perfil").municipio
    centers = pd.DataFrame(scale.inverse_transform(final.cluster_centers_), columns=VARIABLES)
    centers.index = centers.index.map(labels)
    return evaluation, assignments, profiles, centers, selected, elbow


def graficos(evaluation, assignments, centers, selected, elbow):
    import matplotlib.pyplot as plt

    scoring, axes = plt.subplots(1, 2, figsize=(10, 3.6), layout="constrained")
    for axis, col, title in zip(axes, ["inercia", "silueta"], ["Inercia", "Silueta media"], strict=True):
        axis.plot(evaluation.index, evaluation[col], "o-")
        mark = elbow if col == "inercia" else selected
        if mark is not None:
            axis.scatter(mark, evaluation.loc[mark, col], color="#d35400", label=f"k = {mark}")
            axis.legend()
        axis.set(xlabel="Número de grupos", ylabel=title, xticks=evaluation.index)
    clusters, axis = plt.subplots(figsize=(8, 5), layout="constrained")
    for profile, group in assignments.groupby("perfil"):
        points = axis.scatter(group.pct_fijo, group.pct_movil, alpha=0.75, label=f"Perfil {profile}")
        axis.scatter(*centers.loc[profile, VARIABLES], marker="X", s=140, color=points.get_facecolor()[0])
    axis.set(xlabel="Viviendas con Internet fijo (%)", ylabel="Viviendas con Internet móvil (%)")
    axis.legend()
    return scoring, clusters


def ejecutar(root: Path):
    import matplotlib.pyplot as plt

    outputs = root / "outputs"
    table = pd.read_csv(outputs / "tablas/municipios.csv", dtype={"municipio_codigo": "string"}, encoding="utf-8-sig")
    evaluation, assignments, profiles, centers, selected, elbow = segmentar(table)
    for name, value in (("evaluacion", evaluation), ("municipios", assignments), ("perfiles", profiles)):
        filename = outputs / "modelado" / f"kmeans_{name}.csv"
        filename.parent.mkdir(parents=True, exist_ok=True)
        value.to_csv(filename, index=name != "municipios", encoding="utf-8")
    figures = graficos(evaluation, assignments, centers, selected, elbow)
    for suffix, figure in zip(("evaluacion", "perfiles"), figures, strict=True):
        figure.savefig(outputs / "graficos" / f"kmeans_{suffix}.png", dpi=140)
        plt.close(figure)
    return {"k": selected, "codo": elbow, "silueta": float(evaluation.loc[selected, "silueta"])}
