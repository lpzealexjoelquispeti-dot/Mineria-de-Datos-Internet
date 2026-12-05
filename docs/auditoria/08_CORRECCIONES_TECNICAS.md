# Correcciones técnicas y verificación

## Causas y correcciones

| Problema | Causa comprobada | Corrección |
| --- | --- | --- |
| FastAPI respondía HTTP 500 | La instalación abierta resolvía FastAPI 0.165.1 con OpenTelemetry API 1.46.0. El middleware llama a `get_logger` con argumentos que esa combinación rechaza con `TypeError`. | Se fija el par probado FastAPI 0.165.1 y OpenTelemetry API 1.45.0. Se comprobó una instalación limpia y se ejecutó la suite del backend con el valor normal de UTF-8 en Windows. |
| Dos pruebas fallaban al leer acentos en Windows | `Path.read_text()` sin `encoding` elegía cp1252 y fallaba con bytes UTF-8 válidos. | Lectura UTF-8 explícita en tests y notebook H3.3. Se conservó el manejo de BOM en los CSV censales y de tablas. |
| Cuatro literales JSON `NaN` | `categoria_codigo` y `categoria` no aplican a los dos predictores numéricos `tot_pers` y `v13_habitac`. Pandas representa esos valores ausentes como `NaN`, y el codificador JSON estándar no invoca `default` para un `float` ya reconocible. | Se traducen esos metadatos a `null`. `allow_nan=False` rechaza cualquier otro valor no estándar. Se actualizaron exactamente cuatro valores del artefacto publicado. Las métricas conservan su valor. El panel usa las importancias agregadas y su contrato no exige esos rótulos. |
| Comparación histórica de H3.3 sin protocolo común | Limber y Cristopher usaron distintas definiciones de entradas y separaciones de municipios. | Se compararon A/B/C con el mismo split, folds y código de evaluación. Pydantic y TypeScript admiten las tres variantes y el dashboard muestra el criterio de selección. [Comparación final H3.3](../modelos/09_COMPARACION_FINAL_H3_3.md) |
| Recuperación parcial de fuentes | El descargador anterior extraía únicamente tres miembros y la conexión oficial había agotado el tiempo en la auditoría. | El descargador basado en `8819a14` admite un ZIP local, comprueba todos los tamaños y SHA-256 y extrae los seis archivos sin sustituir un original existente. |
| Sobrescritura al regenerar | Los puntos de entrada históricos escriben en `outputs/`. | El flujo integral escribe en una carpeta propia bajo `ejecuciones/`, registra estado y verifica huellas antes de reutilizar etapas. Los artefactos históricos se conservan en `main` `91f7dd0` y en la exportación de la auditoría anterior. |

La versión 1.45.0 se eligió por la respuesta observada con el mismo FastAPI, no por el sistema operativo. `pip check` confirma el conjunto instalado, mientras que la prueba real de `/api/health` y de los endpoints es la que detecta la incompatibilidad de ejecución. Las versiones de las bibliotecas numéricas utilizadas por los modelos también quedaron explícitas. [Código de la API de registros de OpenTelemetry](https://github.com/open-telemetry/opentelemetry-python/tree/main/opentelemetry-api/src/opentelemetry/_logs)

## Comandos verificables

- `python scripts/descargar_datos_censo.py --solo-verificar` validó los seis originales. Las pruebas pequeñas cubren extracción con acentos y espacios, archivo preexistente y alteración detectable por huella.
- `python -m scripts.reproducir_proyecto --id entrega` ejecuta el flujo completo. Las etapas `eda`, `logistica`, `clasificacion`, `h33`, `kmeans` y `evaluacion` se seleccionan con `--etapas`. `ejecucion.json` registra el resultado por etapa. `outputs/evaluacion/` conserva la matriz y las diferencias contra los artefactos publicados al iniciar la evaluación.
- En Windows se instaló el backend en un entorno nuevo, `pip check` terminó correctamente y las 10 pruebas pasaron con `PYTHONUTF8=0`. En Ubuntu WSL2 se instaló con Python 3.12.3 y se verificaron 137 dependencias. La compilación de React y TypeScript terminó correctamente, con el aviso previo sobre el tamaño del paquete principal.
- La evaluación práctica individual del hito 3 pide OLS sobre `insurance.csv`. El enunciado grupal solicita trabajar con el dataset del proyecto y presenta logística o árbol para clasificación. La revisión del repositorio de Team Rocky no halló una implementación lineal para conectividad. Se mantuvo el alcance del proyecto grupal. [Evaluación práctica individual](https://github.com/ealaurel/MINERIA_DATOS_2026_2/blob/main/evaluacion2_practica_hito3_v2.md) · [Evaluación grupal](https://github.com/ealaurel/MINERIA_DATOS_2026_2/blob/main/h3_03_evaluacion1_grupal_proyecto_crisp_dm%20copy.md)

## Evidencia de ejecución

`entrega-fase3` completó las seis etapas en Windows y generó la matriz de 48 hallazgos. La clasificación consumió 465,3 segundos en esa sesión. Accuracy, precisión, recall, F1 y AUC de prueba de H3.1 y H3.2 coincidieron con los resultados históricos. El error numérico máximo de la comparación de H3.3 fue inferior a `1e-12`. Tras incorporar las seis figuras EDA al flujo, una ejecución adicional de Windows comprobó su generación y reutilizó la etapa con el mismo identificador y huellas verificadas.

`entrega-fase3-wsl` completó las seis etapas con Python 3.12.3 en Ubuntu WSL2. Se compararon las matrices de ambos sistemas (48 filas y 12 columnas), las dos tablas de predicciones de clasificación (207.869 filas cada una) y las predicciones de H3.3 (18 filas), con tolerancia numérica `1e-10`. Todas coincidieron. Se comprobó la presencia de todas las figuras de archivo referenciadas en la matriz de esa ejecución.

| Verificación final | Windows | Ubuntu WSL2 |
| --- | --- | --- |
| Minería, integridad, particiones y serialización | 35 aprobadas en 68,93 s | 35 aprobadas en 194,67 s |
| Endpoints FastAPI | 10 aprobadas en instalación limpia. Se repitieron con las tres variantes H3.3 publicadas. | 10 aprobadas |
| Notebooks actualizados | 23 celdas H3.3 y 6 celdas K-Means ejecutadas, sin errores de celda | El flujo por script reprodujo las salidas numéricas |

Playwright cargó la compilación final en `127.0.0.1:5173`, obtuvo HTTP 200 del endpoint H3.3, leyó A/B/C y la variante B, comprobó los dos gráficos del panel y activó los filtros Rural e Internet móvil. La prueba no registró errores de ejecución en la página.

La cobertura reproduce los datos de la auditoría. El codo geométrico de K-Means fue `k=4` y la silueta máxima eligió `k=2` (`0,789965`). La segmentación sigue siendo descriptiva. [Matriz de resultados](../metodologia/10_MATRIZ_TRAZABILIDAD.md)
