# Mapa de trabajo CRISP-DM

| Fase | Evidencia técnica |
| --- | --- |
| Comprensión del negocio | [Cuestionario grupal](../../notebooks/h3_03_evaluacion1_grupal_proyecto_crisp.ipynb) y preguntas sobre conectividad declarada. |
| Comprensión de datos | [EDA](../../notebooks/EDA_Internet_LaPaz.ipynb) y [fuentes y manifiesto](../reproducibilidad/FUENTES_CENSALES.md). |
| Preparación | `src/pipeline.py` delimita el universo TIC. Los scripts de modelado preparan entradas y separan entrenamiento y prueba. |
| Modelado | Notebooks H3.1, H3.2 y H3.3 y segmentación H4.1. [Comparación H3.3](../modelos/09_COMPARACION_FINAL_H3_3.md) identifica la variante oficial. |
| Evaluación | [Matriz de resultados](10_MATRIZ_TRAZABILIDAD.md) y [validación posterior a la integración](../auditoria/17_VALIDACION_POST_INTEGRACION.md). |
| Despliegue | API de lectura FastAPI y frontend React. [Guía de ejecución](../../README.md#flujo-integral-y-etapas) y [plan de publicación](../entrega_final/18_PLAN_PUBLICACION_GITHUB.md). |

Los indicadores son descriptivos y los modelos se ajustan a la cobertura censal estudiada. El H3.3 usa 87 municipios y una única partición reservada. Los perfiles H4.1 describen grupos dentro de esa misma población.
