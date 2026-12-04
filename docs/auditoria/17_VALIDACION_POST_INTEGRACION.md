# Validación después de integrar

La verificación comparó la nueva estructura con la ejecución de la Tarea 3 y su matriz de referencia. Los CSV y modelos publicados se compararon por contenido. Las salidas regeneradas se compararon por valores, códigos de municipio e índices de prueba.

## Comandos de reproducción

```text
python scripts/descargar_datos_censo.py --solo-verificar
python -m scripts.reproducir_proyecto --id post-integracion --etapas h33 kmeans clasificacion evaluacion --jobs 6
python -m pytest -q -rs tests
```

Desde `backend/` se ejecuta `python -m pytest -q`. Desde `frontend/` se instala el lockfile con `npm ci` y se ejecuta `npm run build`. Verificar localmente la API en el puerto 8000 y la compilación web en el puerto 5173.

La ejecución completa incluye el EDA y la regresión logística como dependencias de la clasificación. La matriz y la comparación histórica quedan en `ejecuciones/<id>/results/evaluacion/`. [Matriz publicada de referencia](../metodologia/10_MATRIZ_TRAZABILIDAD.csv)
