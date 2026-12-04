# Fuentes de datos

La fuente del proyecto es el [Censo de Población y Vivienda 2024 del INE](https://anda.ine.gob.bo/index.php/catalog/132/related-materials).
Desde la raíz, `python scripts/descargar_datos_censo.py` prepara el CSV de
viviendas, el diccionario y el cuestionario en `Base de datos CSV/`, la ruta
que usa el pipeline. El ZIP y los originales permanecen fuera del repositorio.

Los análisis que parten de [tablas agregadas](../outputs/tablas/) pueden
ejecutarse desde un clon con las dependencias instaladas y sin esa descarga.
