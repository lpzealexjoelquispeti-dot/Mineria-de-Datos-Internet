# Auditoría técnica de Conectividad Digital en La Paz

Team Rocky · 4 de diciembre de 2026 · Windows · `main` `91f7dd0e2e23c33162815e40dafbe71f26f73942`.

## Resultado ejecutivo

Los seis originales censales se recuperaron y verificaron. El EDA volvió a producir 1.069.838 viviendas del universo TIC, 87 municipios y 20 provincias. Los entrenamientos de logística, árbol de clasificación y ambos árboles municipales reprodujeron las métricas guardadas. K-Means volvió a producir los mismos tres CSV. FastAPI y el dashboard React funcionan con el entorno local de compatibilidad documentado. Aprobaron 41 pruebas de `main` y 13 de `rama-cris`. Los informes de [métricas](../metodologia/04_METRICAS_Y_TRAZABILIDAD.md) y [reproducibilidad](../reproducibilidad/05_REPRODUCIBILIDAD.md) detallan qué se recalculó o reejecutó.

Las prioridades son fijar el entorno de Windows, corregir el JSON de clasificación que emite `NaN`, reconciliar las variantes de H3.3 sobre un protocolo común y regularizar el flujo de ramas y la estructura solicitada por el docente.

## Estado del proyecto y de los datos

- `src/` y `scripts/` procesan microdatos censales, verifican las fuentes y construyen resultados. `outputs/` contiene CSV, JSON, figuras y modelos ya entrenados. Los tres `.joblib` versionados cargaron como pipelines con el scikit-learn instalado. `notebooks/` documenta EDA, modelado y CRISP-DM.
- `backend/` transforma agregados y resultados en una API de consulta. `frontend/` consume esa API con React, TypeScript, Vite y Recharts. Los CSV censales permanecen en `Base de datos CSV/`, excluida por Git.
- El ZIP oficial de 430.272.612 bytes coincide con la huella publicada por el INE. Los seis archivos coinciden con tamaño y SHA-256 del manifiesto del grupo. El descargador de `rama-cris` se ejecutó con el ZIP preexistente ya verificado y se completó por separado la extracción de las tres entidades restantes. [Portal oficial de descargas del INE](https://cpv2024.ine.gob.bo/index.php/principal/descargas/)

## Prueba funcional web

FastAPI se arrancó en `127.0.0.1:8000` y Vite sirvió la compilación en `127.0.0.1:5173`. Se visitó la página con Playwright. Cargaron los indicadores, la comparación urbana/rural, la distribución, rankings, outliers y las tres secciones de modelos. Se contaron 17 SVG de Recharts con el tablero cargado. En el viewport de 390 px se comprobó el ancho de documento y la presencia de los gráficos, sin errores de ejecución de la página en esa pasada. El cambio a **Rural** y **Internet móvil** actualizó rankings y distribución y devolvió HTTP 200 para las solicitudes correspondientes. Los indicadores principales siguieron mostrando el agregado departamental de acuerdo con el alcance que indica la interfaz.

| Comprobación | Resultado observado |
| --- | --- |
| `/api/health`, `/api/resumen`, área y distribución | HTTP 200 y CORS para el origen local del frontend. `/api/resumen` devolvió 748.401 y 69,95460995 %. |
| `/api/conectividad/municipios` | Área rural y métrica móvil devolvieron 87 municipios con observaciones. Área inválida devolvió HTTP 422. |
| Endpoints de logística y árbol de clasificación | HTTP 200. Los cinco valores de prueba coinciden con los JSON y el recálculo desde predicciones. |
| Endpoint del árbol de regresión | HTTP 200. MAE 5,04791784 pp y R² 0,46041540 de `main`. |
| K-Means | Los CSV y el notebook funcionan. El endpoint probado `/api/mineria/kmeans` devolvió HTTP 404 y la interfaz carece de una sección de segmentación. |
| Vite y Recharts | La compilación finalizó con 2.216 módulos transformados. Vite señaló un paquete JS de 679,83 kB minificados y npm marcó Recharts 2.15.4 como obsoleto. |

## Incidencias técnicas

| Prioridad | Evidencia | Efecto |
| --- | --- | --- |
| Alta | FastAPI 0.165.1 con `opentelemetry-api` 1.46.0 falló en `fastapi/telemetry/_asgi.py` con `TypeError: get_logger() takes 1 positional argument but 3 positional arguments (and 1 keyword-only argument) were given`. La resolución original de `pip` daba 10 fallos de backend y HTTP 500. | Se verificó el funcionamiento con OpenTelemetry 1.45.0 en `.venv`. Los requisitos versionados siguen abiertos y una instalación nueva puede reproducir el fallo. |
| Alta | Con el entorno corregido, `backend/tests/test_arbol_regresion.py` aún produjo dos `UnicodeDecodeError` por `read_text()` sin codificación explícita bajo cp1252. Con `PYTHONUTF8=1` se obtuvieron 10 aprobados. | La API lee JSON con UTF-8 explícito. La incidencia observada afecta la portabilidad de los tests. |
| Alta | `outputs/modelado/metricas_arbol_clasificacion.json` contiene cuatro valores literales `NaN` en metadatos irrelevantes para las métricas. `json.loads` con `parse_constant` estricto rechazó el artefacto. | El backend Python sirvió una respuesta válida en la prueba. Un consumidor JSON estricto del archivo puede fallar. |
| Media | `useDashboard` envía diez solicitudes al cambiar un filtro, incluidas métricas sin relación con el filtro. `Promise.all` trata como un fallo global el error de una solicitud de ese grupo. | Aumenta las solicitudes y acopla la disponibilidad de paneles. El panel de regresión municipal tiene su propio hook. |
| Media | El KPI visual redondea a un decimal. El 69,95460995 % se muestra como 70,0 % y la consigna usa 69,95 %. | Diferencia de presentación. Para la exposición, véase el indicador con denominador y precisión en el informe de métricas. |

## Integridad del trabajo

Las operaciones de auditoría se hicieron sobre archivos versionados de referencia y sobre copias obtenidas con `git archive`. Los resultados regenerados quedaron bajo `.venv/auditoria-entorno/`. Se comprobó el estado de `main` al cierre. Las decisiones de integración, cambios de código y ajustes de resultados quedan fuera de esta fase.
