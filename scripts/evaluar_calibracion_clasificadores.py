"""Evalúa las probabilidades archivadas del test común, sin reentrenar."""

import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.metrics import brier_score_loss


def evaluar(predicciones):
    y = predicciones["valor_real"].to_numpy()
    p = predicciones["probabilidad_acceso_internet"].to_numpy()
    grupos = np.minimum((p * 10).astype(int), 9)
    intervalos = []
    for i in range(10):
        grupo = grupos == i
        if grupo.any():
            intervalos.append({"desde": i / 10, "hasta": (i + 1) / 10,
                               "n": int(grupo.sum()), "estimada": float(p[grupo].mean()),
                               "observada": float(y[grupo].mean())})
    return {"n": len(y), "brier": float(brier_score_loss(y, p)),
            "ece_10": sum(b["n"] * abs(b["estimada"] - b["observada"]) for b in intervalos) / len(y),
            "bins": intervalos}


def main():
    results = Path(__file__).resolve().parents[1] / "results"
    archivos = {"logistica": "predicciones_test.csv.gz", "arbol": "predicciones_arbol_test.csv.gz"}
    predicciones = {nombre: pd.read_csv(results / "modelado" / archivo) for nombre, archivo in archivos.items()}
    columnas = ["indice_registro_lapaz", "valor_real"]
    if not predicciones["logistica"][columnas].equals(predicciones["arbol"][columnas]):
        raise ValueError("Las predicciones deben corresponder al mismo conjunto de prueba.")
    salida = results / "solucion" / "calibracion.json"
    salida.parent.mkdir(exist_ok=True)
    salida.write_text(json.dumps({nombre: evaluar(datos) for nombre, datos in predicciones.items()}, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
