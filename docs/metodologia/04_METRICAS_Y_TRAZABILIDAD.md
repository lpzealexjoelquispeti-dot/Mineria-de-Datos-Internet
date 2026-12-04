# Métricas, metodología y trazabilidad

## EDA y universo de análisis

`notebooks/EDA_Internet_LaPaz.ipynb` documenta el análisis. `python -m src.pipeline` usa `src/pipeline.py` y `src/mining.py` para leer el CSV nacional en bloques de 200.000, seleccionar 16 de las 48 columnas, filtrar `idep=02`, aplicar la definición TIC y agregar por área, provincia y municipio. `Vivienda_CPV-2024.csv` aporta los registros. El diccionario aporta códigos y geografía. El cuestionario documenta la aplicación de las preguntas.

La unidad es la vivienda. El universo TIC incluye viviendas particulares (tipos 1–6) con personas presentes (`v02_condocup` 0 o 1). El código 9 de acceso no declarado sigue en el denominador de la tasa principal y se analiza aparte. El EDA mide asociaciones y distribución, con auditoría de duplicados y códigos, validación de geografía, V de Cramér e IQR. Carece de objetivo predictivo, partición y CV. Los 125 casos de discrepancia entre el combinado oficial y la regla conservadora sobre fijo y móvil permanecen como diagnóstico. La tasa principal usa la variable combinada oficial `v19e_f`. Las asociaciones territoriales no demuestran causalidad ni miden calidad de conexión.

| Indicador | Numerador y denominador | Regenerado desde el original | Evidencia |
| --- | --- | ---: | --- |
| Universo TIC | 1.334.496 registros departamentales menos 264.658 fuera del universo | **1.069.838** | `outputs/resumen_eda.json`, `outputs/tablas/universo.csv` |
| Internet urbano | 558.607 / 664.447 | **84,070964 %** | `outputs/tablas/areas.csv` |
| Internet rural | 189.794 / 405.391 | **46,817517 %** | `outputs/tablas/areas.csv` |
| Brecha urbano-rural | Tasa urbana menos tasa rural sin redondear | **37,253447 pp** | `outputs/resumen_eda.json` |
| Algún Internet | 748.401 / 1.069.838 | **69,954610 %** | `outputs/tablas/comparacion.csv`, `resumen_eda.json` |
| Algún Internet, solo respuestas Sí/No | 748.401 / 1.039.341 | **72,007262 %** | `outputs/tablas/comparacion.csv`. Esta población se usa en clasificación. |
| Cobertura territorial | 87 códigos municipales únicos y 20 provincias | **87 y 20** | `outputs/tablas/{municipios,provincias}.csv` |

Se conciliaron los 4.490.488 registros nacionales, 30.497 respuestas «Sin especificar», 290.940 «No» y 748.401 «Sí». Se compararon claves de resumen y cinco tablas regeneradas con los archivos de `main`. También se reconstruyeron las tasas área por área y municipio por municipio desde numeradores y denominadores de los CSV. El dashboard redondea la tasa general a un decimal y muestra 70,0 %.

## Modelos supervisados por vivienda

Los dos modelos predicen `TIENE_ACCESO_INTERNET` a partir de `v19e_f`: 1 (Sí) y 2 (No, clase 0). Excluyen 264.658 viviendas fuera del universo y 30.497 sin respuesta determinada. Los **1.039.341** casos se dividen de forma estratificada 80/20, semilla 777, en **831.472** de entrenamiento y **207.869** de prueba. Se comprobó que ambos artefactos de predicciones tienen exactamente los mismos índices de prueba y etiquetas, en el mismo orden.

Comparten siete predictores: `urbrur`, `v01_tipoviv`, `v09_energia`, `v19c_compu`, `v19d_celular`, `v13_habitac`, `tot_pers`. Se controlan los códigos y rangos aplicables, se imputan categóricas por moda y numéricas por mediana dentro del pipeline, y se codifican las primeras con one-hot. Se excluyen Internet fijo, móvil y combinado, así como sus derivados. Equipamiento y área se observan contemporáneamente, por lo que la validación aleatoria estima generalización dentro de la población estudiada. Conviene evaluar estabilidad por municipio y clase con una partición agrupada si se pretende extrapolar.

