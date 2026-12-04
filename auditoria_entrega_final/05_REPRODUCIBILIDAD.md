# Reproducibilidad en Windows

## Runtime y dependencias verificadas

| Componente | Resultado |
| --- | --- |
| Python | `python.exe` en PATH es un alias de WindowsApps inaccesible desde la sesión. `py` no estaba disponible. Se creó `.venv` con Python 3.12.16 del runtime local de Codex. |
| Node.js, npm y Git | Node `26.5.0`, npm `11.17.0` y Git `2.52.0.windows.1`. |
| Datos y Jupyter | Pandas 3.0.5, NumPy 2.5.2, scikit-learn 1.9.1, statsmodels 0.15.0, joblib 1.6.0, ipykernel 7.3.0 y JupyterLab 4.6.7. Imports y notebook ejecutado. |
| Backend | FastAPI 0.165.1, pytest 8.4.2 y OpenTelemetry API 1.45.0 en la instalación que funciona. `pip check` correcto. |
| Frontend | `npm ci` instaló 109 paquetes desde el lockfile existente. Vite 6.4.3 compiló React y TypeScript, conservando `package-lock.json`. |

La resolución automática de los rangos eligió inicialmente OpenTelemetry API 1.46.0. FastAPI 0.165.1 llamó a `get_logger` con una firma incompatible. Se verificó el ajuste mínimo `opentelemetry-api==1.45.0` dentro de `.venv`. Las dos pruebas de H3.3 que leen UTF-8 implícitamente necesitan `PYTHONUTF8=1` en esta instalación de Windows. Los archivos de dependencias del repositorio conservan lo publicado.

## Recuperación e integridad de los originales

