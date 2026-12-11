"""Aplicación FastAPI para explorar resultados procesados del Censo 2024."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import calidad, conectividad, dashboard, geografico, inteligencia, resumen, solucion
from app.core.config import settings


app = FastAPI(
    title=settings.app_name,
    description=(
        "Resultados de conectividad en La Paz, inferencia con modelos publicados y escenarios de intervención."
    ),
    version="1.0.0",
    telemetry={"logs": False},
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Accept", "Content-Type"],
)


@app.get(f"{settings.api_prefix}/health", tags=["Estado"])
def health() -> dict[str, str]:
    return {"status": "ok"}


for route in (resumen.router, conectividad.router, geografico.router, calidad.router, dashboard.router, solucion.router, inteligencia.router):
    app.include_router(route, prefix=settings.api_prefix)

