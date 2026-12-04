# Pruebas del dashboard

La validación de la Tarea 5 usa los resultados publicados y conserva los originales censales. Para repetir las suites y levantar la API y React, consulta el [README](../README.md#abrir-el-dashboard-con-resultados-publicados).

| Comprobación | Resultado |
| --- | --- |
| Integridad de insumos | Los seis originales coincidieron con el manifiesto SHA-256. |
| Minería en Windows y Ubuntu WSL2 | 36 pruebas aprobadas en cada plataforma. |
| FastAPI en Windows y Ubuntu WSL2 | 19 pruebas aprobadas en cada plataforma. Incluyen validación de K-Means, CSV incompletos o inválidos, matriz de resultados, imagen y niveles del clasificador. |
| Matriz de 48 hallazgos | Se recalcularon desde los agregados y las predicciones en una copia temporal. Diferencia absoluta máxima de 0. |
| TypeScript y producción | `npm run build` completó TypeScript y Vite con módulos de análisis cargados bajo demanda. |
| Navegación en Chromium | Se inspeccionaron los 13 módulos a 1920 × 1080, 1366 × 768 y 390 × 844. Se comprobó el menú móvil. Las tablas anchas conservan su propio desplazamiento. |
| Respuesta inicial | El resumen solicita cuatro recursos de API en una carga nueva. |
| Evidencia | [Capturas de los módulos](evidencias/dashboard/README.md). |

En el entorno restringido de Windows, la prueba de extracción con enlace duro recibió acceso denegado. La suite obtuvo 36 aprobaciones al repetirse con permisos para crear el enlace dentro del directorio temporal de pytest.