El portal oficial publica el ZIP CSV con SHA-256 `9c41c13e655b99bbe4944801953b70678317e3ae9599f35d791e1262ab372160`. El descargador de `rama-cris` usa un enlace público de Nimbus bajo `ine.gob.bo` y compara el ZIP y los hashes de Vivienda, Diccionario y Cuestionario. Las conexiones a Nimbus agotaron el tiempo (`curl` 28, HTTP `000`, cero bytes), también al forzar IPv4. El catálogo ANDA sí respondió y de allí se descargó el cuestionario directamente. [Portal oficial](https://cpv2024.ine.gob.bo/index.php/principal/descargas/) · [Catálogo ANDA](https://anda.ine.gob.bo/index.php/catalog/132/related-materials) · [Cuestionario original](https://anda.ine.gob.bo/index.php/catalog/132/download/1404)

Se localizó `C:\Users\Usuario\Downloads\Base de datos CSV.zip`, de 430.272.612 bytes. Coincidió byte por byte con la huella oficial. Se copió a `Base de datos CSV/`. Se revisaron los miembros del ZIP para comprobar nombres, tamaños y ausencia de nombres base duplicados. Después se ejecutó el script versionado de `rama-cris` con ese ZIP y se extrajeron Persona, Emigración y Mortalidad por sus nombres exactos. El PDF descargado de ANDA coincide con el PDF del manifiesto. El mecanismo del script de rama, por sí solo, prepara tres archivos y no recupera todos los originales requeridos por el EDA.

| Archivo en `Base de datos CSV/` | Bytes | SHA-256 coincidente con el manifiesto | Estructura comprobada |
| --- | ---: | --- | --- |
| `Vivienda_CPV-2024.csv` | 490.862.565 | `f3cef44bcf103978734e86adf2c8c147a89adcb7146c78f78df7c409107a7aee` | CSV `;`, 48 columnas. Los campos de geografía, universo y objetivo están presentes. |
| `Diccionario de variables CPV 2024.xlsx` | 204.479 | `20e1f074145b8277ad18a71bc180a3e2f89f0b38fc9760bf88be0bc766e2db0e` | Contenedor XLSX de 27 partes válido. `openpyxl` lo leyó durante la regeneración. |
| `Cuestionario censal 2024.pdf` | 21.074.992 | `e304a6d02a0a7c1d63b73f3fab4159e6526e77e545d8545932c5f2002f117059` | Cabecera y marcador de cierre PDF válidos. |
| `Persona_CPV-2024.csv` | 3.087.564.948 | `e2c5428b69a69b71be1384199d50f8de512178295e236c5d4a55439862c1e009` | CSV `;`, 118 columnas. |
| `Emigracion_CPV-2024.csv` | 23.806.805 | `853ce7d4c614740708c1e8a20acf944610ff0bc9788ea98d083145d2daf00a8f` | CSV `;`, 8 columnas. |
| `Mortalidad_CPV-2024.csv` | 19.297.562 | `745af80872fb2a6556630b76820a3b5faf0484354d37f3ea7be1ac4cadf2ed86` | CSV `;`, 10 columnas. |

La referencia para los seis es `outputs/integridad_originales.json`. `outputs/resumen_eda.json` confirma Vivienda, Diccionario y Cuestionario. `outputs/modelado/fuentes_censo_sha256.json` confirma las dos entradas principales del modelado. El catálogo público también ofrece REDATAM. La ruta documentada para reproducir exactamente el trabajo es descargar el ZIP CSV del portal, comprobar la huella publicada por el INE y validar los seis miembros con el manifiesto. [Acceso oficial a microdatos](https://anda.ine.gob.bo/index.php/catalog/132/get-microdata)

## Comandos y resultados

Se usó Windows PowerShell. Las líneas con `python` representan el ejecutable `.venv\Scripts\python.exe`. Las pruebas y los entrenamientos escribieron en copias de `main` y `rama-cris` creadas con `git archive` y extraídas en `.venv/auditoria-entorno/`. La copia original de `outputs/` se usó como referencia de solo lectura.

| Comando o comprobación | Resultado |
| --- | --- |
| `git branch -avv`, `git ls-remote --symref origin`, `git log --all` | Ocho ramas sincronizadas y 21 commits inspeccionados. |
| `curl.exe --head --location` al portal y a Nimbus, `curl.exe --fail --location` al ZIP | Error 28. Se recuperó el paquete idéntico al oficial desde la copia local. |
| `Get-FileHash -Algorithm SHA256` al PDF y lectura por bloques mediante `hashlib.file_digest` | PDF, ZIP y seis fuentes verificados. |
| `python -m venv .venv`, `python -m pip install -r requirements.txt -r backend/requirements.txt`, `python -m pip check` | Instalación completada. Con OpenTelemetry 1.45.0, `pip check` mantuvo el entorno consistente. |
| `npm ci --ignore-scripts --no-audit --no-fund`, `npm run build` | Compilación completada. Advertencias de Recharts 2.15.4 y tamaño del paquete JS. |
| `python -m src.pipeline` | Original oficial leído. 1.069.838 viviendas TIC, 87 municipios y 20 provincias. Resumen y cinco tablas coinciden con lo versionado. |
| `python scripts/entrenar_regresion_logistica.py` | Entrenamiento desde el caché derivado del original. Métricas de prueba coincidentes. |
| `python scripts/entrenar_arbol_clasificacion.py` | Reentrenamiento completo desde el caché derivado del original. Hiperparámetros, umbral ROC, matrices y métricas de train/test coincidentes. |
| `python scripts/entrenar_arbol_regresion.py` y el mismo script con `--forzar-fuente` en `rama-cris` | Ambas variantes regeneradas, con sus respectivas métricas coincidentes. |
| `python -m nbconvert --to notebook --execute --output H4_1_KMeans_auditado --ExecutePreprocessor.timeout=90 notebooks/H4_1_KMeans_Internet_LaPaz.ipynb` | Notebook ejecutado y 3 CSV coincidentes. Se necesitaron sockets locales para el kernel. |
| `python -m nbconvert --to notebook --execute` para EDA y los dos notebooks de evaluación, con nombres de salida distintos | 24/24, 12/12 y 9/9 celdas respectivamente, sin errores. |
| `python -m pytest -q -p no:cacheprovider --tb=short tests` en la copia de `main` | 31 aprobadas en 32,81 s. |
| `python -m pytest -q -p no:cacheprovider --tb=short` desde `backend/` | 10 fallos con OpenTelemetry 1.46.0. Con 1.45.0: 8 aprobadas y 2 fallos de cp1252. Con 1.45.0 y `PYTHONUTF8=1`: 10 aprobadas en 0,51 s. |
| Las mismas suites en `rama-cris`, desde la raíz exportada y desde `backend/` | 7 pruebas de minería y 6 de backend aprobadas en 2,55 s y 0,36 s. |
| `python -m uvicorn app.main:app --host 127.0.0.1 --port 8000` y `npm run preview -- --host 127.0.0.1 --port 5173 --strictPort` | API y web verificadas con HTTP y Playwright. El primer reinicio encontró `WinError 10048` porque la instancia original seguía ocupando el puerto. El reinicio del proceso identificado lo resolvió. |

## Condiciones para repetir la auditoría

Configurar `PYTHONUTF8=1` para la suite y conservar la restricción local de OpenTelemetry durante la corrección formal. Usar una copia de los artefactos y regenerar primero el caché con el EDA. Los indicadores se verifican por valores, particiones y predicciones. Timestamps, binarios .joblib, serialización de imágenes y orden de archivos pueden variar con el runtime. Los rangos de dependencias Python y la falta de un lock reproducible dejan pendiente la portabilidad exacta del entorno publicado.
