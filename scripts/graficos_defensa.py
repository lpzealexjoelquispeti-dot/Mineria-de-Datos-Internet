"""Genera figuras de la defensa a partir de las salidas versionadas."""

import argparse
from pathlib import Path

import matplotlib
import pandas as pd

matplotlib.use("Agg")

import matplotlib.pyplot as plt


OUTPUTS = Path(__file__).resolve().parents[1] / "results"
BLUE = "#176988"
ORANGE = "#B04D18"
GRAY = "#DCE3EB"


def percentage(value):
    return f"{value:.1f}".replace(".", ",") + " %"


def save_chart(fig, destination):
    fig.savefig(destination, bbox_inches="tight", pad_inches=0.12, facecolor="white")
    plt.close(fig)


def style_axis(ax):
    ax.set_axisbelow(True)
    ax.grid(axis="x", color="#E4EAF0")
    for spine in ax.spines.values():
        spine.set_visible(False)
    ax.tick_params(length=0)


def plot_access(destination):
    areas = pd.read_csv(OUTPUTS / "tablas/areas.csv").set_index("area_label")
    cols = ["algun_si", "algun_no", "algun_sin_especificar", "universo"]
    counts = areas.loc[["Urbana", "Rural"], cols].copy()
    counts.loc["La Paz"] = counts.sum()
    rates = counts[cols[:3]].div(counts["universo"], axis=0) * 100

    fig, ax = plt.subplots(figsize=(8.3, 2.8))
    left = [0, 0, 0]
    for column, color, label in zip(rates, [BLUE, ORANGE, GRAY], ["Sí", "No", "Sin especificar"]):
        values = rates[column].tolist()
        ax.barh(rates.index, values, left=left, height=0.55, color=color, label=label)
        for idx, (start, value) in enumerate(zip(left, values)):
            if value > 9:
                ax.text(start + value / 2, idx, percentage(value), ha="center",
                        va="center", color="white", weight="bold")
        left = [a + b for a, b in zip(left, values)]
    ax.invert_yaxis()
    ax.set_xlim(0, 100)
    ax.set_xlabel("Porcentaje del universo TIC de cada área")
    ax.legend(ncol=3, loc="lower center", bbox_to_anchor=(0.5, 1.015), frameon=False)
    style_axis(ax)
    save_chart(fig, destination)


def plot_classifier_recall(destination):
    files = OUTPUTS / "modelado"
    logistic = pd.read_csv(files / "matriz_confusion_test.csv", index_col=0)
    tree = pd.read_csv(files / "matriz_confusion_arbol_test.csv", index_col=0)
    if not logistic.sum(axis=1).equals(tree.sum(axis=1)):
        raise ValueError("Las matrices deben corresponder al mismo conjunto de prueba.")

    fig, ax = plt.subplots(figsize=(8.3, 2.5))
    models = [
        (logistic, -0.16, BLUE, "Regresión logística"),
        (tree, 0.16, ORANGE, "Árbol de clasificación"),
    ]
    for matrix, shift, color, label in models:
        rates = [matrix.iloc[i, i] * 100 / matrix.iloc[i].sum() for i in range(2)]
        positions = [shift, 1 + shift]
        ax.barh(positions, rates, height=0.28, color=color, label=label)
        for y, rate in zip(positions, rates):
            ax.text(rate - 1.3, y, percentage(rate), va="center",
                    ha="right", color="white", weight="bold")
    ax.set_yticks([0, 1], ["Sin Internet", "Con Internet"])
    ax.invert_yaxis()
    ax.set_xlim(0, 100)
    ax.set_xlabel("Sensibilidad dentro de cada clase real (%)")
    ax.legend(ncol=2, loc="lower center", bbox_to_anchor=(0.5, 1.015), frameon=False)
    style_axis(ax)
    save_chart(fig, destination)


def plot_province_errors(destination):
    scores = pd.read_csv(OUTPUTS / "validacion_provincial/errores_por_provincia.csv")
    scores = scores.sort_values("mae_arbol_pp", ascending=False)
    high_error = scores.head(3)["provincia"]
    selected = scores[scores["provincia"].isin(high_error) | (scores["menor_error"] == "base")]
    labels = [f"{row.provincia} ({row.municipios})" for row in selected.itertuples()]

    fig, ax = plt.subplots(figsize=(8.3, 3.2))
    for idx, row in enumerate(selected.itertuples()):
        ax.hlines(idx, min(row.mae_arbol_pp, row.mae_base_pp),
                  max(row.mae_arbol_pp, row.mae_base_pp), color="#BAC8D4", lw=2)
    positions = range(len(selected))
    ax.scatter(selected["mae_arbol_pp"], positions, s=54, color=BLUE, label="Árbol", zorder=3)
    ax.scatter(selected["mae_base_pp"], positions, s=55, color=ORANGE,
               marker="D", label="Media de entrenamiento", zorder=3)
    ax.set_yticks(positions, labels)
    ax.invert_yaxis()
    ax.set_xlabel("Error absoluto medio (puntos porcentuales)")
    ax.set_xlim(left=0)
    ax.legend(ncol=2, loc="lower center", bbox_to_anchor=(0.5, 1.005), frameon=False)
    style_axis(ax)
    save_chart(fig, destination)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=OUTPUTS / "defensa")
    args = parser.parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    plt.rcParams.update({
        "font.family": "DejaVu Sans",
        "font.size": 11,
        "text.color": "#162938",
        "axes.labelcolor": "#162938",
        "xtick.color": "#425565",
        "ytick.color": "#263746",
        "figure.dpi": 220,
    })
    plot_access(args.output_dir / "acceso.png")
    plot_classifier_recall(args.output_dir / "clasificacion.png")
    plot_province_errors(args.output_dir / "provincia.png")


if __name__ == "__main__":
    main()
