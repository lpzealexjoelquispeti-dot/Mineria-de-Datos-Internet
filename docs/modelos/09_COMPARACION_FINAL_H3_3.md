# Comparación final del árbol de regresión municipal H3.3

## Origen y equivalencia de implementaciones

Limber Soto implementó y endureció H3.3 en `feature/dashboard-web` (`dbaf188`, `99ac865`). La comparación Git contra `main` `91f7dd0` encontró la misma implementación H3.3 en módulo, script, notebook y tests. Por tanto, `feature/dashboard-web` y `main` aportan una sola familia técnica. Cristopher Iori Lazcano Gutierrez aportó la variante independiente `8819a14` en `rama-cris`, que usa red eléctrica pública, tasas de afirmativas sobre el universo y el indicador de tres o más habitaciones. Se conservaron ambas contribuciones en la comparación, sin fusionar las ramas de origen.

| Aspecto | Familia de `main` y `feature/dashboard-web` | `rama-cris` histórica |
| --- | --- | --- |
| Dataset y objetivo | 87 municipios. `v19e_f=1 / universo TIC × 100`, conservando sin especificar. Comprueba código, nombre, denominador y tasa contra EDA. | Los mismos municipios y el mismo objetivo; conciliación con EDA y verificación del hash de la fuente. |
| Predictores | Urbanidad, energía de cualquier fuente, computadora, celular, personas y dos definiciones de habitaciones. Equipamiento y habitaciones de B calculados sobre válidos. | Urbanidad, electricidad de red pública, computadora, celular, personas y tres o más habitaciones. Las afirmativas se dividen por el universo TIC. |
| No respuesta | Excluida del denominador de los predictores correspondientes. Imputación municipal por mediana dentro del fold si falta una tasa. | Entra al denominador cuando se mide la proporción de afirmativas. Pipeline municipal con mediana. |
| Protocolo histórico | 69/18, semilla 777, KFold de cinco particiones. Evaluó 608 candidatos por variante. | 60/27, semilla 777, KFold de cinco particiones. 608 candidatos y comparación con árbol de profundidad 2. |
| Interpretación | Reglas, importancias, residuos, baseline y panel FastAPI/React. | Reglas, importancias, errores, diagramas, guía y artefactos independientes. |

## Protocolo común

Una fila por municipio, en orden de código. Mismo objetivo censal, misma partición 69/18 con semilla 777 y sin estratificar, exactamente los mismos folds de `KFold(5, shuffle=True, random_state=777)` en train. La imputación se ajusta en cada fold. Predictores de Internet, derivados del objetivo e identificadores quedan fuera de la matriz de entrenamiento.

Se compararon A (promedio del código de habitaciones), B (tres o más entre respuestas válidas) y C (definiciones de Cristopher para red pública y proporciones sobre todo el universo). Cada variante usa 608 combinaciones de `max_depth=1…19`, `min_samples_split=2…9` y `min_samples_leaf=1…4`. Se predefinió mínima media de MSE de CV con preferencia B, C, A dentro de `1e-8 + 1e-6 × mínimo MSE`. B respeta la categoría abierta ocho o más y conserva denominadores válidos. Solo el ganador y la media de entrenamiento se evalúan en test.

| Variante | Profundidad / split / hoja | MSE CV promedio (pp²) | Desviación entre folds (pp²) |
| --- | --- | ---: | ---: |
| A | 7 / 8 / 1 | 33,128465 | 10,453981 |
| **B** | **7 / 8 / 1** | **32,305246** | **11,463718** |
| C | 4 / 7 / 1 | 33,935490 | 9,861315 |

La variante **B** ganó por CV en entrenamiento. La evaluación común reproduce la configuración y los resultados numéricos publicados antes en `main`. El MAE 4,692 pp de `rama-cris` histórica corresponde a 27 casos de prueba, una definición de predictores y una grilla aplicada a otra partición. Ese valor queda documentado como histórico.

| Modelo evaluado en los 18 municipios reservados | MAE (pp) | MSE (pp²) | RMSE (pp) | R² |
| --- | ---: | ---: | ---: | ---: |
| Árbol oficial B | 5,047918 | 44,113497 | 6,641799 | 0,460415 |
| Baseline de media de train | 8,898896 | 113,197065 | 10,639411 | −0,384596 |

El MAE de entrenamiento del árbol fue 1,904241 pp. Con 87 municipios y posibles relaciones espaciales, la diferencia entre train y test y la variabilidad entre folds limitan lo que puede afirmarse. Las diferencias entre candidatos son menores que la dispersión entre folds y no acreditan superioridad poblacional. Una futura validación agrupada por provincia permitiría medir la dependencia espacial y la transferencia territorial.

Fuentes técnicas de la evaluación: `src/decision_tree_regression.py`, `outputs/modelado/comparacion_features_habitaciones.csv`, `outputs/modelado/gridsearch_arbol_regresion.csv`, `outputs/modelado/particion_arbol_regresion.csv` y `outputs/modelado/predicciones_arbol_regresion_test.csv`. Los resultados de las otras ramas siguen consultables en sus commits originales.
