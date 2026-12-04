# Cumplimiento de la rúbrica después de integrar

La evidencia corresponde a la rama local de integración y se distingue de la publicación pendiente. La [matriz de auditoría inicial](06_CUMPLIMIENTO_RUBRICA.md) conserva el estado de la fase anterior.

| Criterio | Estado actual | Evidencia y alcance |
| --- | --- | --- |
| CRISP-DM con resultados trazables | Cumple para la documentación técnica | Mapa de seis fases y matriz de 48 hallazgos. El informe académico y las diapositivas corresponden a otra fase. |
| Modelos supervisados y no supervisados | Cumple | Regresión logística, clasificación por árbol, regresión municipal B y K-Means reproducibles. La visualización web de K-Means es trabajo posterior. |
| Reproducibilidad y datos oficiales | Cumple con ejecución local | Seis SHA-256 válidos, manifiesto versionado, descarga documentada y ejecución aislada. |
| README e instrucciones en español | Cumple | Instalación de Windows y WSL2, tareas por etapa, API, frontend y pruebas. |
| Rama estable e integración trazable | Cumple localmente | `main` sigue en `91f7dd0`. `develop` conserva commits y merges. La promoción al remoto se revisará aparte. |
| Nomenclatura `feat/` y `fix/` | Cumple para el trabajo nuevo | Ramas reales de evidencias, estabilidad y estructura. Las referencias previas permanecen consultables. |
| Aportes individuales verificables | Cumple parcialmente | Matriz por commit y evidencia, incluida la conciliación municipal de `38bb46f`. Confirmación académica e identidades no inequívocas siguen pendientes con el equipo. |
| `data/`, `notebooks/`, `src/`, `results/`, `docs/` | Cumple | Movimiento versionado más fuentes locales ignoradas. |
| Pruebas y proceso colaborativo | Cumple localmente. CI remoto pendiente. | Suites, compilación y prueba del dashboard. Workflow, plantilla de PR y guía añadidos. |
| Publicación y rama predeterminada | Pendiente de autorización | Plan y borradores en español. El cambio a `main` requiere al propietario o a un administrador. |
