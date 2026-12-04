from typing import Annotated

from pydantic import BaseModel, Field


Tasa = Annotated[float, Field(ge=0, le=100)]
Silueta = Annotated[float, Field(ge=-1, le=1)]
Positivo = Annotated[int, Field(gt=0)]
Conteo = Annotated[int, Field(ge=0)]


class TasasMunicipales(BaseModel):
    pct_fijo: Tasa
    pct_movil: Tasa
    pct_algun: Tasa


class EvaluacionKMeans(BaseModel):
    k: Annotated[int, Field(ge=2)]
    inercia: Annotated[float, Field(ge=0, allow_inf_nan=False)]
    silueta: Silueta
    menor_grupo: Positivo


class MunicipioKMeans(TasasMunicipales):
    municipio_codigo: Annotated[str, Field(pattern=r"^\d{5}$")]
    municipio: Annotated[str, Field(min_length=1)]
    universo: Positivo
    perfil: Positivo
    distancia_centroide: Annotated[float, Field(ge=0, allow_inf_nan=False)]
    silueta: Silueta


class PerfilKMeans(TasasMunicipales):
    perfil: Positivo
    municipios: Positivo
    municipio_representativo: Annotated[str, Field(min_length=1)]


class KMeansResponse(BaseModel):
    variables: list[str]
    unidad: str
    estandarizacion: str
    criterio_seleccion: str
    municipios_analizados: Positivo
    k_seleccionado: Positivo
    k_codo: int | None
    silueta_media: Silueta
    evaluacion: list[EvaluacionKMeans]
    perfiles: list[PerfilKMeans]
    municipios: list[MunicipioKMeans]


class PreparacionResponse(BaseModel):
    registros_nacionales: Conteo
    columnas_originales: Positivo
    registros_lapaz: Conteo
    variables_seleccionadas: list[str]
    universo_tic: Conteo
    fuera_universo: Conteo
    clasificacion_validos: Conteo
    exclusiones_clasificacion: dict[str, Conteo]
    municipios: Positivo
    fuentes_sha256: dict[str, str]


class HallazgoTrazable(BaseModel):
    id: str
    fase: str
    tecnica: str
    hallazgo: str
    valor: Annotated[float, Field(allow_inf_nan=False)]
    unidad: str
    fuente: str
    responsable: str
    resultado: str
    grafico: str
    interpretacion: str
    limitaciones: str
    generado_en: str | None


class TrazabilidadResponse(BaseModel):
    origen: str
    items: list[HallazgoTrazable]


class NodoClasificacion(BaseModel):
    id: Conteo
    nivel: Annotated[int, Field(ge=0, le=3)]
    variable: str | None
    umbral: Annotated[float, Field(allow_inf_nan=False)] | None
    casos_train: Positivo
    clase_mayoritaria: Annotated[int, Field(ge=0, le=1)]
    truncado: bool
    hijos: Annotated[list["NodoClasificacion"], Field(max_length=2)]