| Técnica | Entrenamiento y validación | Rastros del resultado |
| --- | --- | --- |
| H3.1, regresión logística | `LogisticRegression(max_iter=1000, solver='lbfgs')`, sin pesos, umbral 0,5. One-hot con categoría de referencia. Baseline mayoritario. Sin búsqueda ni CV publicada. `statsmodels.Logit` sobre train para coeficientes de inferencia y odds ratios. | Notebook `Regresion_Logistica_Internet_LaPaz.ipynb`, `src/logistic_regression.py`, `scripts/entrenar_regresion_logistica.py`, `metricas_regresion_logistica.json`, `matriz_confusion_test.csv`, `coeficientes_logisticos.csv`, `predicciones_test.csv.gz`, `resumen_statsmodels.txt`, `outputs/modelos/regresion_logistica.joblib`. API `/api/mineria/regresion-logistica`. |
| H3.2, árbol de clasificación | `DecisionTreeClassifier(random_state=777)` con `StratifiedKFold(5, shuffle=True)` solo en train. Búsqueda de profundidad 1–15 y, después, split 2–9 y hoja 1–5 en la profundidad elegida. 55 combinaciones, 275 ajustes. ROC-AUC CV 0,864856. Ganador 9/2/5, 333 hojas. El umbral alternativo 0,74 maximiza Youden sobre probabilidades out-of-fold de train. | Notebook `H3_2_Arbol_Clasificacion_Internet_LaPaz.ipynb`, `src/decision_tree_classification.py`, `scripts/entrenar_arbol_clasificacion.py`, `metricas_arbol_clasificacion.json`, `gridsearch_arbol_clasificacion.csv`, matrices, importancias, `predicciones_arbol_test.csv.gz`, `comparacion_modelos_clasificacion.csv`, figura, `outputs/modelos/arbol_clasificacion.joblib`. API `/api/mineria/arbol-clasificacion`. |

| Prueba | Accuracy | Precisión clase 1 | Recall clase 1 | F1 clase 1 | ROC-AUC |
| --- | ---: | ---: | ---: | ---: | ---: |
| Logística, 0,50 | 0,803444 | 0,814425 | 0,941582 | 0,873400 | 0,862540 |
| Árbol, 0,50 | 0,805411 | 0,823689 | 0,928515 | 0,872966 | 0,865199 |
| Árbol, Youden 0,74 | 0,742968 | 0,924332 | 0,700383 | 0,796923 | 0,865199 |

La logística y el árbol reprodujeron las métricas de entrenamiento y prueba desde el caché regenerado con el CSV oficial. El árbol volvió a seleccionar los mismos hiperparámetros, matriz de confusión y umbral de Youden. Las tres filas de prueba se recalcularon desde las predicciones guardadas y se confrontaron con el JSON y la comparación CSV. Las matrices a umbral 0,5 en orden TN, FP, FN, TP son 26.074 / 32.114 / 8.744 / 140.937 para logística y 28.439 / 29.749 / 10.700 / 138.981 para el árbol. La accuracy del baseline mayoritario es 0,720074. El árbol gana 0,197 pp de accuracy y 0,00266 de AUC, y a 0,5 la logística conserva mayor recall de la clase positiva. El recall de la clase sin Internet es 0,4481 en logística y 0,4887 en el árbol a 0,5. Si el objetivo es identificar viviendas desconectadas, esta métrica debe figurar en la exposición. El JSON de clasificación contiene cuatro `NaN` no estándar en etiquetas de características. Las métricas de prueba recalculadas coinciden.

## H3.3, regresión por municipio

Ambas ramas predicen `pct_algun = 100 × viviendas con v19e_f=1 / universo TIC` para los 87 municipios, sin usar Internet ni sus agregados en las entradas. Usan datos censales válidos agregados y pipeline con mediana por fold. Cada municipio pesa lo mismo. En `main` se auditan denominadores de equipamiento, categorías de habitaciones y cruces con EDA. La variante seleccionada de `main` usa urbanidad, energía disponible, computadora, celular, tres o más habitaciones y promedio de personas. En `rama-cris` se usa red eléctrica pública y proporciones sobre el universo, por lo que cambia la definición de entradas y el tratamiento implícito de respuestas sin especificar. Los 18 municipios de test de `main` están dentro de los 27 de `rama-cris`. Para comparar modelos se requiere igual conjunto de entrenamiento y prueba.

