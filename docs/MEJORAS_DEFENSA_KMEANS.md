# Mejora de la defensa: variables de K-Means

Responsable de la mejora: Alex Quispe Ticona (`lpzealexjoelquispeti-dot`).

## Feedback atendido

Se parte de las cinco diapositivas del avance `Proyecto_Internet_LaPaz_Equipo.pptx`. Se conservan sus temas y gráficos. La mejora solicitada aclara las variables de K-Means y hace más comprensible la última diapositiva del avance, dedicada a evaluar la regresión logística.

El esquema revisado de defensa propone 11 diapositivas. Los archivos publicados se enlazan en el [índice de la entrega](README.md#informe-y-presentación-finales).

1. Portada del proyecto.
2. Comprensión del negocio: problema, pregunta y uso esperado.
3. Comprensión y preparación de datos: universo, filtros y denominador.
4. Definición de variables de K-Means.
5. Modelado: distinguir clasificación por vivienda y agrupamiento municipal.
6. Resultados de Galilea: dimensión de la falta de acceso.
7. Resultados de Limber: brecha urbano-rural.
8. Resultados de Alex: perfiles municipales de K-Means.
9. Resultados de Villa: factores asociados en el árbol.
10. Resultados de Cristopher: detección de viviendas sin Internet.
11. Despliegue y conclusiones: diagnóstico, consulta y límites de uso.

Los nombres conservan el reparto de análisis del avance aportado por el grupo. Presentar un análisis no implica autoría exclusiva del código del modelo. El historial técnico de cada aporte se consulta en [la documentación de entrega](README.md).

## Dos variables de entrada

El [notebook H4.1](../notebooks/H4_1_KMeans_Internet_LaPaz.ipynb) mantiene el modelo anterior. Se añadieron definiciones, justificación y comprobaciones explícitas de sus entradas:

```python
from src.kmeans import VARIABLES as variables, segmentar
entrada_kmeans = municipios.loc[:, variables]
assert entrada_kmeans.columns.tolist() == ["pct_fijo", "pct_movil"]
assert "pct_algun" not in entrada_kmeans.columns
evaluacion, asignaciones, perfiles, centros, k_elegido, codo = segmentar(municipios)
```

- `pct_fijo`: porcentaje municipal de viviendas que declara Internet fijo.
- `pct_movil`: porcentaje municipal de viviendas que declara Internet móvil.
- `pct_algun`: indicador descriptivo de algún acceso. No participa en las distancias ni en el ajuste. Se usa después para describir y numerar los perfiles.

Las tasas principales dividen por el universo TIC municipal, incluyendo respuestas sin especificar. Fijo y móvil pueden coincidir en una misma vivienda, por lo que no deben sumarse para obtener algún acceso. Los porcentajes permiten comparar tamaños territoriales distintos. StandardScaler equilibra las dispersiones. Cada municipio pesa igual.

La tabla `describe()` muestra tres indicadores, pero `X` tiene forma `(87, 2)`. La selección entre k=2 y k=10 mantiene k=2, silueta aproximada 0,790 y grupos de 85 y 2 municipios. Una silueta alta mide separación geométrica, no exactitud de clasificación ni utilidad suficiente para invertir. La estabilidad complementaria se documenta en `results/estabilidad_kmeans/`.

## Evaluación explicada sin confundir métricas

En el conjunto de prueba de la regresión logística, 58.188 viviendas realmente no tenían Internet. El modelo detectó 26.074 y etiquetó 32.114 como conectadas:

`26.074 / 58.188 × 100 = 44,81 %`

La nueva lectura es: de cada 100 viviendas sin Internet, el modelo detecta aproximadamente 45 y omite 55. El ejemplo redondeado no es una muestra nueva. Con clase positiva 1 (con acceso), esta medida corresponde a especificidad o recall de la clase 0. La exactitud global de 80,34 % responde otra pregunta. El umbral 0,5 debe revisarse en validación, sin optimizarlo sobre el conjunto de prueba.

## Verificación

Se ejecutaron todas las celdas de código del notebook en orden con los CSV versionados. Se comprobó la forma `(87, 2)`, la selección de k=2 y los tamaños `[2, 85]`. Se conserva el contenido de los CSV publicados para evitar cambios de redondeo entre entornos.

Fuentes: `results/modelado/kmeans_perfiles.csv`, `results/modelado/kmeans_evaluacion.csv`, `results/modelado/matriz_confusion_test.csv` y `results/modelado/metricas_regresion_logistica.json`.
