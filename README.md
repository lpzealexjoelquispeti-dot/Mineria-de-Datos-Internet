# Conectividad Digital en La Paz

## Descripción

Aplicación web para explorar el acceso a Internet fijo y móvil en La Paz según el **Censo de Población y Vivienda 2024**, estimar el acceso por vivienda, priorizar intervenciones municipales y simular cómo cambiaría la métrica base con nuevas conexiones.

La [entrega de la Tarea 6](docs/entrega_final/tarea_6/README.md) reúne el informe, la defensa, la matriz del docente y el recorrido local de los módulos nuevos.

El proyecto reúne el EDA, la regresión logística, el árbol de clasificación, el árbol de regresión municipal y la segmentación K-Means. FastAPI expone los artefactos procesados y React organiza el análisis, su evaluación y la demostración práctica.

La unidad de análisis del EDA y H3_1/H3_2 es el registro de vivienda. H3_3 y H4_1 usan una fila por municipio. El universo TIC comprende viviendas particulares (tipos 1–6) con personas presentes (ocupación 0/1). Los registros fuera de ese universo no se consideran viviendas sin Internet.

## Arquitectura

```text
Censo 2024 (CSV + diccionario oficial)
                 ↓
       Pipeline Python en src/
                 ↓
  results/ (JSON y CSV agregados pequeños)
                 ↓
            FastAPI
                 ↓
      React + TypeScript + Vite
```

FastAPI sirve los agregados y ejecuta inferencia con los dos pipelines de vivienda guardados en `results/modelos/`. `src.pipeline` y los scripts de entrenamiento procesan los microdatos por separado y publican sus artefactos en `results/`. El backend mantiene en caché los resultados y los pipelines utilizados durante la demostración.

El notebook usa las funciones estadísticas centrales de `src/mining.py` para la comparación departamental, las agregaciones geográficas y la detección IQR. Así se mantienen los mismos denominadores y la misma metodología entre el EDA y los resultados servidos.

## Tecnologías

- Python 3.12
- Pandas y NumPy
- scikit-learn para los pipelines predictivos y las métricas de clasificación y regresión
- statsmodels para la inferencia estadística con `Logit`
- joblib para guardar el pipeline entrenado de forma reproducible
- Matplotlib y seaborn para el EDA existente
- openpyxl para el diccionario censal
- FastAPI, Pydantic y Uvicorn
- pytest y httpx
- React 19, TypeScript y Vite
- Recharts para visualización interactiva

## Fuentes

Coloque los originales con sus nombres exactos en `data/originales/`:

| Archivo | Uso |
|---|---|
| `Vivienda_CPV-2024.csv` | Fuente de todas las observaciones estadísticas |
| `Diccionario de variables CPV 2024.xlsx` | Categorías, descripciones y nombres geográficos oficiales |
| `Cuestionario censal 2024.pdf` | Referencia documental |
| `Persona_CPV-2024.csv` | Solo inspección del EDA; no participa en estadísticas |
| `Emigracion_CPV-2024.csv` | Solo inventario/inspección |
| `Mortalidad_CPV-2024.csv` | Solo inventario/inspección |

Los microdatos están excluidos de Git y nunca son modificados por el pipeline. Las huellas SHA-256 de las fuentes utilizadas se guardan en `results/resumen_eda.json`.

## Instalación y reproducción desde un clon

Usa Python 3.12, Node.js con npm y Git. El análisis fija las versiones de Pandas, NumPy, SciPy, scikit-learn, statsmodels y joblib verificadas en Windows y Ubuntu WSL2. El backend usa el par FastAPI 0.165.1 / OpenTelemetry API 1.45.0 por compatibilidad de la firma de `get_logger`.

### Abrir el dashboard con resultados publicados

La exposición usa los agregados versionados en `results/`. Los microdatos y el entrenamiento se requieren para regenerar las salidas del análisis.

**Windows PowerShell**, en dos terminales desde la raíz.

```powershell
py -3.12 -m venv .venv
& '.\.venv\Scripts\python.exe' -m pip install -r backend/requirements.txt
& '.\.venv\Scripts\python.exe' -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 5173 --strictPort
```

**Linux o Ubuntu WSL2**, en dos terminales desde la raíz.