| Modelo | Train/test | MSE (pp²) | RMSE (pp) | MAE (pp) | R² |
| --- | --- | ---: | ---: | ---: | ---: |
| Árbol de `main` | 69/18 | 44,1135 | 6,6418 | 5,0479 | 0,4604 |
| Baseline de `main` | 69/18 | 113,1971 | 10,6394 | 8,8989 | −0,3846 |
| Árbol ajustado de `rama-cris` | 60/27 | 36,5904 | 6,0490 | 4,6924 | 0,5699 |
| Árbol inicial de `rama-cris` | 60/27 | 39,6470 | 6,2966 | 5,1013 | 0,5340 |
| Baseline de `rama-cris` | 60/27 | 140,3571 | 11,8472 | 9,4715 | −0,6496 |

`main`: semilla 777, KFold 5 con mezcla, 608 combinaciones por variante. CV MSE A 33,1285 y B 32,3052 pp². Árbol elegido `max_depth=7`, `min_samples_split=8`, `min_samples_leaf=1`. Train MAE 1,9042 y test 5,0479 pp, señal de brecha de generalización. `rama-cris`: semilla 777, KFold 5, 608 combinaciones, CV MSE 51,1663 pp². Árbol final 7/7/1. Train MAE 1,5913 pp. Muestras pequeñas, dependencia geográfica y datos de un solo año limitan la extrapolación. La importancia del celular describe predicción agregada, sin demostrar causalidad individual.

En ambas ramas las rutas del notebook, módulo y script coinciden en nombre: `notebooks/H3_3_Arbol_Regresion_Internet_LaPaz.ipynb`, `src/decision_tree_regression.py` y `scripts/entrenar_arbol_regresion.py`. `main` exporta dataset, validación, particiones, métricas, grilla y predicciones bajo `outputs/modelado/`, modelo y figuras bajo `outputs/modelos/` y `outputs/graficos/`. El endpoint es `/api/mineria/arbol-regresion`. `rama-cris` escribe en `outputs/h3_3/` y documenta el método en `docs/H3_3_GUIA.md`. Se reejecutaron ambos entrenamientos y se recalcularon las métricas de prueba de ambos árboles finales desde los CSV.

## H4.1, segmentación K-Means y revisión de regresión lineal

`notebooks/H4_1_KMeans_Internet_LaPaz.ipynb` ejecuta la segmentación de 87 municipios directamente desde `outputs/tablas/municipios.csv`. Usa `pct_fijo` y `pct_movil` con `StandardScaler`. Valida ausencia de valores faltantes, duplicados y tasas fuera de 0–100. Utiliza `k-means++`, `n_init=10`, semilla 42 y `k=2…10`, y elige la silueta máxima. `pct_algun` ordena e interpreta los perfiles después del ajuste. No hay variable objetivo, supervisión, partición ni validación cruzada. La silueta es una medida interna de separación sobre los mismos datos usados para ajustar.

Se reejecutó el notebook en Jupyter y coincidieron las tres salidas CSV: `kmeans_evaluacion.csv` (9 filas), `kmeans_municipios.csv` (87) y `kmeans_perfiles.csv` (2). Para `k=2`, inercia 97,512975 y silueta **0,789965**. El perfil de 85 municipios promedia 48,50 % de algún Internet y el de 2 municipios, Nuestra Señora de La Paz y El Alto, promedia 86,98 %. Son medias por municipio y el grupo pequeño está influido por estos casos extremos. Los perfiles necesitan una prueba de estabilidad y sensibilidad para sostener generalizaciones. K-Means no figura en la API ni en el dashboard actual.

## Notebooks de evaluación y fuentes de las cifras

Se reejecutaron las 24 celdas de código del notebook EDA, las 12 del notebook `h3_03_evaluacion1_grupal_proyecto_crisp.ipynb` y las 9 de `notebooks/Evaluacion_Grupal_Team_Rocky.ipynb`, sin errores. El primero de evaluación vuelve a leer Vivienda y ajusta logística. Sus tasas urbana y rural y sus métricas train/test coinciden con los artefactos. El segundo decodifica una copia comprimida de los resultados. Sus cifras de EDA, particiones, métricas, matrices y cuatro CSV integrados coinciden con los archivos vigentes. La copia embebida omite las huellas de EDA y parte de los metadatos del árbol y puede quedar desactualizada tras una regeneración. Conviene que la entrega canónica lea los artefactos desde una ruta trazable.

La búsqueda en código, documentación y 11 versiones distintas de notebook de las ocho ramas detectó logística y regresión por árbol. No se halló una implementación de regresión lineal. La función `synthetic_dataset` de `tests/test_decision_tree_classification.py` solo construye una fixture de prueba del pipeline. Los resultados entregados se sustentan en las fuentes verificadas, predicciones y agregados contrastados.
