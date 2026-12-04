from typing import Literal

from fastapi import APIRouter, Depends, HTTPException

from app.schemas.responses import (
    ArbolClasificacionResponse,
    ArbolRegresionResponse,
    DetalleProvinciaResponse,
    DistribucionResponse,
    OutliersResponse,
    RegresionLogisticaResponse,
    ValidacionProvincialResponse,
)
from app.services.data_service import DataService, get_data_service


router = APIRouter(prefix="/mineria", tags=["Minería de datos"])


@router.get("/outliers", response_model=OutliersResponse)
def get_outliers(service: DataService = Depends(get_data_service)) -> OutliersResponse:
    return service.get_outliers()


@router.get("/distribucion", response_model=DistribucionResponse)
def get_distribution(
    metrica: Literal["internet", "fijo", "movil"] = "internet",
    area: Literal["todos", "urbana", "rural"] = "todos",
    service: DataService = Depends(get_data_service),
) -> DistribucionResponse:
    return service.get_distribution(metrica, area)


@router.get("/regresion-logistica", response_model=RegresionLogisticaResponse)
def get_logistic_regression(
    service: DataService = Depends(get_data_service),
) -> RegresionLogisticaResponse:
    return service.get_logistic_regression()


@router.get("/arbol-clasificacion", response_model=ArbolClasificacionResponse)
def get_decision_tree(
    service: DataService = Depends(get_data_service),
) -> ArbolClasificacionResponse:
    try:
        return service.get_decision_tree()
    except FileNotFoundError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@router.get("/arbol-regresion", response_model=ArbolRegresionResponse)
def get_regression_tree(
    service: DataService = Depends(get_data_service),
) -> ArbolRegresionResponse:
    try:
        return service.get_regression_tree()
    except FileNotFoundError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@router.get("/validacion-provincial", response_model=ValidacionProvincialResponse)
def get_provincial_validation(
    service: DataService = Depends(get_data_service),
) -> ValidacionProvincialResponse:
    try:
        return service.get_provincial_validation()
    except (OSError, ValueError) as error:
        raise HTTPException(
            status_code=503,
            detail="Resultados provinciales no disponibles. Ejecute python -m src.validacion_provincial.",
        ) from error


@router.get("/validacion-provincial/{codigo}", response_model=DetalleProvinciaResponse)
def get_provincial_detail(
    codigo: str,
    service: DataService = Depends(get_data_service),
) -> DetalleProvinciaResponse:
    try:
        detail = service.get_provincial_detail(codigo)
    except (OSError, KeyError, ValueError) as error:
        raise HTTPException(
            status_code=503,
            detail="Predicciones provinciales no disponibles. Ejecute python -m src.validacion_provincial.",
        ) from error
    if detail is None:
        raise HTTPException(status_code=404, detail="Provincia no incluida en la validación.")
    return detail
