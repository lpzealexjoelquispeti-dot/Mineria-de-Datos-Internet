from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StrictInt, model_validator


class Entrada(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Vivienda(Entrada):
    urbrur: Annotated[StrictInt, Field(ge=1, le=2)]
    v01_tipoviv: Annotated[StrictInt, Field(ge=1, le=6)]
    v09_energia: Annotated[StrictInt, Field(ge=1, le=5)]
    v19c_compu: Literal[1, 2, 9]
    v19d_celular: Literal[1, 2, 9]
    v13_habitac: Annotated[StrictInt, Field(ge=1, le=8)]
    tot_pers: Annotated[StrictInt, Field(ge=1, le=9999)]

    @model_validator(mode="before")
    @classmethod
    def validar_dispositivos(cls, data):
        if isinstance(data, dict):
            for campo in ("v19c_compu", "v19d_celular"):
                if campo in data and type(data[campo]) is not int:
                    raise ValueError("Los códigos de computadora y celular deben ser enteros.")
        return data


class ObjetivoImpacto(Entrada):
    ambito: Literal["departamento", "urbana", "rural", "seleccion"]
    incremento_pp: Annotated[Decimal, Field(ge=0, le=100, decimal_places=4, allow_inf_nan=False)]


class Escenario(Entrada):
    municipios: list[Annotated[str, Field(pattern=r"^\d{5}$")]] = Field(default_factory=list, max_length=87)
    area: Literal["ambas", "urbana", "rural"] = "ambas"
    nuevas_urbanas: Annotated[StrictInt, Field(ge=0)] = 0
    nuevas_rurales: Annotated[StrictInt, Field(ge=0)] = 0
    objetivo: ObjetivoImpacto | None = None