```bash
python3.12 -m venv .venv-linux
. .venv-linux/bin/activate
python -m pip install -r backend/requirements.txt
python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

```bash
cd frontend
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 5173 --strictPort
```

Abre el [dashboard local](http://127.0.0.1:5173/) y la [API interactiva](http://127.0.0.1:8000/docs). Usa **Presentación** para ocultar la barra lateral y saltar entre módulos, y **Pantalla completa** para proyectar. En desarrollo, `npm run dev` ofrece recarga automática en el mismo puerto. Si usas otro puerto web, ajusta `CORS_ORIGINS` al origen exacto. Si la API cambia de host o puerto, configura `VITE_API_URL` antes de compilar.

Las rutas nuevas son `/api/preparacion`, `/api/trazabilidad`, `/api/mineria/kmeans`, `/api/mineria/arbol-clasificacion/niveles` y `/api/graficos/{grafico}`. La guía incluye filtros, exportaciones, unidades de análisis y cómo mostrar cada resultado durante la defensa. [Documentación del dashboard](docs/20_DASHBOARD_FINAL.md) · [Guía de demostración](docs/24_GUIA_DEMOSTRACION_SISTEMA.md)

**Windows PowerShell**, desde la raíz. `py -3.12` puede sustituirse por la ruta al Python 3.12 instalado.

```powershell
py -3.12 -m venv .venv
& '.\.venv\Scripts\python.exe' -m pip install -r requirements.txt -r backend/requirements.txt
& '.\.venv\Scripts\python.exe' -m pip check
& '.\.venv\Scripts\python.exe' scripts/descargar_datos_censo.py
& '.\.venv\Scripts\python.exe' -m scripts.reproducir_proyecto --id entrega
& '.\.venv\Scripts\python.exe' -m pytest -q tests
Push-Location backend
& '..\.venv\Scripts\python.exe' -m pytest -q
Pop-Location
```

**Linux o Ubuntu WSL2**, desde la raíz.

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt -r backend/requirements.txt
python -m pip check
python scripts/descargar_datos_censo.py
python -m scripts.reproducir_proyecto --id entrega
python -m pytest -q tests
(cd backend && python -m pytest -q)
```

En WSL2 crea un entorno propio y usa una ruta distinta si ya existe el entorno de Windows, por ejemplo `.venv-linux`. Usa `npm ci` desde `frontend/` y ejecuta `npm run build` o `npm run dev`. En PowerShell puede usarse `npm.cmd` para evitar que se seleccione el shim PowerShell.

### Descarga oficial e integridad

