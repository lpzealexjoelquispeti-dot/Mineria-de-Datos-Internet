# Insumos censales

`manifiestos/integridad_originales.json` versiona los tamaños y huellas SHA-256 de los seis archivos oficiales. El descargador usa ese manifiesto y deposita los datos en `originales/`, una carpeta local ignorada. Ejecuta `python scripts/descargar_datos_censo.py` desde la raíz del proyecto, o añade `--solo-verificar` si los datos ya están presentes.

Si migras un clon que todavía tiene la carpeta `Base de datos CSV/`, muévela una sola vez a `data/originales/` cuando ese destino esté libre, o señala la carpeta existente con `--datos` en el descargador y en el flujo integral. La huella de contenido permite comprobar que el traslado conserva los originales. [Fuentes y procedimiento](../docs/reproducibilidad/FUENTES_CENSALES.md)

El [catálogo del Censo de Población y Vivienda 2024 del INE](https://anda.ine.gob.bo/index.php/catalog/132/related-materials) contiene la documentación oficial. Los análisis complementarios parten de [tablas agregadas](../results/tablas/) y pueden reproducirse sin descargar los microdatos.
