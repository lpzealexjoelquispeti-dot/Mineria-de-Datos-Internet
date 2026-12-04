# Guía de demostración del dashboard

## Preparar la exposición

Inicia FastAPI y la compilación de producción según el [README](../README.md#abrir-el-dashboard-con-resultados-publicados). Abre el resumen en `http://127.0.0.1:5173/#resumen`. Comprueba que la barra de navegación muestra los módulos y que los resultados se cargan. Usa **Presentación** y **Pantalla completa** cuando el proyector esté conectado. El selector superior permite saltar entre módulos.

## Recorrido propuesto

| Orden | Mostrar | Comunicar |
| --- | --- | --- |
| 1 | Resumen ejecutivo | El Censo 2024 identifica 1.069.838 viviendas TIC en 87 municipios. Algún acceso llega al 69,95 %. |
| 2 | Comprensión del negocio, datos y preparación | El diagnóstico se organiza por territorio. Señala fuente INE, filtro departamental, exclusiones y cambios de denominador entre EDA, clasificación y agregación municipal. |
| 3 | EDA y brecha urbano-rural | Abre el hallazgo de Limber Soto Cazu. La tasa urbana es 84,07 %, la rural 46,82 % y la diferencia 37,25 pp. Filtra Rural y elige una provincia. Recomienda priorizar el diagnóstico rural sin atribuir causalidad. |
| 4 | Regresión logística, árbol de clasificación y comparación | Muestra una confusión y superpone las curvas ROC en la misma partición. Explica cómo se puede elegir un modelo según la importancia de interpretar asociaciones, explicar decisiones o estudiar tipos de error. |
| 5 | Árbol municipal | Presenta la variante B y el baseline. MAE 5,048 frente a 8,899 pp, reducción aproximada de 43,3 % y R² de 0,460. Señala un residuo y la limitación de 18 municipios en prueba. |
| 6 | K-Means | Contrasta codo en k = 4 y máximo de silueta en k = 2. En la dispersión, señala los centroides. Filtra el perfil de dos municipios y explica qué caracteriza al segmento según las tasas publicadas. |
| 7 | Evaluación integral y hallazgos | Separa vivienda, tasa municipal y perfil. Recuerda que cada técnica tiene su propia métrica y aplicación. |
| 8 | Reproducibilidad y metodología | Abre un hallazgo, muestra su fuente y el artefacto que lo sustenta. Si hace falta, exporta un CSV o SVG al salir del modo presentación. |

Para una defensa breve, concentra el tiempo en el resumen, la brecha urbano-rural, la regresión municipal, K-Means y la trazabilidad. Conserva la [carpeta de capturas](evidencias/dashboard/README.md) como evidencia visual del recorrido.