El descargador de `rama-cris` (commit `8819a14`) se amplió para los seis originales. Si ya están presentes y coinciden con el manifiesto, reutiliza los archivos locales. Si faltan, reutiliza el ZIP local o descarga el ZIP oficial de Nimbus y compara los 430.272.612 bytes y el SHA-256 publicado antes de extraer. Cada salida se contrasta con `data/manifiestos/integridad_originales.json`. Los archivos alterados se reportan para revisión. [Portal oficial de descargas del INE](https://cpv2024.ine.gob.bo/index.php/principal/descargas/)

Si Nimbus agota el tiempo, conserva o consigue una copia del ZIP original mediante el INE y pásala con `--zip "ruta con espacios/Base de datos CSV.zip"`. También puedes usar `--solo-verificar` para comprobar los seis archivos sin descargar. El PDF está disponible por separado en ANDA. Los tamaños y las huellas de cada archivo se documentan en [05_REPRODUCIBILIDAD.md](docs/reproducibilidad/05_REPRODUCIBILIDAD.md). [Cuestionario censal en el catálogo ANDA](https://anda.ine.gob.bo/index.php/catalog/132/download/1404)

### Flujo integral y etapas

```text
python -m scripts.reproducir_proyecto --id entrega
python -m scripts.reproducir_proyecto --id entrega --etapas h33 kmeans
python -m scripts.reproducir_proyecto --id otra-ejecucion --etapas eda --jobs 2
```

El flujo verifica los originales, genera el EDA, entrena los modelos, segmenta y reconcilia las métricas de prueba desde las predicciones. El identificador fija una carpeta local bajo `ejecuciones/` con `ejecucion.json` (tareas, tiempos, errores, versiones y huellas) y sus propios `results/`. Retomar el mismo identificador reutiliza etapas completas si coinciden el código, las versiones y los hashes de las salidas. Un intento fallido se conserva para diagnóstico. Usa otro identificador al modificar código o recuperar una ejecución fallida. La matriz y las diferencias con los artefactos publicados al ejecutar quedan bajo `results/evaluacion/` de esa ejecución. Los originales y las ejecuciones quedan excluidos de Git.

La entrega incluye una matriz con 48 hallazgos contrastados, sus valores, procedencia, notebook o script, gráfico y limitaciones. [Matriz en Markdown](docs/metodologia/10_MATRIZ_TRAZABILIDAD.md) · [Matriz en CSV](docs/metodologia/10_MATRIZ_TRAZABILIDAD.csv)

Desde la raíz, ejecuta el dashboard con el conjunto publicado mediante `python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000` y, en otra terminal, `npm run dev` desde `frontend/`. Para servir una ejecución recién generada configura `CENSO_OUTPUTS_DIR` con su carpeta `results/` antes de iniciar Uvicorn. PowerShell acepta `$env:CENSO_OUTPUTS_DIR = (Resolve-Path 'ejecuciones/entrega/results').Path` y Bash acepta `export CENSO_OUTPUTS_DIR="$PWD/ejecuciones/entrega/results"`.

Para ejecutar los notebooks con resultados guardados bajo una ruta separada, ejecuta `jupyter nbconvert --to notebook --execute --output-dir ejecuciones/notebooks notebooks/H4_1_KMeans_Internet_LaPaz.ipynb`, o sustituye el nombre por el de H3.3. H3.3 genera sus artefactos en un directorio temporal. K-Means escribe en una carpeta nueva de `ejecuciones/`. Los notebooks históricos EDA, H3.1 y H3.2 pueden escribir bajo `results/`; ejecútalos en una copia con los originales verificados o usa el flujo integral para preservar las salidas de referencia.

## Procesamiento de datos

### Regeneración completa desde los CSV originales

Desde la raíz, con el entorno activado:

```bash
python -m src.pipeline
```

El proceso:

1. lee el diccionario oficial incluido;
2. detecta el código de La Paz;
3. recorre `Vivienda_CPV-2024.csv` en bloques de 200.000 filas;
4. conserva 16 variables y filtra La Paz;
5. determina el universo TIC aplicable;
6. valida categorías y correspondencias geográficas;
7. calcula resumen, áreas, provincias, municipios, distribución y outliers;
8. escribe artefactos agregados pequeños en `results/`.

La copia departamental comprimida se guarda en:

```text
results/datos/vivienda_lapaz_seleccion.csv.gz
```

Esa copia también está excluida de Git porque contiene microdatos.

### Regeneración rápida de desarrollo

Si la copia comprimida ya existe:

```bash
python -m src.pipeline --from-cache
```

Esta opción vuelve a calcular los artefactos agregados desde las filas departamentales reales y evita recorrer otra vez todo el CSV nacional. No cambia fórmulas ni denominadores.

### Notebook

El EDA narrativo y sus nueve gráficos permanecen en `notebooks/EDA_Internet_LaPaz.ipynb`. Para ejecutarlo y guardar salidas:

```bash
jupyter nbconvert --to notebook --execute --inplace --ExecutePreprocessor.timeout=600 notebooks/EDA_Internet_LaPaz.ipynb
```

## Regresión Logística

La primera iteración estima la probabilidad de acceso a Internet fijo y/o móvil en una vivienda u hogar de La Paz. El target `TIENE_ACCESO_INTERNET` se construye con la variable oficial `v19e_f`: `1` se codifica como acceso y `2` como ausencia de acceso; `9 = Sin especificar` no se convierte en la clase negativa.

Los predictores son `urbrur`, `v01_tipoviv`, `v09_energia`, `v19c_compu`, `v19d_celular`, `v13_habitac` y `tot_pers`. Las variables de Internet fijo, móvil y combinado se excluyen para evitar fuga de información. Las categóricas se imputan y codifican con one-hot encoding; las numéricas se imputan con la mediana.

Entrenar y regenerar los artefactos:

```bash
python scripts/entrenar_regresion_logistica.py
```

El comando usa el conjunto completo de registros válidos, divide `80/20` con `random_state=777` y estratificación, entrena `LogisticRegression(max_iter=1000)`, evalúa train/test, ajusta `statsmodels.api.Logit` sobre train y guarda:

- `results/modelado/metricas_regresion_logistica.json`;
- `results/modelado/matriz_confusion_test.csv`;
- `results/modelado/coeficientes_logisticos.csv`;
- `results/modelado/predicciones_test.csv.gz`;
- `results/modelado/resumen_statsmodels.txt`;
- `results/modelos/regresion_logistica.joblib`.

El modelo se guarda para permitir inferencia reproducible sin volver a ajustar el preprocesamiento. La API no lo entrena en cada petición: lee el JSON generado previamente.

El análisis narrativo está en `notebooks/Regresion_Logistica_Internet_LaPaz.ipynb`. Para ejecutarlo por completo:

```bash
jupyter nbconvert --to notebook --execute --inplace --ExecutePreprocessor.timeout=900 notebooks/Regresion_Logistica_Internet_LaPaz.ipynb
```

Los resultados se sirven mediante `GET /api/mineria/regresion-logistica`. La sección **Regresión Logística** del dashboard consume ese endpoint y muestra métricas, matriz de confusión, curva ROC, train frente a test, coeficientes y Odds Ratios sin cifras hardcodeadas.

## Árbol de Decisión — Clasificación

H3_2 predice el mismo target binario `TIENE_ACCESO_INTERNET` de H3_1 y reutiliza directamente su universo TIC, construcción del target, exclusión del código 9, limpieza de variables y partición estratificada. Los predictores son los mismos: `urbrur`, `v01_tipoviv`, `v09_energia`, `v19c_compu`, `v19d_celular`, `v13_habitac` y `tot_pers`. Ninguna variable de acceso a Internet se usa como predictor.

El pipeline aplica imputación por moda y one-hot encoding a categóricas, imputación por mediana a numéricas y `DecisionTreeClassifier(random_state=777)`, sin escalado. `GridSearchCV` usa cinco folds, `roc_auc`, `n_jobs=-1` y exclusivamente el conjunto de entrenamiento. Debido al tamaño censal, la búsqueda conserva todos los valores solicitados pero se ejecuta en dos etapas: profundidades 1–15 y luego el cruce de `min_samples_split` 2–9 con `min_samples_leaf` 1–5 en la mejor profundidad. No se reduce ni muestrea el dataset.

Entrenar y regenerar artefactos:

```bash
python scripts/entrenar_arbol_clasificacion.py
# Para releer el CSV nacional en lugar del cache departamental:
python scripts/entrenar_arbol_clasificacion.py --forzar-fuente
```

Se calculan accuracy, precision, recall, F1 y ROC-AUC en train y test, matriz de confusión, reporte de clasificación y curva ROC. Además del umbral estándar 0,5, se informa un umbral que maximiza el índice de Youden, seleccionado con probabilidades out-of-fold de train. Las importancias se guardan por feature one-hot y agregadas por variable original.

Artefactos principales:

- `results/modelado/metricas_arbol_clasificacion.json`;
- `results/modelado/matriz_confusion_arbol_test.csv`;
- `results/modelado/importancia_variables_arbol.csv`;
- `results/modelado/importancia_variables_arbol_agregada.csv`;
- `results/modelado/predicciones_arbol_test.csv.gz`;
- `results/modelado/gridsearch_arbol_clasificacion.csv`;
- `results/modelado/comparacion_modelos_clasificacion.csv`;
- `results/modelos/arbol_clasificacion.joblib`;
- `results/graficos/arbol_clasificacion_niveles_0_3.png`.

El notebook académico es `notebooks/H3_2_Arbol_Clasificacion_Internet_LaPaz.ipynb`; importa `src.decision_tree_classification` y consume resultados reales, sin hardcodear métricas. La API los sirve mediante `GET /api/mineria/arbol-clasificacion`.

## Árbol de Decisión — Regresión

H3_3 predice el **porcentaje de viviendas con acceso a Internet de cada municipio de La Paz** a partir de características censales agregadas. Una observación es un municipio, frente a las viviendas individuales de H3_1/H3_2. Es un problema de regresión con `DecisionTreeRegressor`, target continuo `PORCENTAJE_ACCESO_INTERNET` entre 0 y 100; no se compara directamente con métricas de clasificación.

El target conserva exactamente `pct_algun` del EDA: `v19e_f = 1 / universo TIC municipal × 100`, incluyendo respuestas sin especificar en el denominador. Se reutilizan la lectura y el diccionario de `src.pipeline`, la agregación de `src.mining` y la limpieza de H3_1/H3_2. El flujo se detiene si los códigos, nombres, denominadores o porcentajes discrepan de `results/tablas/municipios.csv` (tolerancia absoluta de 1e-8 puntos porcentuales). Los municipios se ordenan por código y no se duplican ni se generan observaciones sintéticas.

Predictores de A/B (seis variables por variante). C conserva urbanidad y personas, usa red eléctrica pública y divide las afirmativas de computadora, celular y tres o más habitaciones por el universo TIC completo.

| Variable | Construcción municipal |
|---|---|
| `pct_urbano` | Porcentaje urbano sobre las respuestas de área válidas del universo TIC |
| `pct_con_energia` | Porcentaje con electricidad; diccionario oficial: disponibilidad 1–4, ausencia 5 |
| `pct_computadora` | Porcentaje con computadora/laptop/tablet entre respuestas determinadas |
| `pct_celular` | Porcentaje con teléfono celular entre respuestas determinadas |
| `promedio_habitaciones` (A) | Media de códigos válidos 1–8; 8 significa ocho o más |
| `pct_3_o_mas_habitaciones` (B) | Códigos 3–8 / respuestas válidas 1–8 × 100 dentro del universo TIC; los inválidos quedan ausentes |
| `promedio_personas` | Media de valores válidos 0–9999 |

Los predictores se agregan sobre el mismo universo TIC, sin filtrar por acceso a Internet. Computadora y celular conservan la limpieza existente: 9 y vacíos son ausentes; no se convierten en No. En A/B las tasas de equipamiento utilizan respuestas determinadas por variable. En C, la tasa se define como afirmativas sobre el universo TIC. Las medias excluyen valores inválidos. Se guardan conteos válidos por municipio y faltantes municipales en el JSON para auditar los denominadores. No se imputan microdatos antes de agregar.

**Prevención de leakage:** una lista cerrada selecciona solo los seis predictores. Se excluyen Internet fijo/móvil/combinado, sus agregados, el target y los identificadores `municipio_codigo`/`municipio`. La imputación municipal por mediana está dentro del pipeline y se aprende exclusivamente de train o del subconjunto train de cada fold. No se aplica escalado.

```bash
python scripts/entrenar_arbol_regresion.py
# Releer los microdatos originales en bloques:
python scripts/entrenar_arbol_regresion.py --forzar-fuente
```

La partición reproducible usa `random_state=777` y `test_size=0.20`, **sin stratify**: se mantiene la convención del proyecto frente a 22 y 70/30 del [notebook oficial del docente](https://github.com/ealaurel/MINERIA_DATOS_2026_2/blob/main/h3_3_Arboles_de_decisi%C3%B3n_regresion.ipynb). Se guardan explícitamente los municipios train/test. Antes de ajustar se informan cantidad de municipios, partición, duplicados, NaN y estadísticos del target.

`GridSearchCV` explora el producto cartesiano completo: profundidades 1–19, `min_samples_split` 2–9 y `min_samples_leaf` 1–4: **608 configuraciones, 3.040 ajustes CV y un reajuste por variante** (9.120 ajustes CV y tres reajustes en total). Usa un mismo `KFold(n_splits=5, shuffle=True, random_state=777)` para A/B/C, `scoring="neg_mean_squared_error"`, `n_jobs=-1` y solo train. Shuffle evita que los folds dependan del orden municipal y conserva reproducibilidad; no resuelve dependencia espacial.

Se comparan A (promedio de habitaciones) y B (porcentaje con tres o más) sobre el mismo dataset, índices train/test y folds. Se selecciona el menor MSE medio CV; si `|MSE_A - MSE_B| <= 1e-8 + 1e-6 × min(MSE_A, MSE_B)` pp², se prefiere B por interpretar correctamente la categoría abierta 8. **La selección no recibe test**. Después se evalúa una vez el árbol elegido en los 18 municipios test. Las constantes `FEATURE_SET_PROMEDIO_HABITACIONES` y `FEATURE_SET_PCT_HABITACIONES` conservan las alternativas; `SELECTED_FEATURE_SET` declara la política dinámica. `MODEL_FEATURES` mantiene A para compatibilidad al preparar X, y las features finales se leen de `seleccion_features.variables` o `pipeline.feature_names_in_`.

Se conserva el `best_estimator_` elegido, los resultados completos de las tres búsquedas (columna `variante`), parámetros, MSE CV, desviación y MSE por fold. `comparacion_features_habitaciones.csv` documenta las tres variantes y la elección sin métricas test; `folds_cv_arbol_regresion.csv` corresponde al árbol elegido.

Antes de preparar H3_3 se recalculan los SHA-256 y tamaños de los dos originales con `src.pipeline.sha256`. Se contrastan con `results/resumen_eda.json` y con el manifiesto previo cuando exista; un cambio detiene el flujo sin sobrescribir la referencia. No se descargan archivos. El manifiesto conserva rutas relativas para permitir trasladar el repositorio. Puede ejecutarse por separado:

```bash
python scripts/verificar_fuentes_censo.py
```

`reglas_arbol_regresion.txt` se genera con `export_text` del mismo `best_estimator_`, usando los nombres seleccionados y el árbol completo. Los umbrales del texto se redondean a seis decimales; `explicar_prediccion(pipeline, municipio)` permite consultar la ruta real con nodo, feature, umbral, valor imputado, condición y predicción final, sin ajustar otro modelo.

Se calculan **MSE, RMSE, MAE y R²** en train/test. MAE y RMSE se interpretan en puntos porcentuales, MSE en pp²; R² puede ser negativo y se conserva. `DummyRegressor(strategy="mean")` aprende únicamente la media de train y se compara en el mismo test. Se extraen importancias reales sin interpretarlas como efectos causales, estructura del árbol, predicciones identificadas y residuos (`real − predicho`). El árbol base se evalúa solo en train para ilustrar el problema.

Artefactos agregados y modelo:

- `results/modelado/dataset_regresion_municipal.csv`;
- `results/modelado/metricas_arbol_regresion.json`;
- `results/modelado/predicciones_arbol_regresion_test.csv`;
- `results/modelado/importancia_variables_arbol_regresion.csv`;
- `results/modelado/gridsearch_arbol_regresion.csv`;
- `results/modelado/comparacion_baseline_arbol_regresion.csv`;
- `results/modelado/particion_arbol_regresion.csv`;
- `results/modelado/comparacion_features_habitaciones.csv`;
- `results/modelado/folds_cv_arbol_regresion.csv`;
- `results/modelado/fuentes_censo_sha256.json`;
- `results/modelado/reglas_arbol_regresion.txt`;
- `results/modelos/arbol_regresion.joblib`;
- `results/graficos/arbol_regresion_niveles_0_3.png`;
- `results/graficos/regresion_real_vs_predicho.png`;
- `results/graficos/residuos_arbol_regresion.png`.

El notebook `notebooks/H3_3_Arbol_Regresion_Internet_LaPaz.ipynb` reutiliza `src.decision_tree_regression`, ejecuta el flujo y narra resultados reales sin hardcodear cifras:

```bash
jupyter nbconvert --to notebook --execute --inplace --ExecutePreprocessor.timeout=900 notebooks/H3_3_Arbol_Regresion_Internet_LaPaz.ipynb
python -m pytest -q tests
```

`GET /api/mineria/arbol-regresion` lee exclusivamente el JSON previamente calculado; no carga microdatos ni entrena durante una request. Si falta, devuelve 503. El dashboard añade **Árbol de Decisión — Regresión** bajo **Predicción territorial**, con métricas, municipios, hiperparámetros, estructura, importancia, Real vs. Predicho, comparación con baseline y errores municipales. Su carga es independiente, de modo que un fallo de H3_3 no bloquea H3_1/H3_2.

**Limitaciones.** Cada municipio pesa una vez, sin ponderar viviendas, y la evaluación depende de una única partición pequeña. La desviación CV describe la dispersión entre folds. La selección A/B/C puede volver optimista el mejor MSE CV, por lo que se reserva la prueba para el modelo elegido. La dependencia espacial y los cambios territoriales requieren validación adicional. Los resultados describen asociaciones territoriales de acceso declarado en 2024 y no permiten inferencia causal ni individual.

## H4_1 · Segmentación municipal con K-Means

El notebook agrupa los municipios de La Paz según los porcentajes de viviendas con Internet fijo y móvil del Censo 2024. Lee la tabla del EDA incluida en el repositorio (`results/tablas/municipios.csv`), por lo que se puede ejecutar desde un clon nuevo con las dependencias de `requirements.txt`. [Abrir el notebook H4_1](notebooks/H4_1_KMeans_Internet_LaPaz.ipynb)

El análisis estandariza ambas variables, compara la inercia y la silueta para varios valores de *k* y selecciona el de mayor silueta media. También informa el codo geométrico por distancia máxima a la cuerda en ejes normalizados. Para cada perfil muestra su tamaño, las tasas medias y un municipio representativo. Cada municipio pesa una vez.

```bash
jupyter nbconvert --to notebook --execute --inplace notebooks/H4_1_KMeans_Internet_LaPaz.ipynb
```

En `results/modelado/`, `kmeans_municipios.csv` identifica el perfil de cada municipio, `kmeans_perfiles.csv` resume los grupos y `kmeans_evaluacion.csv` permite revisar la elección de *k*.

### Verificar los resultados municipales

Desde la raíz del proyecto, antes de reutilizar las tablas en otro notebook:

```bash
python scripts/verificar_tablas_municipales.py
```

La comprobación usa los CSV versionados y solo requiere Python. Comprueba los
conteos y porcentajes del EDA, reconcilia los totales por área y municipio, y
verifica que las asignaciones de K-Means correspondan a las tasas del EDA y a
los tamaños de perfil publicados.

## Backend

Iniciar la API:

```bash
cd backend
source ../.venv/bin/activate
uvicorn app.main:app --reload
```

Direcciones locales:

- API: `http://localhost:8000/api`
- Swagger/OpenAPI: `http://localhost:8000/docs`
- Esquema OpenAPI: `http://localhost:8000/openapi.json`

Configuración opcional:

- `CENSO_OUTPUTS_DIR`: ruta alternativa a `results/`.
- `CORS_ORIGINS`: orígenes locales separados por comas.

Por defecto CORS permite únicamente `http://localhost:5173` y `http://127.0.0.1:5173`.

## Endpoints

| Método | Ruta | Datos procesados utilizados |
|---|---|---|
| GET | `/api/health` | Estado del proceso |
| GET | `/api/resumen` | `results/resumen_eda.json` |
| GET | `/api/conectividad/area` | Resumen por área del JSON procesado |
| GET | `/api/conectividad/municipios` | `results/tablas/municipios.csv` o `municipios_area.csv` |
| GET | `/api/conectividad/provincias` | `results/tablas/provincias.csv` |
| GET | `/api/mineria/outliers` | Outliers y límites IQR del JSON procesado |
| GET | `/api/mineria/distribucion` | Tasas municipales procesadas |
| GET | `/api/mineria/regresion-logistica` | Resultados de la primera iteración guardados en `results/modelado/` |
| GET | `/api/mineria/arbol-clasificacion` | Resultados H3_2, GridSearchCV, umbral ROC, importancias y comparación guardados |
| GET | `/api/mineria/arbol-regresion` | Resultados H3_3 municipales: errores, CV, baseline, importancia y predicciones guardados |
| GET | `/api/calidad` | `faltantes.csv` y auditorías del JSON |
| GET | `/api/metadata` | Diccionario utilizado, fuente y proceso |
| GET | `/api/hallazgos` | Hallazgo, hipótesis y conclusiones generados por el pipeline |

Parámetros de municipios:

```text
?limit=10&orden=mayor&metrica=internet&area=todos
```

- `orden`: `mayor` o `menor`.
- `metrica`: `internet`, `fijo`, `movil` o `sin_internet`.
- `area`: `todos`, `urbana` o `rural`.

Provincias admite `limit`, `orden` y `metrica`.

## Frontend

Crear la configuración local y ejecutar Vite:

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

El valor predeterminado es:

```env
VITE_API_URL=http://localhost:8000
```

El dashboard queda disponible en `http://localhost:5173`.

La página incluye:

- cinco KPI derivados de `/api/resumen`;
- barras de Internet fijo, móvil, combinado y sin Internet;
- comparación urbano/rural;
- top 10 y bottom 10 municipales;
- distribución municipal por intervalos;
- territorios atípicos según la regla de Tukey;
- hallazgo, hipótesis y conclusiones del análisis;
- filtros por área y métrica;
- sección de Regresión Logística con métricas, matriz de confusión, curva ROC, Odds Ratios y comparación train/test;
- sección **Árbol de Decisión — Clasificación** con métricas, hiperparámetros, estructura, matriz, ROC e importancias agregadas;
- comparación visual de Regresión Logística y Árbol de Decisión con los mismos casos de test;
- sección **Predicción territorial — H3_3** con MAE/RMSE/MSE/R², Real vs. Predicho, baseline, importancia y tabla municipal;
- separación entre clasificación individual (H3_1/H3_2) y regresión territorial (H3_3);
- estados de carga, error y ausencia de datos;
- diseño adaptable a escritorio, tableta y móvil.

## Tests y compilación

Backend:

```bash
cd backend
source ../.venv/bin/activate
pytest -q
```

Frontend:

```bash
cd frontend
npm run build
```

## Estructura del proyecto

```text
Mineria-de-Datos-Internet/
├── backend/
│   ├── app/
│   │   ├── api/routes/
│   │   ├── core/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   └── utils/
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── src/
│   ├── mining.py
│   ├── logistic_regression.py
│   ├── decision_tree_classification.py
│   ├── decision_tree_regression.py
│   ├── census_sources.py
│   └── pipeline.py
├── scripts/
│   ├── entrenar_regresion_logistica.py
│   ├── entrenar_arbol_clasificacion.py
│   ├── entrenar_arbol_regresion.py
│   └── verificar_fuentes_censo.py
├── notebooks/
│   ├── EDA_Internet_LaPaz.ipynb
│   ├── Regresion_Logistica_Internet_LaPaz.ipynb
│   ├── H3_2_Arbol_Clasificacion_Internet_LaPaz.ipynb
│   ├── H3_3_Arbol_Regresion_Internet_LaPaz.ipynb
│   └── H4_1_KMeans_Internet_LaPaz.ipynb
├── results/
│   ├── datos/
│   ├── graficos/
│   ├── modelado/
│   ├── modelos/
│   ├── tablas/
│   └── resumen_eda.json
├── data/
│   ├── manifiestos/
│   └── originales/          # ZIP y microdatos locales, ignorados
├── docs/                    # metodología, auditoría y evidencias
├── tests/
├── README.md
└── requirements.txt
```

El [índice de documentación](docs/README.md) reúne las decisiones, las fuentes, los informes de integración y la matriz de resultados. Para contribuir, aplica el [flujo de ramas del equipo](CONTRIBUTING.md).

## Análisis complementarios

- **Validación provincial.** Reserva una provincia completa por iteración. Compara las variantes A/B mediante validación agrupada dentro de las provincias de entrenamiento y las contrasta con la media del entrenamiento. Abarca 87 municipios de 20 provincias. El árbol obtiene un MAE de 5,06 pp frente a 9,51 pp de la referencia y un error menor en 17 provincias. Este protocolo complementa la prueba oficial H3.3 de 18 municipios. Consulta el módulo [Validación por provincias](http://127.0.0.1:5173/#validacion-provincial) y los [artefactos](results/validacion_provincial/).
- **Priorización territorial.** Compara el orden por tasa y número de viviendas sin acceso, además de la sensibilidad al denominador. [Artefactos](results/priorizacion/)
- **Estabilidad de K-Means.** Contrasta semillas, escaladores y el subconjunto de 85 municipios que resulta al separar La Paz y El Alto. La segmentación de referencia conserva los 87 municipios. [Artefactos](results/estabilidad_kmeans/)

Los análisis pueden regenerarse con los agregados versionados y las dependencias de Python.

```bash
python -m src.validacion_provincial
python -m src.priorizacion_municipal
python -m src.estabilidad_kmeans
python scripts/graficos_defensa.py
```

La [documentación de entrega](docs/README.md#informe-y-presentación-finales) enlaza el informe, la presentación PDF y su versión editable.

## Criterios estadísticos y limitaciones

- `1 = Sí`, `2 = No` y `9 = Sin especificar` para los indicadores TIC.
- La tasa principal usa `Sí / universo aplicable`; conserva “Sin especificar” en el denominador.
- Los nombres de municipio y provincia se asignan únicamente cuando el código coincide con el catálogo oficial incluido.
- Los outliers se calculan sobre el porcentaje municipal de algún Internet con la regla de Tukey, `1,5 × IQR`, igual que en el EDA.
- Un outlier es un territorio inusual frente a la distribución; no implica un error.
- La relación urbano/rural es descriptiva y no demuestra causalidad.
- Los modelos identifican asociaciones predictivas; las importancias y coeficientes no representan efectos causales.
- El test se reserva para evaluación final. La optimización y la selección de umbral del árbol usan únicamente train.
- No se mide velocidad, calidad o precio del servicio ni cambios temporales.
