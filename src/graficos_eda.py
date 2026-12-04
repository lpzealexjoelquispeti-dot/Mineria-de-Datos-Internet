"""Figuras de evidencia a partir de los agregados censales verificados."""

from pathlib import Path

import matplotlib.pyplot as plt
import pandas as pd


def graficar(root: Path) -> None:
    outputs = root / "results"
    tables = outputs / "tablas"
    directory = outputs / "graficos"
    directory.mkdir(parents=True, exist_ok=True)
    areas = pd.read_csv(tables / "areas.csv", encoding="utf-8-sig")
    towns = pd.read_csv(tables / "municipios.csv", encoding="utf-8-sig")
    provinces = pd.read_csv(tables / "provincias.csv", encoding="utf-8-sig")

    for field, name, label in (("fijo", "12_internet_fijo", "Internet fijo"),
                               ("movil", "13_internet_movil", "Internet móvil"),
                               ("algun", "14_algun_internet", "Algún Internet")):
        figure, axis = plt.subplots(figsize=(6, 4), layout="constrained")
        counts = [areas[f"{field}_{code}"].sum() for code in ("si", "no", "sin_especificar")]
        axis.bar(["Sí", "No", "Sin especificar"], counts, color=["#167f87", "#bacbd0", "#bc783d"])
        axis.set(title=label, ylabel="Viviendas del universo TIC")
        figure.savefig(directory / f"{name}.png", dpi=140)
        plt.close(figure)

    for table, category, title, name in (
        (areas, "area_label", "Algún Internet por área", "16_urbano_rural"),
        (provinces, "provincia", "Algún Internet por provincia", "17_provincias"),
        (towns.nlargest(10, "pct_algun"), "municipio", "Diez mayores tasas municipales", "18_ranking_municipios"),
    ):
        figure, axis = plt.subplots(figsize=(8, 2.4 + 0.26 * len(table)), layout="constrained")
        table = table.sort_values("pct_algun")
        axis.barh(table[category], table.pct_algun, color="#167f87")
        axis.set(title=title, xlabel="Viviendas TIC con acceso (%)", xlim=(0, 100))
        figure.savefig(directory / f"{name}.png", dpi=140)
        plt.close(figure)
