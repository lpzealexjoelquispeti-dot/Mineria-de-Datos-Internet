"""Lee y verifica los artefactos de consulta del dashboard."""

import csv
from collections import Counter, defaultdict
from functools import lru_cache
from math import isclose
from pathlib import Path
from statistics import mean

from app.core.config import PROJECT_ROOT
from app.schemas.dashboard import (
    EvaluacionKMeans,
    HallazgoTrazable,
    KMeansResponse,
    MunicipioKMeans,
    NodoClasificacion,
    PerfilKMeans,
    PreparacionResponse,
    TrazabilidadResponse,
)
from app.services.data_service import DataService


def _csv(path: Path):
    with path.open(encoding="utf-8-sig", newline="") as file:
        yield from csv.DictReader(file)


def _close(left: float, right: float) -> bool:
    return isclose(left, right, rel_tol=0, abs_tol=1e-8)


def _codo(evaluacion: list[EvaluacionKMeans]) -> int | None:
    """Distancia vertical máxima a la cuerda en ejes normalizados, como H4.1."""
    maxima, minima = evaluacion[0].inercia, evaluacion[-1].inercia
    if len(evaluacion) < 3 or maxima <= minima:
        return None
    distancias = [
        1 - i / (len(evaluacion) - 1) - (item.inercia - minima) / (maxima - minima)
        for i, item in enumerate(evaluacion)
    ]
    indice = max(range(len(evaluacion)), key=distancias.__getitem__)
    return evaluacion[indice].k if distancias[indice] > 0 else None


@lru_cache(maxsize=4)
def leer_kmeans(service: DataService) -> KMeansResponse:
    directorio = service.outputs_dir / "modelado"
    evaluacion = [
        EvaluacionKMeans.model_validate(row) for row in _csv(directorio / "kmeans_evaluacion.csv")
    ]
    municipios = [
        MunicipioKMeans.model_validate(row) for row in _csv(directorio / "kmeans_municipios.csv")
    ]
    perfiles = [
        PerfilKMeans.model_validate(row) for row in _csv(directorio / "kmeans_perfiles.csv")
    ]
    if not evaluacion or [row.k for row in evaluacion] != list(range(2, len(evaluacion) + 2)):
        raise ValueError("La evaluación no contiene valores consecutivos de k desde 2.")
    elegido = max(evaluacion, key=lambda row: row.silueta)
    por_codigo = {row["municipio_codigo"]: row for row in service.table("municipios")}
    codigos = {row.municipio_codigo for row in municipios}
    if len(codigos) != len(municipios) or codigos != por_codigo.keys():
        raise ValueError("Las asignaciones no coinciden con los municipios únicos del EDA.")
    grupos = defaultdict(list)
    tasas = ("pct_fijo", "pct_movil", "pct_algun")
    for municipio in municipios:
        eda = por_codigo[municipio.municipio_codigo]
        if municipio.municipio != eda["municipio"] or municipio.universo != int(eda["universo"]):
            raise ValueError("El municipio o su universo difiere del EDA.")
        if any(not _close(getattr(municipio, clave), float(eda[clave])) for clave in tasas):
            raise ValueError("Las tasas municipales difieren de los agregados del EDA.")
        grupos[municipio.perfil].append(municipio)
    tamanos = Counter({clave: len(grupo) for clave, grupo in grupos.items()})
    if (
        len(perfiles) != elegido.k
        or len(tamanos) != elegido.k
        or {row.perfil: row.municipios for row in perfiles} != tamanos
        or min(tamanos.values()) != elegido.menor_grupo
        or not _close(mean(row.silueta for row in municipios), elegido.silueta)
        or not _close(sum(row.distancia_centroide ** 2 for row in municipios), elegido.inercia)
    ):
        raise ValueError("El número de perfiles, sus tamaños o las métricas no concuerdan.")
    for perfil in perfiles:
        grupo = grupos[perfil.perfil]
        distancia_minima = min(row.distancia_centroide for row in grupo)
        if any(not _close(getattr(perfil, clave), mean(getattr(row, clave) for row in grupo)) for clave in tasas):
            raise ValueError("Las tasas del perfil no concuerdan con sus asignaciones.")
        if not any(row.municipio == perfil.municipio_representativo and _close(row.distancia_centroide, distancia_minima) for row in grupo):
            raise ValueError("El municipio representativo no está entre los más cercanos al centroide.")
    return KMeansResponse(
        variables=["pct_fijo", "pct_movil"],
        unidad="Un municipio, con el mismo peso que cada otro municipio",
        estandarizacion="StandardScaler sobre Internet fijo y móvil (media cero y varianza unitaria).",
        criterio_seleccion="Mayor silueta media entre los valores de k evaluados.",
        municipios_analizados=len(municipios),
        k_seleccionado=elegido.k,
        k_codo=_codo(evaluacion),
        silueta_media=elegido.silueta,
        evaluacion=evaluacion,
        perfiles=perfiles,
        municipios=municipios,
    )


