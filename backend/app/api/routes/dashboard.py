"""Recursos de la presentación analítica basados en resultados publicados."""

import logging
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse

from app.schemas.dashboard import KMeansResponse, NodoClasificacion, PreparacionResponse, TrazabilidadResponse
from app.services.dashboard_service import leer_arbol_visible, leer_kmeans, leer_preparacion, leer_trazabilidad
from app.services.data_service import DataService, get_data_service

router = APIRouter(tags=["Dashboard analítico"])
logger = logging.getLogger(__name__)


@router.get("/mineria/kmeans", response_model=KMeansResponse)
def kmeans(service: DataService = Depends(get_data_service)) -> KMeansResponse:
    try:
        return leer_kmeans(service)
    except (OSError, KeyError, ValueError) as error:
        logger.warning("Artefactos de K-Means inválidos o ausentes: %s", error)
        raise HTTPException(503, "Los artefactos de K-Means faltan o son inconsistentes.") from error


@router.get("/preparacion", response_model=PreparacionResponse)
def preparacion(service: DataService = Depends(get_data_service)) -> PreparacionResponse:
    try:
        return leer_preparacion(service)
    except (OSError, KeyError, ValueError) as error:
        raise HTTPException(503, "Los resultados de preparación no están disponibles.") from error


@router.get("/trazabilidad", response_model=TrazabilidadResponse)
def trazabilidad(service: DataService = Depends(get_data_service)) -> TrazabilidadResponse:
    try:
        return leer_trazabilidad(service)
    except (OSError, KeyError, ValueError) as error:
        raise HTTPException(503, "La matriz de trazabilidad no está disponible.") from error


@router.get("/mineria/arbol-clasificacion/niveles", response_model=NodoClasificacion)
def arbol_visible(service: DataService = Depends(get_data_service)) -> NodoClasificacion:
    try:
        return leer_arbol_visible(service)
    except (OSError, ValueError) as error:
        raise HTTPException(503, "No están disponibles los niveles. Consulta el gráfico publicado.") from error


GRAFICOS = {
    "arbol-clasificacion": "arbol_clasificacion_niveles_0_3.png",
    "arbol-regresion": "arbol_regresion_niveles_0_3.png",
}


@router.get("/graficos/{grafico}", response_class=FileResponse)
def grafico_publicado(
    grafico: Literal["arbol-clasificacion", "arbol-regresion"],
    service: DataService = Depends(get_data_service),
) -> FileResponse:
    path = service.outputs_dir / "graficos" / GRAFICOS[grafico]
    if not path.is_file():
        raise HTTPException(404, "Gráfico publicado no disponible.")
    return FileResponse(path, media_type="image/png", filename=path.name, content_disposition_type="inline")
