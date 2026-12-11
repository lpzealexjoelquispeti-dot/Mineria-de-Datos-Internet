import logging

from fastapi import APIRouter, Depends, HTTPException, Query

from app.schemas.inteligencia import Area, Comparacion, Nivel
from app.services.data_service import DataService, get_data_service
from app.services.inteligencia_service import SeleccionInvalida, comparar, municipio_modelo, panorama, residuos


router = APIRouter(prefix="/inteligencia", tags=["Inteligencia territorial"])
logger = logging.getLogger(__name__)


@router.get("/panorama")
def ver_panorama(nivel: Nivel = "municipio", area: Area = "ambas", provincia: str | None = Query(None, pattern=r"^\d{3}$"),
                service: DataService = Depends(get_data_service)):
    try:
        return panorama(service, nivel, area, provincia)
    except SeleccionInvalida as error:
        raise HTTPException(422, str(error)) from error
    except (OSError, ValueError, KeyError) as error:
        logger.exception("No se pudo cargar el panorama territorial")
        raise HTTPException(503, "No se pudieron cargar los agregados de inteligencia territorial.") from error


@router.get("/residuos")
def ver_residuos(service: DataService = Depends(get_data_service)):
    return residuos(service)


@router.get("/municipio/{codigo}/modelo")
def ver_modelo(codigo: str, service: DataService = Depends(get_data_service)):
    try:
        return municipio_modelo(service, codigo)
    except KeyError as error:
        if error.args == (codigo,):
            raise HTTPException(404, "Municipio fuera del modelo de La Paz.") from error
        logger.exception("El expediente municipal no coincide con los artefactos")
        raise HTTPException(503, "No se pudo cargar el modelo municipal.") from error
    except (OSError, ValueError) as error:
        logger.exception("El expediente municipal no coincide con los artefactos")
        raise HTTPException(503, "No se pudo cargar el modelo municipal.") from error


@router.post("/estrategias")
def comparar_estrategias(entrada: Comparacion, service: DataService = Depends(get_data_service)):
    try:
        return comparar(service, entrada)
    except SeleccionInvalida as error:
        raise HTTPException(422, str(error)) from error
    except (OSError, ValueError, KeyError) as error:
        logger.exception("No se pudo simular la selección territorial")
        raise HTTPException(503, "No se pudo verificar el universo de la simulación.") from error
