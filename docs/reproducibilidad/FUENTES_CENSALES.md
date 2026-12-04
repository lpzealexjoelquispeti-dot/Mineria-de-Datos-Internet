# Fuentes, manifiestos y reproducción

El Censo de Población y Vivienda 2024 del INE aporta Vivienda, Persona, Emigración, Mortalidad, el diccionario y el cuestionario. El archivo nacional de Vivienda es el insumo estadístico central. Los otros tres CSV se conservan como originales para inventario. [Portal oficial de descargas](https://cpv2024.ine.gob.bo/index.php/principal/descargas/) · [Catálogo ANDA y cuestionario](https://anda.ine.gob.bo/index.php/catalog/132/related-materials)

El código lee [el manifiesto de los seis originales](../../data/manifiestos/integridad_originales.json), cuyos tamaños y hashes están explicados en la [auditoría de fuentes](05_REPRODUCIBILIDAD.md). `results/modelado/fuentes_censo_sha256.json` registra los dos insumos verificados de H3.3 como un resultado del entrenamiento. Los microdatos y el ZIP se guardan en `data/originales/`, excluidos de Git.

```text
python scripts/descargar_datos_censo.py --solo-verificar
python scripts/descargar_datos_censo.py --zip "ruta al ZIP/Base de datos CSV.zip"
python -m scripts.reproducir_proyecto --id entrega
```

Al usar un archivo local, el descargador exige el SHA-256 del ZIP oficial y comprueba cada miembro antes de colocarlo. Si falla la conexión a Nimbus, descarga desde el portal en un entorno con acceso al INE y vuelve a usar `--zip`. Si tienes una carpeta previa con los seis originales, puedes usar `--datos` en ambos scripts sin duplicar los archivos. Las instrucciones completas para [Windows y Linux](../../README.md#instalación-y-reproducción-desde-un-clon) incluyen la API, el frontend y las pruebas.