def leer_preparacion(service: DataService) -> PreparacionResponse:
    eda = service.summary()
    registros = service.logistic_summary()["registros"]
    return PreparacionResponse(
        registros_nacionales=eda["registros_nacionales"],
        columnas_originales=eda["columnas_originales"],
        registros_lapaz=eda["registros_lapaz"],
        variables_seleccionadas=eda["variables_seleccionadas"],
        universo_tic=eda["universo_tic"],
        fuera_universo=eda["fuera_universo"],
        clasificacion_validos=registros["registros_target_valido"],
        exclusiones_clasificacion=registros["motivos_exclusion"],
        municipios=len(service.table("municipios")),
        fuentes_sha256={archivo: info["sha256"] for archivo, info in eda["fuentes"].items()},
    )


@lru_cache(maxsize=4)
def leer_arbol_visible(service: DataService) -> NodoClasificacion:
    archivo = service.outputs_dir / "graficos" / "arbol_clasificacion_niveles_0_3.json"
    return NodoClasificacion.model_validate_json(archivo.read_text(encoding="utf-8"))


@lru_cache(maxsize=4)
def leer_trazabilidad(service: DataService) -> TrazabilidadResponse:
    local = service.outputs_dir / "evaluacion" / "matriz_trazabilidad.csv"
    origen = "Ejecución activa" if local.is_file() else "Referencia publicada y verificada"
    archivo = local if local.is_file() else PROJECT_ROOT / "docs/metodologia/10_MATRIZ_TRAZABILIDAD.csv"
    fechas = {}
    if local.is_file() or service.outputs_dir.resolve() == (PROJECT_ROOT / "results").resolve():
        for prefijo, leer in (
            ("EDA", service.summary),
            ("H31", service.logistic_summary),
            ("H32", service.decision_tree_summary),
            ("H33", service.regression_tree_summary),
        ):
            try:
                fechas[prefijo] = leer().get("generado_en")
            except (OSError, ValueError):
                continue
    campos = {
        "id": "Identificador del resultado", "fase": "Fase CRISP-DM", "tecnica": "Técnica de Minería de Datos",
        "hallazgo": "Hallazgo", "valor": "Valor", "unidad": "Unidad de medida", "fuente": "Fuente de datos",
        "responsable": "Notebook o script responsable", "resultado": "Archivo de resultados",
        "grafico": "Gráfico correspondiente", "interpretacion": "Interpretación", "limitaciones": "Limitaciones",
    }
    items = []
    for row in _csv(archivo):
        valores = {key: row[column] for key, column in campos.items()}
        items.append(HallazgoTrazable.model_validate({
            **valores, "generado_en": fechas.get(valores["id"].split("-", 1)[0]),
        }))
    if not items or len({row.id for row in items}) != len(items):
        raise ValueError("La matriz está vacía o contiene identificadores duplicados.")
    return TrazabilidadResponse(origen=origen, items=items)
