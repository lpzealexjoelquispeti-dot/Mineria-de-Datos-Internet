# Guía de demostración del dashboard

## Preparar la exposición

Inicia FastAPI y la compilación de producción según el [README](../README.md#abrir-el-dashboard-con-resultados-publicados). Abre el resumen en `http://127.0.0.1:5173/#resumen`. Usa **Presentación** para cambiar de módulo desde el selector superior y **Pantalla completa** con la pestaña enfocada. Los detalles de método se pueden desplegar durante la demostración si alguien pregunta por el origen de una cifra.

## Recorrido propuesto

| Orden | Mostrar | Comunicar |
| --- | --- | --- |
| 1 | Resumen ejecutivo | El Censo 2024 identifica 1.069.838 viviendas TIC en 87 municipios. Algún acceso llega al 69,95 %. |
| 2 | Comprensión del negocio, datos y preparación | El diagnóstico se organiza por territorio. Señala fuente INE, filtro departamental, exclusiones y cambios de denominador entre EDA, clasificación y agregación municipal. |
| 3 | EDA y brecha urbano-rural | Abre el hallazgo de Limber Soto Cazu. La tasa urbana es 84,07 %, la rural 46,82 % y la diferencia 37,25 pp. Filtra Rural y elige una provincia. Recomienda priorizar el diagnóstico rural sin atribuir causalidad. |
| 4 | Regresión logística, árbol de clasificación y comparación | Alterna la matriz entre viviendas y porcentaje por clase real. En el árbol, cambia al umbral Youden. Superpone las curvas ROC sobre la misma prueba y explica qué error interesa reducir. |
| 5 | Árbol municipal | Presenta la variante B y el baseline. MAE 5,048 frente a 8,899 pp, reducción aproximada de 43,3 % y R² de 0,460. Cambia de **Real y predicho** a **Residuos** y señala la limitación de 18 municipios de prueba. |
| 6 | K-Means | En **Perfiles y centroides**, señala un punto y filtra el grupo de dos municipios. Abre **Elección de k** y contrasta el codo en k = 4 con el máximo de silueta en k = 2. |
| 7 | Evaluación integral y hallazgos | Separa vivienda, tasa municipal y perfil. Recuerda que cada técnica tiene su propia métrica y aplicación. |
| 8 | Reproducibilidad y metodología | Abre un hallazgo, muestra su fuente y el artefacto que lo sustenta. Si hace falta, exporta un CSV o SVG al salir del modo presentación. |

Para una defensa breve, concentra el tiempo en el resumen, la brecha urbano-rural, la regresión municipal, K-Means y la trazabilidad. Conserva la [carpeta de capturas](evidencias/dashboard/README.md) como evidencia visual del recorrido.
