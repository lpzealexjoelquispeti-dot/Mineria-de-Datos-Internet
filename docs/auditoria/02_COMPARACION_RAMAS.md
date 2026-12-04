# Comparación de ramas e integración

## Inventario de referencias y relaciones de historial

Los ocho pares local/remoto se comprobaron con `git branch -avv`, `git rev-list --left-right --count` y `git ls-remote --symref origin`. Cada par tiene 0 commits adelantados y 0 atrasados respecto de su seguimiento. `origin/HEAD` apunta a `origin/rama-alex`. El repositorio tiene 21 commits distintos alcanzables.

| Rama local | Seguimiento | Punta | Solo `main` / solo rama | Contenido distintivo |
| --- | --- | --- | ---: | --- |
| `main` | `origin/main` | `91f7dd0` | 0 / 0 | EDA, H3.1, H3.2, H3.3 de Limber, web, documentación grupal y K-Means H4.1. |
| `rama-alex` | `origin/rama-alex` | `82f07d3` | 1 / 0 | Historia de integración y respuestas CRISP-DM. El commit posterior de K-Means está en `main`. |
| `rama-cris` | `origin/rama-cris` | `8819a14` | 8 / 4 | H3.3 paralelo, guía, informe académico y descargador del INE. |
| `rama-limber` | `origin/rama-limber` | `fefe708` | 16 / 0 | Apunta al primer Excel. Los aportes técnicos de Limber aparecen en las ramas `feature/`. |
| `rama-galilea` | `origin/rama-galilea` | `fefe708` | 16 / 0 | Solo `La Paz - TIC.xlsx` del commit inicial. |
| `rama-villa` | `origin/rama-villa` | `fefe708` | 16 / 0 | Mismo commit y mismo archivo que `rama-galilea` y `rama-limber`. |
| `feature/dashboard-web` | `origin/feature/dashboard-web` | `99ac865` | 10 / 0 | Aplicación web y modelos supervisados integrados por historial en `main`. |
| `feature/eda-limber` | `origin/feature/eda-limber` | `6f0fa37` | 15 / 0 | EDA con notebook, tablas y gráficos en `outputs/`, ya integrado por historial. |

## Aportes pendientes de `rama-cris`

La diferencia de puntas `git diff --name-status main rama-cris` incluye la guía `docs/H3_3_GUIA.md`, `Proyecto_DM_Fase2_UNIFRANZ_clasificacion_6_paginas.pdf`, `scripts/descargar_datos_censo.py` y 14 archivos bajo `outputs/h3_3/`. Entre ellos están un modelo serializado, datos municipales, métricas, predicciones, grilla, partición y gráficos. La lógica alternativa comparte nombre de archivo con `src/decision_tree_regression.py`, `scripts/entrenar_arbol_regresion.py`, `tests/test_decision_tree_regression.py` y el notebook H3.3 de `main`. El directorio `outputs/h3_3/` no está conectado al API ni al frontend de `rama-cris`.

Git reportó dos ancestros comunes para `main` y `rama-cris`, `b55a0f9` y `e6cdd26`. Al usar `git diff main...rama-cris` emitió `multiple merge bases`. Para el inventario se usó la diferencia entre puntas y se revisaron ambos ancestros y los commits exclusivos. La divergencia coincide con trabajo paralelo sobre README, notebook H3.3, código de preparación, entrenamiento y tests. En `main` también hay esquema, endpoint, hook y panel H3.3, así como K-Means y los notebooks de evaluación. Conviene preservar esas piezas en cualquier propuesta futura de integración y tratar las diferencias de puntas como evidencia de riesgo, no como un resultado de fusión ejecutada.

## Dos implementaciones del árbol municipal

| Aspecto | H3.3 en `main` | H3.3 en `rama-cris` |
| --- | --- | --- |
| Universo y objetivo | 87 municipios. `pct_algun`, con las respuestas sin especificar en el denominador. | Mismo objetivo y mismos 87 municipios, verificados contra EDA. |
| Partición | 69/18, 80/20, semilla 777. | 60/27, 70/30, semilla 777. Los 18 municipios de prueba de `main` están entre los 27 de Cris. |
| Predictores | Electricidad disponible, computadora y celular entre respuestas válidas. Compara promedio de códigos de habitaciones con proporción de tres o más. | Electricidad de red pública (`v09_energia=1`), porcentajes sobre el universo y proporción de tres o más habitaciones. Incluye urbanidad y personas, como `main`. |
| Selección y validación | Cinco folds en entrenamiento. Dos variantes, 608 combinaciones por variante. Elige B por MSE. | Cinco folds en entrenamiento. 608 combinaciones. Compara media de train, árbol inicial de profundidad 2 y árbol ajustado. |
| Árbol final | Profundidad 7, split 8, hoja 1. MAE 5,048 pp y R² 0,460. | Profundidad 7, split 7, hoja 1. MAE 4,692 pp y R² 0,570. |
| Exportación y uso | `outputs/modelado/`, `outputs/modelos/`, API y panel web. | `outputs/h3_3/` con gráficos y guía independiente. |

Los valores de MAE y R² describen poblaciones de prueba distintas. Para seleccionar una variante hacen falta un conjunto de evaluación común, los mismos folds, un acuerdo sobre electricidad y denominadores y una prueba que preserve el contrato de la API.

## Duplicados y alcance de integración

La agrupación de blobs de `git ls-tree -r` no detectó dos rutas con contenido idéntico dentro de `main` ni dentro de `rama-cris`. Hay duplicación funcional de H3.3, documentación de evaluación parcialmente solapada y artefactos compartidos entre puntas. Los dos notebooks de evaluación de `main` cumplen roles similares y deben quedar referenciados o consolidados con trazabilidad. Los tres historiales individuales que apuntan a `fefe708` no son evidencia de tres aportes al Excel. [Repositorio y ramas de GitHub](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/branches)
