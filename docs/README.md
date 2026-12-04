# Entrega del proyecto de minería de datos

- [Informe final ampliado en PDF](Informe_Final_ROCKY_Capitulos_Ampliados.pdf)
- [Presentación final de nueve diapositivas en PDF](Presentacion_ROCKY_Defensa_Breve.pdf)
- [Presentación editable con notas del expositor](Presentacion_ROCKY_Defensa_Breve.pptx)

## Evidencia reproducible

| Resultado | Insumo o salida versionada | Procedimiento |
| --- | --- | --- |
| Universo TIC y brecha departamental urbano-rural | `outputs/resumen_eda.json`, `outputs/tablas/areas.csv` | `python -m src.pipeline` |
| Regresión logística y árbol de clasificación | `outputs/modelado/comparacion_modelos_clasificacion.csv` | `python scripts/entrenar_regresion_logistica.py` y `python scripts/entrenar_arbol_clasificacion.py` |
| Árbol de regresión y predictor base municipal | `outputs/modelado/comparacion_baseline_arbol_regresion.csv` | `python scripts/entrenar_arbol_regresion.py` |
| Validación complementaria con provincias reservadas | `outputs/validacion_provincial/` | `python -m src.validacion_provincial` |
| Segmentación municipal de referencia | `outputs/modelado/kmeans_evaluacion.csv` | `notebooks/H4_1_KMeans_Internet_LaPaz.ipynb` |
| Prioridades territoriales y sensibilidad del indicador | `outputs/priorizacion/` | `python -m src.priorizacion_municipal` |
| Figuras de acceso por área, sensibilidad de clasificación y error provincial | Tablas de áreas, matrices de confusión y errores provinciales en `outputs/` | `python scripts/graficos_defensa.py` |
| Estabilidad de K-Means y perfiles de los otros 85 municipios | `outputs/estabilidad_kmeans/` | `python -m src.estabilidad_kmeans` |

El README principal indica dónde obtener los originales para ejecutar los
entrenamientos. Los dos análisis complementarios se ejecutan con los CSV
versionados. Para regenerar los PDF de referencia desde las salidas:

```bash
python -m pip install -r docs/requirements.txt
python scripts/exportar_entrega_pdf.py
```

## Material de avances

- [Informe reproducible de referencia](Informe_Final_Conectividad_La_Paz.pdf)
- [Diapositivas reproducibles de referencia](Presentacion_Final_Conectividad_La_Paz.pdf)

La [presentación inicial](historico/Presentacion.pptx), los [Excel de trabajo](../data/historico/) y el [notebook de evaluación inicial](../notebooks/avances/) se conservan en sus carpetas de referencia.

- [Informe de avance de la fase 2](historico/Proyecto_DM_Fase2_UNIFRANZ_clasificacion_6_paginas.pdf)
- [Guía H3_3 de Cristopher](H3_3_GUIA.md) y [resultados de su variante municipal](../outputs/h3_3/)

## Aportes del equipo en el historial

| Integrante | Aporte verificable |
| --- | --- |
| Alex Quispe | [Segmentación municipal de referencia con K-Means](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/91f7dd0) |
| Cristopher | [Evaluación grupal CRISP-DM](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/5e541d4) y [variante independiente de regresión municipal](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/8819a14) |
| Galilea | [Validación con provincia reservada](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/373f003) y [detalle municipal en el dashboard](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/d76cbf8) |
| Limber | [Análisis exploratorio](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/6f0fa37) y [dashboard inicial](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/9990fb7) |
| Villa | [Priorización municipal](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/7ab0758) y [estabilidad de K-Means](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/275a490) |
