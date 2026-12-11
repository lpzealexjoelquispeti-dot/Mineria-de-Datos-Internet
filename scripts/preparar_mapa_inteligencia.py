"""Proyecta la capa referencial y verifica los 87 emparejamientos contra el INE."""

import argparse
import csv
import hashlib
import json
import math
from pathlib import Path


RAIZ = Path(__file__).resolve().parents[1]
FUENTE = "https://lab-tecnosocial.github.io/municipios-bolivia-2024/municipios_bolivia_2024.geojson"


def preparar(entrada: Path) -> dict:
    origen = entrada.read_bytes()
    with (RAIZ / "results/tablas/correspondencia_geografica.csv").open(encoding="utf-8-sig", newline="") as archivo:
        catalogo = {fila["municipio_codigo"]: fila for fila in csv.DictReader(archivo)}

    formas = {}
    for item in json.loads(origen)["features"]:
        p = item["properties"]
        if p["idep"] != "02":
            continue
        codigo = "2" + p["iprov"] + p["imun"]
        oficial = catalogo[codigo]
        if codigo in formas or (oficial["municipio"], oficial["provincia"]) != (p["nombre_mun"], p["nombre_prov"]):
            raise ValueError(f"Código, nombre o provincia sin conciliación: {codigo}")
        geometria = item["geometry"]
        if geometria["type"] == "Polygon":
            poligonos = [geometria["coordinates"]]
        elif geometria["type"] == "MultiPolygon":
            poligonos = geometria["coordinates"]
        else:
            raise ValueError(f"Geometría no poligonal: {codigo}")
        formas[codigo] = [anillo for poligono in poligonos for anillo in poligono]
    if formas.keys() != catalogo.keys():
        raise ValueError("El mapa no cubre todos los códigos municipales del estudio")

    puntos = [p for anillos in formas.values() for anillo in anillos for p in anillo]
    xs, ys = zip(*puntos, strict=True)
    x0, y0, y1 = min(xs), min(ys), max(ys)
    factor_x = math.cos(math.radians((y0 + y1) / 2))
    escala = min(500 / ((max(xs) - x0) * factor_x), 560 / (y1 - y0))

    def camino(anillos):
        return "".join("M" + "L".join(f"{8 + (x - x0) * factor_x * escala:.1f},{8 + (y1 - y) * escala:.1f}" for x, y in anillo) + "Z"
                       for anillo in anillos)

    return {"ancho": round(16 + (max(xs) - x0) * factor_x * escala), "alto": round(16 + (y1 - y0) * escala),
            "origen": FUENTE, "sha256": hashlib.sha256(origen).hexdigest(),
            "licencia": "https://creativecommons.org/licenses/by/4.0/", "formas": {k: camino(v) for k, v in sorted(formas.items())}}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("geojson", type=Path)
    args = parser.parse_args()
    salida = RAIZ / "frontend/public/mapas/la-paz-municipios.json"
    salida.parent.mkdir(exist_ok=True)
    salida.write_text(json.dumps(preparar(args.geojson), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(salida)
