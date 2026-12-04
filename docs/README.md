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

## Ensayo de la defensa

Las diapositivas indican un reparto propuesto para que cada persona ensaye y
valide su sección. El historial de Git y los PR registran quién implementó
cada cambio. Para cerrar la entrega, el equipo debe cotejar el reparto con
la nómina oficial y aplicar las observaciones que el docente dio en clase.
