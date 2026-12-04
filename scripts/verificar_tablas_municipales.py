"""Comprueba los insumos publicados del EDA y de la segmentación municipal."""

import csv
from collections import Counter
from math import isclose
from pathlib import Path


RESULTS = Path(__file__).resolve().parents[1] / "results"
MODALIDADES = ("fijo", "movil", "algun")
RESPUESTAS = ("si", "no", "sin_especificar")
CONTEOS = ("universo",) + tuple(
    f"{modalidad}_{respuesta}"
    for modalidad in MODALIDADES
    for respuesta in RESPUESTAS
)


def leer_tabla(ruta, *columnas_clave):
    tabla = {}
    with ruta.open(encoding="utf-8-sig", newline="") as archivo:
        for fila in csv.DictReader(archivo):
            clave = tuple(fila[columna].strip() for columna in columnas_clave)
            if not all(clave) or clave in tabla:
                raise ValueError(f"{ruta.name}: clave incompleta o duplicada {clave}")
            tabla[clave] = fila
    if not tabla:
        raise ValueError(f"{ruta.name}: la tabla está vacía")
    return tabla


def verificar_conteos(fila, etiqueta):
    conteos = {campo: int(fila[campo]) for campo in CONTEOS}
    universo = conteos["universo"]
    if universo <= 0 or min(conteos.values()) < 0:
        raise ValueError(f"{etiqueta}: universo o conteos no válidos")

    for modalidad in MODALIDADES:
        if sum(conteos[f"{modalidad}_{respuesta}"] for respuesta in RESPUESTAS) != universo:
            raise ValueError(f"{etiqueta}: las respuestas de {modalidad} no suman el universo")
        porcentaje = conteos[f"{modalidad}_si"] * 100 / universo
        if not isclose(float(fila[f"pct_{modalidad}"]), porcentaje, rel_tol=0, abs_tol=1e-8):
            raise ValueError(f"{etiqueta}: porcentaje de {modalidad} inconsistente")

    for columna, conteo in (
        ("pct_sin_internet", "algun_no"),
        ("pct_sin_especificar", "algun_sin_especificar"),
    ):
        porcentaje = conteos[conteo] * 100 / universo
        if not isclose(float(fila[columna]), porcentaje, rel_tol=0, abs_tol=1e-8):
            raise ValueError(f"{etiqueta}: {columna} inconsistente")

    return conteos


def verificar_tablas(outputs):
    municipios = leer_tabla(outputs / "tablas/municipios.csv", "municipio_codigo")
    por_area = leer_tabla(outputs / "tablas/municipios_area.csv", "municipio_codigo", "area_label")
    segmentos = leer_tabla(outputs / "modelado/kmeans_municipios.csv", "municipio_codigo")
    perfiles = leer_tabla(outputs / "modelado/kmeans_perfiles.csv", "perfil")

    acumulados = {clave: Counter() for clave in municipios}
    for (codigo, area), fila in por_area.items():
        if (codigo,) not in municipios:
            raise ValueError(f"{codigo} ({area}): municipio ausente de la tabla general")
        acumulados[(codigo,)].update(verificar_conteos(fila, f"{codigo} ({area})"))

    for clave, fila in municipios.items():
        conteos = verificar_conteos(fila, clave[0])
        if acumulados[clave] != conteos:
            raise ValueError(f"{clave[0]}: la suma por áreas difiere del total municipal")

    if municipios.keys() != segmentos.keys():
        raise ValueError("K-Means y EDA contienen conjuntos de municipios distintos")

    tamanos = Counter()
    for clave, segmento in segmentos.items():
        fila = municipios[clave]
        if int(segmento["universo"]) != int(fila["universo"]):
            raise ValueError(f"{clave[0]}: el universo de K-Means difiere del EDA")
        for modalidad in MODALIDADES:
            columna = f"pct_{modalidad}"
            if not isclose(float(segmento[columna]), float(fila[columna]), rel_tol=0, abs_tol=1e-8):
                raise ValueError(f"{clave[0]}: {columna} difiere entre K-Means y EDA")
        tamanos[segmento["perfil"]] += 1

    publicados = {perfil: int(fila["municipios"]) for (perfil,), fila in perfiles.items()}
    if tamanos != publicados:
        raise ValueError("Los tamaños publicados de los perfiles difieren de las asignaciones")

    viviendas = sum(int(fila["universo"]) for fila in municipios.values())
    return len(municipios), viviendas, len(por_area), tamanos


if __name__ == "__main__":
    try:
        municipios, viviendas, areas, tamanos = verificar_tablas(RESULTS)
    except (OSError, KeyError, TypeError, ValueError) as error:
        raise SystemExit(f"Error de validación: {error}") from error

    perfiles = ", ".join(f"{perfil} ({total})" for perfil, total in sorted(tamanos.items()))
    print(f"Tablas coherentes: {municipios} municipios, {viviendas} viviendas y {areas} filas por área.")
    print(f"Perfiles K-Means: {perfiles}.")
