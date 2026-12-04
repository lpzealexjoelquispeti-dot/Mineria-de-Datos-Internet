# Integración web de K-Means

H4.1 agrupa perfiles de conectividad a partir de `pct_fijo` y `pct_movil` del EDA. La unidad es el municipio y cada municipio tiene el mismo peso. El objetivo es describir semejanzas entre municipios.

## Procedimiento que se muestra

El código de `src/kmeans.py` aplica `StandardScaler` antes del ajuste. Evalúa k de 2 a 10 en las salidas verificadas. El codo geométrico aparece en k = 4. El criterio oficial elige **k = 2** por la mayor silueta media, **0,7899646180**. El codo se presenta como diagnóstico adicional. [Notebook H4.1](../notebooks/H4_1_KMeans_Internet_LaPaz.ipynb)

| Perfil publicado | Municipios | Fijo medio | Móvil medio | Algún Internet medio |
| --- | ---: | ---: | ---: | ---: |
| 1 | 85 | 4,04 % | 47,36 % | 48,50 % |
| 2 | 2 | 60,56 % | 74,39 % | 86,98 % |

La interfaz deriva las etiquetas de menor y mayor acceso medio ordenando `pct_algun`. Los rombos representan las medias de fijo y móvil del perfil en la escala original. La inversión de una transformación estándar afín da las mismas coordenadas que esas medias. El acceso medio de un perfil da el mismo peso a cada municipio.

## Datos, API y controles

| Artefacto | Datos servidos |
| --- | --- |
| [kmeans_evaluacion.csv](../results/modelado/kmeans_evaluacion.csv) | Inercia, silueta y tamaño mínimo para cada k. |
| [kmeans_perfiles.csv](../results/modelado/kmeans_perfiles.csv) | Tamaños, tasas medias y municipio más próximo al centroide. |
| [kmeans_municipios.csv](../results/modelado/kmeans_municipios.csv) | Asignación, tasas, universo, distancia y silueta individual. |
| [municipios.csv](../results/tablas/municipios.csv) | Referencia de códigos, nombres, universo y tasas del EDA. |

`GET /api/mineria/kmeans` valida campos y rangos, contrasta asignaciones con el EDA y comprueba tamaños, silueta media, inercia y medias de los segmentos. Conserva en caché la respuesta de lectura. Devuelve 503 si falta un artefacto o una comprobación falla. El servicio usa CSV agregados y no carga modelos.

React presenta inercia y silueta en escalas independientes. El filtro por perfil y la búsqueda restringen los puntos y la tabla de municipios. Los centroides y las tasas medias siguen describiendo el perfil completo. La tabla se puede ordenar y exportar.

La silueta mide separación interna. Depende de la escala, las variables elegidas y el peso municipal. Un perfil de dos municipios merece revisión antes de generalizar. El análisis complementa las predicciones supervisadas mediante una segmentación exploratoria. [Matriz de 48 hallazgos](metodologia/10_MATRIZ_TRAZABILIDAD.md)
