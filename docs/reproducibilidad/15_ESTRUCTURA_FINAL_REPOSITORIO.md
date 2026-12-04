# Estructura final del repositorio

```text
data/
  README.md
  manifiestos/integridad_originales.json
  originales/                    # local, excluida de Git
notebooks/                       # prácticas, modelos y evaluación grupal
src/                             # preparación, EDA, entrenamiento y trazabilidad
results/
  resumen_eda.json
  validacion_ejecucion.json
  tablas/ · graficos/ · modelado/ · modelos/
  datos/                         # subconjunto censal derivado, local e ignorado
docs/
  metodologia/ · modelos/ · reproducibilidad/
  auditoria/ · evidencias/ · entrega_final/
scripts/                         # descarga, verificación y ejecución reproducible
tests/                           # pruebas de minería y de artefactos publicados
backend/ · frontend/            # API y dashboard con rutas HTTP existentes
.github/                        # integración continua y plantilla de PR
README.md · CONTRIBUTING.md · requirements.txt
```

## Inventario de dependencias y migración

| Dependencia | Ajuste |
| --- | --- |
| Lectura y descarga del censo | `src/pipeline.py`, los entrenadores y los scripts leen `data/originales/`. El descargador usa `data/manifiestos/integridad_originales.json`. Se trasladó la carpeta local una vez y se verificaron los seis SHA-256. |
| `outputs/` como dependencia compartida | `git mv` trasladó las salidas publicadas a `results/`. Se actualizaron los módulos, scripts, rutas de metadatos JSON, tests y el CSV de trazabilidad. El directorio del runner pasó a `ejecuciones/<id>/results/`. |
| API y frontend | La ruta predeterminada de FastAPI y `.env.example` señalan `results/`. Se conservan la clave `CENSO_OUTPUTS_DIR` y las rutas `/api/*`. El frontend consume HTTP y no depende de la ruta en disco. |
| Notebooks, documentos y archivos de apoyo | Se actualizaron las celdas fuente, se movió el notebook grupal a `notebooks/` y se clasificaron los informes con `git mv`. Los Excel agregados, la presentación previa y el informe anterior de H3.3 están en `docs/evidencias/proyecto/`. El inventario publicado conserva sus observaciones históricas de Windows, con la ruta de archivos trasladada. |
| Metadatos de fuentes de H3.3 | El manifiesto completo de los seis archivos está en `data/manifiestos/`. La verificación de los dos insumos del modelo sigue siendo una salida regenerada en `results/modelado/fuentes_censo_sha256.json`. |
| Verificación municipal incorporada al cierre | `scripts/verificar_tablas_municipales.py` concilia los agregados versionados bajo `results/`, que usa también el paso de CI. |

La migración mantiene las rutas relativas y las maneja con `Path`. Los originales se excluyen junto con el caché, los entornos y las ejecuciones. Las entradas antiguas de `.gitignore` siguen impidiendo que se incorporen carpetas de datos residuales al actualizar otro clon. El argumento `--datos` admite carpetas alternativas en el descargador y el runner. Las ejecuciones preexistentes conservan sus rutas y metadatos, mientras que los identificadores nuevos usan la estructura actual. [Guía de recuperación](FUENTES_CENSALES.md)

Para volver a ejecutar una rama histórica que usa `Base de datos CSV/`, prepara una copia aislada con la ruta que esa revisión requiere. Mantén una única copia operativa en la rama de integración. Las comparaciones se hacen por predicciones y valores, con huellas de archivos para las entradas. Las huellas de los modelos publicados y los CSV de predicciones se conservan cuando solo cambia su ubicación.
