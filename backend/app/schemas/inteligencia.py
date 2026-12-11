from typing import Annotated, Literal

from pydantic import Field, StrictInt, model_validator

from app.schemas.solucion import Entrada, ObjetivoImpacto


Estrategia = Literal["cantidad", "tasa", "equipamiento", "rural", "personas", "movil"]
Nivel = Literal["municipio", "provincia", "area", "departamento"]
Area = Literal["ambas", "urbana", "rural"]


class Filtro(Entrada):
    provincia: Annotated[str, Field(pattern=r"^\d{3}$")] | None = None
    municipios: list[Annotated[str, Field(pattern=r"^\d{5}$")]] = Field(default_factory=list, max_length=87)


class Comparacion(Filtro):
    area: Area = "ambas"
    poblacion: Literal["todas", "equipadas"] = "todas"
    conexiones: Annotated[StrictInt, Field(ge=0, le=1069838)] = 0
    estrategias: list[Estrategia] = Field(default_factory=lambda: ["cantidad", "tasa", "equipamiento", "rural"], min_length=2, max_length=6)
    objetivo: ObjetivoImpacto | None = None

    @model_validator(mode="after")
    def estrategias_distintas(self):
        if len(set(self.estrategias)) != len(self.estrategias):
            raise ValueError("Selecciona estrategias diferentes.")
        return self
