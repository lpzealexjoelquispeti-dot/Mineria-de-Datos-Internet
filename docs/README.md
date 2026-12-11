# Documentación técnica de Team Rocky

| Carpeta | Contenido |
| --- | --- |
| [Metodología](metodologia/CRISP_DM.md) | Fases CRISP-DM y [matriz de 48 resultados](metodologia/10_MATRIZ_TRAZABILIDAD.md). |
| [Modelos](modelos/09_COMPARACION_FINAL_H3_3.md) | Protocolo común y selección de la variante oficial de H3.3. |
| [Reproducibilidad](reproducibilidad/FUENTES_CENSALES.md) | Fuentes, guía de recuperación y [estructura de carpetas](reproducibilidad/15_ESTRUCTURA_FINAL_REPOSITORIO.md). |
| [Auditoría](auditoria/14_INTEGRACION_DE_RAMAS.md) | Decisiones técnicas, [aportes](auditoria/16_TRAZABILIDAD_INDIVIDUAL.md) y [validación de la integración](auditoria/17_VALIDACION_POST_INTEGRACION.md). |
| [Evidencias](evidencias/README.md) | Archivos del equipo y antecedentes extraídos con sus commits de origen. |
| [Preparación de entrega](entrega_final/18_PLAN_PUBLICACION_GITHUB.md) | Plan de publicación y [rúbrica actualizada](entrega_final/19_CUMPLIMIENTO_RUBRICA_ACTUALIZADO.md). |

Los informes de las primeras fases conservan las rutas y observaciones de su fecha, cuando la carpeta de salidas se llamaba `outputs/` y la de originales `Base de datos CSV/`. La matriz vigente y las guías operativas usan `results/` y `data/originales/`.

## Dashboard analítico

- [Dashboard final](20_DASHBOARD_FINAL.md)
- [Integración de K-Means](21_INTEGRACION_KMEANS.md)
- [Trazabilidad de visualizaciones](22_TRAZABILIDAD_VISUALIZACIONES.csv)
- [Pruebas del dashboard](23_PRUEBAS_DASHBOARD.md)
- [Guía de demostración](24_GUIA_DEMOSTRACION_SISTEMA.md)
- [Auditoría y refinamiento visual](auditoria/25_AUDITORIA_Y_REFINAMIENTO_VISUAL.md)

## Informe y presentación finales

- [Tarea 6: correcciones del docente, aplicación práctica y archivos de defensa](entrega_final/tarea_6/README.md)

- [Informe final ampliado en PDF](Informe_Final_ROCKY_Capitulos_Ampliados.pdf)
- [Presentación final de nueve diapositivas en PDF](Presentacion_ROCKY_Defensa_Breve.pdf)
- [Presentación editable con notas del expositor](Presentacion_ROCKY_Defensa_Breve.pptx)

## Evidencia reproducible

| Resultado | Insumo o salida versionada | Procedimiento |
| --- | --- | --- |
| Universo TIC y brecha departamental urbano-rural | `results/resumen_eda.json`, `results/tablas/areas.csv` | `python -m src.pipeline` |
| Regresión logística y árbol de clasificación | `results/modelado/comparacion_modelos_clasificacion.csv` | `python scripts/entrenar_regresion_logistica.py` y `python scripts/entrenar_arbol_clasificacion.py` |
| Árbol de regresión y predictor base municipal | `results/modelado/comparacion_baseline_arbol_regresion.csv` | `python scripts/entrenar_arbol_regresion.py` |
| Validación complementaria con provincias reservadas | `results/validacion_provincial/` | `python -m src.validacion_provincial` |
| Segmentación municipal de referencia | `results/modelado/kmeans_evaluacion.csv` | `notebooks/H4_1_KMeans_Internet_LaPaz.ipynb` |
| Prioridades territoriales y sensibilidad del indicador | `results/priorizacion/` | `python -m src.priorizacion_municipal` |
| Figuras de acceso por área, sensibilidad de clasificación y error provincial | Tablas de áreas, matrices de confusión y errores provinciales en `results/` | `python scripts/graficos_defensa.py` |
| Estabilidad de K-Means y perfiles de los otros 85 municipios | `results/estabilidad_kmeans/` | `python -m src.estabilidad_kmeans` |

El README principal indica dónde obtener los originales para ejecutar los
entrenamientos. Los tres análisis complementarios se ejecutan con los CSV
versionados. Para regenerar los PDF de referencia desde las salidas, en `ejecuciones/pdf-referencia/`.

```bash
python -m pip install -r docs/requirements.txt
python scripts/exportar_entrega_pdf.py
```

## Material de avances

- [Informe reproducible de referencia](Informe_Final_Conectividad_La_Paz.pdf)
- [Diapositivas reproducibles de referencia](Presentacion_Final_Conectividad_La_Paz.pdf)

La [presentación inicial](historico/Presentacion.pptx), los [Excel de trabajo](../data/historico/) y el [notebook de evaluación inicial](../notebooks/avances/) se conservan en sus carpetas de referencia.

- [Informe de avance de la fase 2](historico/Proyecto_DM_Fase2_UNIFRANZ_clasificacion_6_paginas.pdf)
- [Guía H3_3 de Cristopher](evidencias/rama-cris/H3_3_GUIA.md) y [resultados de su variante municipal](evidencias/rama-cris/)

- [Variables de K-Means y lectura de la evaluación para la defensa](MEJORAS_DEFENSA_KMEANS.md)

## Contribuciones complementarias

- Validación provincial, verificación de tasas frente al EDA y análisis del error por provincia. [Validación provincial](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/eaca01c) · [Error provincial](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/2fcf632)
- Sensibilidad de la priorización territorial y estabilidad de los perfiles de segmentación. [Priorización](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/4085b4d) · [Estabilidad de K-Means](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/8d5f4f4)
- Informe ampliado y presentación final con notas del expositor. [Archivos originales de la defensa](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commit/29f5509)
