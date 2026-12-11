import logging

from fastapi import APIRouter, Depends, HTTPException

from app.schemas.solucion import Escenario, Vivienda
from app.services.data_service import DataService, get_data_service
from app.services.solucion_service import opciones_vivienda, predecir, simular_impacto, territorio


router = APIRouter(prefix="/solucion", tags=["Aplicación de Minería de Datos"])
logger = logging.getLogger(__name__)


@router.get("/vivienda")
def preguntas(service: DataService = Depends(get_data_service)):
    return opciones_vivienda(service)


@router.post("/vivienda")
def predecir_vivienda(entrada: Vivienda, service: DataService = Depends(get_data_service)):
    try:
        return predecir(service, entrada)
    except (OSError, ValueError, KeyError, ImportError) as exc:
        logger.exception("Error al leer los artefactos de clasificación")
        raise HTTPException(status_code=503, detail="No se pudo cargar la evidencia o los modelos de clasificación.") from exc


@router.get("/territorio")
def prioridades(service: DataService = Depends(get_data_service)):
    try:
        return territorio(service)
    except (OSError, ValueError, KeyError) as exc:
        logger.exception("Error al leer los resultados territoriales")
        raise HTTPException(status_code=503, detail="No se pudieron cargar los resultados territoriales publicados.") from exc


@router.post("/impacto")
def impacto(entrada: Escenario, service: DataService = Depends(get_data_service)):
    try:
        return simular_impacto(service, entrada)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except (OSError, KeyError) as exc:
        logger.exception("Error al leer los conteos territoriales")
        raise HTTPException(status_code=503, detail="No se pudieron cargar los conteos oficiales.") from exc
