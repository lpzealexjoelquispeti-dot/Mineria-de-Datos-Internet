# Validación después de integrar

La verificación comparó la nueva estructura con la ejecución de la Tarea 3 y su matriz de referencia. Los CSV y modelos publicados se compararon por contenido. Las salidas regeneradas se compararon por valores, códigos de municipio e índices de prueba.

## Comandos de reproducción

```text
python scripts/descargar_datos_censo.py --solo-verificar
python -m scripts.reproducir_proyecto --id post-integracion --etapas h33 kmeans clasificacion evaluacion --jobs 6
python -m pytest -q -rs tests
```

Desde `backend/` se ejecuta `python -m pytest -q`. Desde `frontend/` se instala el lockfile con `npm ci` y se ejecuta `npm run build`. Verificar localmente la API en el puerto 8000 y la compilación web en el puerto 5173.

## Resultados observados

| Verificación | Resultado |
| --- | --- |
| Integridad después del traslado | Los seis tamaños y huellas del manifiesto coinciden. `data/originales/` está ignorada y queda fuera del índice. |
| Reproducción integral en Ubuntu WSL2 | `post-integracion-wsl` completó las seis etapas. EDA 42,666 s, logística 10,478 s, clasificación 230,042 s, H3.3 14,077 s, K-Means 0,573 s y evaluación 0,869 s. |
| Comparación de evidencia estadística | Los 48 identificadores y las 12 columnas coinciden con la matriz de la Tarea 3 actualizada solo en sus rutas. La diferencia absoluta máxima de valores fue **0,0**. También coincidieron los agregados de área, municipio, provincia, universo y comparación. |
| Conciliación municipal incorporada al cierre | El verificador de `38bb46f` aprobó los resultados publicados y regenerados con 87 municipios, 1.069.838 viviendas, 126 filas por área y perfiles de 85 y 2 municipios. Pasó en Windows, WSL2 y una exportación aislada que contiene únicamente los cuatro CSV versionados. El control negativo aumentó en una vivienda el universo de K-Means de una copia y el verificador rechazó la discrepancia. |
| Predicciones | Las dos tablas de 207.869 viviendas de prueba y las 18 filas de regresión municipal coinciden con la ejecución de referencia, usando tolerancia numérica de `1e-10`. Los 70 artefactos publicados en `results/` se contrastaron con `6b9b3e4`, normalizando rutas o terminaciones de línea donde corresponde. Los archivos de predicciones y modelos publicados conservan sus bytes. |
| Métricas de control | 1.069.838 viviendas TIC, 87 municipios, cobertura general 69,95460995 %. H3.3 mantiene B, MAE 5,04791784 pp y R² 0,46041540. K-Means conserva dos perfiles y silueta 0,78996462. |
| Windows con originales | 36 pruebas de minería y rutas aprobadas en 34,94 s. Las 10 de FastAPI se aprobaron en 0,21 s. |
| Ubuntu WSL2 con originales | 36 pruebas de minería y rutas aprobadas en 32,64 s. Las 10 de FastAPI se aprobaron en 0,56 s. |
| Ensayo de CI sin originales | En una exportación limpia se aprobaron 12 pruebas de minería, con 24 omisiones esperadas por ausencia del censo. Pasaron las 10 pruebas de API y `npm ci` seguido de `npm run build`. El workflow se analizó localmente. Su ejecución alojada depende de la publicación posterior. |
| Compilación Windows | Node 26.5.0, npm 11.17.0 y Vite 6.4.3. Compilación correcta con 2.216 módulos y el aviso de tamaño de paquete JS ya conocido. |
| Notebooks trasladados | Se ejecutaron en copias de prueba bajo WSL2 los notebooks de EDA, evaluación grupal CRISP-DM, árbol de regresión municipal y K-Means. `nbconvert` completó las cuatro ejecuciones. |
| Dashboard en navegador | H3.3 devolvió HTTP 200 con B y renderizó sus dos gráficos. El filtro Rural e Internet móvil actualizó la vista. Salud, resumen, logística y clasificación respondieron 200. La consulta explícita al endpoint K-Means devolvió el 404 esperado. La interfaz no registró errores de ejecución. Los dos servidores locales de la prueba se detuvieron al terminar. |

La evidencia de ejecución queda en `ejecuciones/post-integracion-wsl/ejecucion.json` y en `ejecuciones/post-integracion-wsl/results/evaluacion/`. Las ejecuciones son archivos locales ignorados. La [matriz publicada](../metodologia/10_MATRIZ_TRAZABILIDAD.csv) ofrece los valores y referencias que sí se conservan en Git.

## Soluciones durante la integración

- La migración mantiene el contrato HTTP y la variable de entorno `CENSO_OUTPUTS_DIR`. Se actualizó el valor por defecto y se comprobó el backend contra `results/`.
- Las variantes de H3.3 se reconciliaron por contenido. Los seis blobs históricos de `rama-cris` coinciden exactamente con `8819a14` y quedaron identificados como evidencias. Los antiguos resultados de H3.3 quedan separados de las salidas oficiales que sirve FastAPI.
- Las comparaciones de artefactos textuales normalizaron terminaciones de línea. En el inventario se conservó el BOM de UTF-8 y se cambió únicamente la ruta a `data/originales/`.
