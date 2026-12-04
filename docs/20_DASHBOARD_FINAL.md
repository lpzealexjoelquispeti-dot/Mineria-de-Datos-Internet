# Dashboard analítico final

Team Rocky · UNIFRANZ · Minería de Datos. La aplicación presenta los resultados del Censo de Población y Vivienda 2024 para La Paz. La [instalación local](../README.md#abrir-el-dashboard-con-resultados-publicados) permite abrirla con artefactos versionados.

## Recorrido por CRISP-DM

| Módulo | Contenido |
| --- | --- |
| Resumen ejecutivo | Universo TIC, cobertura, municipios, brecha por área y lectura ejecutiva. |
| Comprensión del negocio | Pregunta, alcance del estudio y decisiones que puede informar. |
| Comprensión de los datos | Fuente oficial, selección territorial, denominadores y diccionario. |
| Preparación y calidad | Flujo de preparación, identificadores, faltantes, respuestas e integridad. |
| Análisis exploratorio | Modalidades, brecha urbano-rural, provincias, ranking, distribución e IQR. |
| Regresión logística | Objetivo, partición, métricas, ROC, confusión, coeficientes y odds ratios. |
| Árbol de clasificación | Métricas de train y test, umbrales, validación cruzada, importancia y niveles desplegables. |
| Comparación de clasificadores | ROC y métricas de la misma prueba, diferencias train-test y usos según el objetivo. |
| Árbol de regresión municipal | Variante oficial, comparación de variantes, baseline, residuos, importancia y predicciones. |
| Segmentación K-Means | Evaluación de k, perfiles, centroides y tabla filtrable de municipios. |
| Evaluación integral | Unidades, objetivos, métrica y alcance de cada técnica. |
| Hallazgos y recomendaciones | Síntesis de evidencia censal y prioridades de diagnóstico. |
| Reproducibilidad y metodología | Seis etapas CRISP-DM, consulta y exportación de los 48 hallazgos. |

## Diseño, interacción y procedencia

- **Proximidad y región común.** Cada figura reúne contexto, gráfico, interpretación y referencia. Los filtros se agrupan como controles de una selección y las métricas comparables se alinean.
- **Semejanza.** Las tasas comparten escala cuando se comparan, con verde azulado para algún acceso, azul para fijo, violeta para móvil y naranja para ausencia. Los perfiles conservan su color en el diagrama y sus tarjetas e incluyen identificación textual.
- **Figura y fondo.** El contraste separa navegación, contenido, escalas y agregados. Las líneas de referencia aparecen discontinuas y los centroides se distinguen con rombos.
- **Continuidad.** La navegación, el flujo de preparación y los enlaces anterior y siguiente conducen desde la pregunta hasta la evaluación. Una transición breve respeta la preferencia de movimiento reducido.
- Los filtros territoriales usan los códigos de la correspondencia oficial y muestran una selección coherente para ranking, histograma y tabla. La vista provincial usa agregados departamentales y lo indica en su encabezado.
- Las tablas exportan sus filas visibles en CSV UTF-8. Los gráficos descargables incluyen fuente y escala en SVG. El gráfico oficial del árbol también está disponible en PNG.
- El bloque **Fuente y metodología** muestra técnica, archivo, unidad y denominador, alcance y fecha si está registrada. Los identificadores enlazan a la matriz filtrada dentro de la aplicación.

## Componentes y API

React carga los modelos, el EDA y K-Means bajo demanda. Las consultas de lectura se reutilizan por recurso y los errores se presentan en el módulo que depende de la respuesta. El backend lee artefactos y valida las respuestas con Pydantic. Las rutas de visualización se restringen a un catálogo de PNG publicados.

| Ruta GET | Resultado |
| --- | --- |
| `/api/preparacion` | Conteos nacionales, departamentales y TIC, base apta para clasificación, exclusiones, municipios y huellas registradas en el EDA. |
| `/api/mineria/kmeans` | Evaluación de k, perfiles y asignaciones municipales. |
| `/api/mineria/arbol-clasificacion/niveles` | Niveles 0–3 exportados desde el árbol entrenado. |
| `/api/trazabilidad` | Matriz de la ejecución activa cuando existe, o matriz de referencia, con su procedencia identificada. |
| `/api/graficos/{grafico}` | PNG oficial del árbol de clasificación o de regresión, mediante los nombres `arbol-clasificacion` y `arbol-regresion`. |

La ruta de municipios conserva sus filtros y añade el código provincial de la tabla de correspondencia. Las fechas originales de ambos clasificadores pasan a estar disponibles para la trazabilidad visual.

[Trazabilidad de visualizaciones](22_TRAZABILIDAD_VISUALIZACIONES.csv) · [Pruebas](23_PRUEBAS_DASHBOARD.md) · [Capturas](evidencias/dashboard/README.md)
