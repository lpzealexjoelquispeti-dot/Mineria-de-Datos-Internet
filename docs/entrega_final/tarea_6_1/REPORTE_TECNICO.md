# Tarea 6.1 · Inteligencia territorial y planificación de conectividad

**Proyecto** Conectividad Digital en La Paz · Team Rocky · UNIFRANZ

**Rama de publicación** `defensa-final`. La implementación comenzó en `feat/inteligencia-territorial-simulacion`, desde `5708251`.

**Demostración local** [Inteligencia territorial](http://127.0.0.1:5173/#inteligencia-territorial) · [Simulador de vivienda](http://127.0.0.1:5173/#simulador-conectividad) · [Comparar estrategias](http://127.0.0.1:5173/#simulacion-impacto)

## Resultados censales

La unidad de conteo es la vivienda particular ocupada con personas presentes, según el universo TIC histórico. El cruce usa los campos de cada vivienda antes de agrupar. Se conciliaron el universo y los nueve conteos de acceso por tipo de respuesta en las 126 combinaciones de municipio y área. `i00` se comprobó como identificador único de vivienda en la selección para descartar dobles conteos.

| Indicador | La Paz | Cómo se obtuvo |
| --- | ---: | --- |
| Viviendas del universo TIC | 1.069.838 | Viviendas particulares de tipos 1–6, condición de ocupación 0 o 1 |
| Viviendas con algún Internet | 748.401 | `v19e_f=1` |
| Viviendas sin Internet confirmado | 290.940 | `v19e_f=2` |
| Viviendas con respuesta sin especificar | 30.497 | `v19e_f=9` |
| Residentes en viviendas con Internet | 2.214.579 | Suma de `tot_pers` válido para Sí |
| Residentes en viviendas sin Internet | 680.504 | Suma para No. 201.290 en área urbana y 479.214 en rural |
| Residentes en viviendas con respuesta sin especificar | 76.161 | Suma para Sin especificar |
| Residentes por vivienda desconectada | 2,34 | Residentes divididos entre viviendas sin Internet con `tot_pers` válido |
| Viviendas con celular y sin Internet | 203.527 | Celular Sí y acceso No |
| Viviendas con computadora y sin Internet | 13.593 | Computadora Sí y acceso No |
| Viviendas con celular y computadora, sin Internet | 10.683 | Ambos Sí y acceso No |
| Viviendas con algún dispositivo y sin Internet | 206.437 | Al menos un Sí, con acceso No. Son el 70,96 % de las desconectadas |
| Residentes en viviendas equipadas sin Internet | 495.499 | 153.783 en área urbana y 341.716 en rural |
| Viviendas con energía eléctrica y dispositivos, sin Internet | 164.844 | Equipadas con acceso No y fuente eléctrica declarada `v09_energia` 1–4 |
| Viviendas sin dispositivos y sin Internet | 84.391 | Ambos dispositivos No e Internet No |
| Viviendas con móvil y sin fijo | 385.543 | Móvil Sí y fijo No en el mismo registro |

La barra apilada distingue ambos equipos (10.683), solo celular (192.844), solo computadora (2.910), ningún equipo confirmado (84.391), un Sí y otro indeterminado (0) y ningún Sí con al menos un indeterminado (112). Los seis segmentos suman 290.940 viviendas. Celular y computadora en la tabla se pueden superponer. Los conteos de personas miden dónde residían en el momento del censo. Entre las viviendas del universo, `tot_pers` tuvo 1.069.838 enteros válidos y ningún vacío, cero o valor fuera del rango de validación 1–9.999.

Las tasas de acceso, desconexión, fijo y móvil usan el universo TIC de la selección. El ranking alternativo entre respuestas determinadas divide No entre Sí + No. La tasa de equipadas desconectadas usa como base las viviendas con No confirmado. La brecha fijo-móvil es móvil menos fijo y la territorial es acceso urbano menos rural, en puntos porcentuales. La dispersión muestra equipamiento y acceso como proporciones TIC. Las referencias de los cuadrantes son las medianas de los territorios que se ven en pantalla.

## Geografía y privacidad

El archivo público de Vivienda identifica departamento (`idep`), provincia (`iprov`), municipio (`imun`) y área (`urbrur`). El catálogo ANDA define `i00` como número de vivienda. Los 48 campos del CSV público carecen de un identificador que permita vincular cada vivienda con una localidad o comunidad. El máximo análisis verificable en el sistema es municipio por área, con 87 municipios y 20 provincias. [Diccionario oficial de Vivienda, INE](https://anda.ine.gob.bo/index.php/catalog/132/data-dictionary/F10)

La capa poligonal del Atlas SDSN Bolivia y GeoBolivia armonizada por Lab TecnoSocial se unió con el catálogo censal mediante código, nombre de municipio y nombre de provincia. Los 87 códigos coincidieron. Se publica una proyección simplificada como referencia geográfica. La forma de los límites tiene alcance cartográfico, y el color representa el indicador elegido, sea observado o hipotético. [Capa y documentación](https://github.com/lab-tecnosocial/municipios-bolivia-2024) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

Los nuevos archivos publican solo agregados. La menor celda tiene 183 viviendas TIC. El generador detiene la publicación si una celda tiene menos de cinco viviendas TIC o una de las sumas sensibles de residentes depende de una a cuatro viviendas válidas. La API también controla la exposición de las sumas y los promedios. [Agregado](../../../results/inteligencia/municipio_area.csv) · [Metadatos](../../../results/inteligencia/metadatos.json)

## Recorrido para la defensa

1. **Inteligencia territorial.** El Alto encabeza el volumen con 41.606 viviendas desconectadas, 91.721 residentes en esas viviendas y 32.013 viviendas equipadas sin Internet. Ayata encabeza la proporción sin Internet con el 68,72 % de su universo TIC. El selector permite ordenar por estas métricas y por respuestas faltantes, modalidades y brechas. Ranking, mapa y ficha comparten la selección.
2. **Potencial de inclusión digital.** Desaguadero encabeza la proporción equipada entre sus viviendas desconectadas (79,25 %). Contrasta esa posición con el volumen de El Alto. La dispersión usa tamaño por viviendas desconectadas y color por perfil municipal. Las barras agrupadas muestran acceso por área y las apiladas descomponen el equipamiento. La ficha incluye energía, residentes y denominadores.
3. **Planificación.** Se puede priorizar por volumen, tasa, residentes, equipamiento, desconexión rural, predominio móvil o explorar perfiles similares. La ficha propone acciones con un hallazgo verificable, la fuente, información que falta, una acción y un indicador de seguimiento. Por ejemplo, una concentración de viviendas equipadas sin Internet justifica contrastar disponibilidad y condiciones de contratación. Antes de elegir una inversión se requieren datos de campo de hogares, municipios y operadores.
4. **Simulador de vivienda.** Tres pasos, siete respuestas, casos precargados y referencia para comparar. Con el ejemplo «Rural · con celular», el árbol estima 63,63 % de acceso. Su corte oficial es 74 %, así que clasifica sin acceso. Con el corte común de 50 %, clasifica con acceso y coincide con la logística. Las probabilidades permanecen iguales al cambiar el corte. La vista muestra cómo el pipeline forma el logit y permite abrir los nodos visitados.
5. **Simulación de impacto.** La ficha transfiere territorio, área, población elegible y estrategia cuando corresponden. Se puede ajustar cantidad, porcentaje y meta en pp, comparar antes y después por ámbito y abrir la distribución y cartografía del cambio por municipio. La asignación manual conserva el cálculo anterior de nuevas conexiones urbanas y rurales.

## Modelos y trazabilidad

Cada módulo incluye «¿En qué se basa este resultado?». El detalle identifica datos, unidad, variables, técnica, notebook, script, resultado, interpretación y límites aplicables. El trabajo partió de los notebooks de EDA, priorización, logística, clasificación, regresión municipal, K-Means, estabilidad, validación provincial y las evaluaciones grupales. La matriz de 48 hallazgos conserva las referencias y aportes ya registrados.

| Evidencia | Uso en el sistema | Lectura |
| --- | --- | --- |
| EDA y cruces censales | Ranking, mapa, ficha y recomendación | Describe el acceso y los dispositivos declarados en 2024. No mide cobertura, antenas, ancho de banda, precio ni consumo individual. |
| Regresión logística H3.1 | Probabilidad de la vivienda, intercepto, logit, contribuciones locales, categorías de referencia, coeficientes y OR | La suma se calcula después de las transformaciones del pipeline. Para una variable numérica, el OR corresponde a una unidad. Las asociaciones globales y la contribución del caso tienen lecturas distintas. ROC-AUC de prueba 0,8625. |
| Árbol de clasificación H3.2 | Ruta, condición, valor procesado, rama, siguiente nodo y hoja. Importancias oficiales y calibración descriptiva | Las tres variables con mayor reducción de impureza son celular, computadora y área. La importancia da motivos para investigar esos factores y carece de dirección causal. ROC-AUC de prueba 0,8652. |
| Árbol de regresión municipal H3.3, variante B | Estimación, predictores, ruta y residuo (observado menos estimado). Se distinguen 18 municipios de prueba y 69 de entrenamiento | MAE de prueba 5,05 pp para el conjunto. El residuo negativo permite elegir dónde revisar el diagnóstico. El MAE carece de interpretación como intervalo municipal. |
| K-Means H4.1 y estabilidad | Perfiles, centroides de fijo y móvil, representantes, distancia estandarizada, silueta, filtro y cruce con demanda y residentes | El perfil 1 contiene 85 municipios, con Colquencha como representante. El perfil 2 contiene La Paz y El Alto y su representante publicado es Nuestra Señora de La Paz. Silueta 0,790. ARI mínimo entre semillas 0,640. Al retirar La Paz y El Alto cambia la partición, con ARI 0 para la comparación al mismo k. El análisis del interior se identifica como exploratorio. Los grupos describen similitud. La decisión de inversión requiere objetivos y evidencia complementaria. |
| Escenarios aritméticos | Asignación hipotética con presupuesto común, tasas, brecha y residentes potenciales | Los escenarios suman conexiones a los conteos de acceso. Las métricas futuras de una intervención real requieren observación posterior. |

[Matriz histórica](../../metodologia/10_MATRIZ_TRAZABILIDAD.csv) · [Notebooks](../../../notebooks) · [Modelado publicado](../../../results/modelado) · [Estabilidad](../../../results/estabilidad_kmeans/resumen.json)

## Asignación y comparación

Cada estrategia ordena los municipios por cantidad de elegibles, elegibles por universo TIC, cantidad equipada, volumen elegible rural, residentes en viviendas elegibles o diferencia de tasa móvil menos fija. La variante rural toma solo el área rural. El objetivo de equipamiento toma viviendas con un Sí en celular o computadora. Si se elige esa población para toda la comparación, la tasa ordena por equipadas sin Internet sobre el universo TIC y los demás escenarios asignan únicamente allí. Los perfiles de K-Means se consultan como caracterización de territorio y carecen de puntuación de inversión.

La asignación recorre cada ranking hasta usar el presupuesto. Los empates municipales se resuelven por código censal ascendente. Dentro del municipio se empieza por el área con más elegibles, con prioridad urbana si hay empate. Las celdas municipio-área son disjuntas y el límite común es la menor capacidad entre estrategias. Cobertura elegible es `nuevas / elegibles`. El estimador de residentes suma, para cada celda con conteos completos y divulgables, `nuevas × residentes de las viviendas elegibles / viviendas elegibles`. Representa el valor esperado bajo selección uniforme dentro de cada celda. Los residentes del universo elegible se muestran por separado.

Acceso propuesto (%) = `100 × (viviendas con Internet observado + nuevas conexiones) / universo TIC fijo`. Se actualiza cada ámbito con las conexiones que le corresponden. El objetivo en pp se convierte a viviendas con `ceil(universo × meta_pp / 100)` y se compara con la capacidad elegible del ámbito. Las respuestas sin especificar siguen en el universo y fuera de la asignación.

| Estrategia con 10.000 conexiones | Urbanas | Rurales | Residentes estimados | Brecha final |
| --- | ---: | ---: | ---: | ---: |
| Mayor cantidad | 10.000 | 0 | 22.030,6 | 38,76 pp |
| Mayor tasa | 0 | 10.000 | 23.371,5 | 34,79 pp |
| Equipamiento | 10.000 | 0 | 22.466,1 | 38,76 pp |
| Rural | 0 | 10.000 | 23.610,5 | 34,79 pp |

Las cuatro estrategias llevan el acceso departamental observado de 69,95 % a 70,89 %. La diferencia está en qué viviendas se atienden, en la brecha resultante y en la estimación de residentes. Estos ejemplos salen de una solicitud `POST /api/inteligencia/estrategias` con `{"conexiones":10000}`.

## Implementación y reproducción

- `python -m src.inteligencia_territorial` comprueba las huellas de las fuentes locales, procesa el CSV original por bloques, concilia resultados y publica los archivos pequeños que consume FastAPI.
- `python scripts/preparar_mapa_inteligencia.py <ruta-al-geojson>` reproduce la capa de polígonos proyectados y guarda la huella del archivo original. La URL de origen y la licencia están en el JSON servido por el frontend.
- FastAPI expone `/api/inteligencia/panorama`, `/api/inteligencia/municipio/{codigo}/modelo`, `/api/inteligencia/residuos` y `/api/inteligencia/estrategias`. Las predicciones de vivienda amplían las respuestas existentes con el logit local y la ruta del árbol.
- Para demostrar, arranca `python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000`. En otro proceso usa `npm --prefix frontend run build` y `npm --prefix frontend run preview -- --host 127.0.0.1 --port 5173`.
- La interfaz conserva React, Recharts y Lucide. Las transiciones y los gráficos propios usan CSS y SVG, con reducción de movimiento. Los controles nativos cubren formularios, selección por teclado y desplegables. Motion, ECharts, Radix y shadcn no fueron necesarios para ampliar estas vistas.
- Se sirven Manrope y Plus Jakarta Sans en WOFF2 con licencia OFL. Las cuatro fotos documentales se sirven en WebP, con crédito y licencia CC BY-SA 4.0. Muestran La Paz desde El Alto, Yumani en la Isla del Sol, la planta transmisora de Ciudad Satélite y equipos de One Laptop per Child. Sirven como referencias visuales. [Créditos](../../../frontend/public/fotos/creditos.txt) · [Licencia de Manrope](../../../frontend/public/fonts/OFL-manrope.txt) · [Licencia de Plus Jakarta Sans](../../../frontend/public/fonts/OFL-plus-jakarta-sans.txt)

## Pruebas y auditoría visual

- `python -m pytest -q tests` ejecutó 43 pruebas de datos, modelos y reproducibilidad. `$env:PYTHONPATH='backend'; python -m pytest -q backend/tests` ejecutó 52 pruebas de FastAPI. Se ejecutan por separado porque dos módulos de prueba existentes comparten nombre. FastAPI emitió un aviso de deprecación de Starlette sobre el cliente de pruebas.
- `npm --prefix frontend run build` compiló TypeScript y el frontend. Los módulos de análisis cargan por ruta. El agregado territorial pesa 22.391 bytes y la cartografía local 90.851 bytes. En esta ejecución, la primera fila del ranking se mostró entre 88 y 379 ms después de abrir el módulo, con la API activa y solicitudes externas bloqueadas. Son tiempos de la máquina de prueba.
- Chrome con Playwright recorrió ranking, filtros persistentes, selección del mapa por teclado, ficha municipal, transferencia de parámetros, estrategias y meta, mapa de impacto, comparación de casos y umbrales. También verificó persistencia del tema, carga local de fuentes y fotos, modo presentación, reducción de movimiento y ausencia de desborde horizontal en los cinco tamaños. El script usa un Chrome instalable de distribución oficial y el módulo Playwright disponible en `NODE_PATH`. [Prueba en navegador](../../../scripts/verificar_dashboard_tarea61.cjs)
- Impeccable ayudó a localizar texto secundario pequeño y una línea mal distribuida en la ficha. La revisión de capturas llevó a adelantar el ranking y la acción territorial y a compactar los indicadores en móvil. El escaneo final de escritorio y móvil señaló únicamente que Plus Jakarta Sans es de uso frecuente. Se conservó por la pauta tipográfica solicitada. La legibilidad se verificó en navegador con dimensiones de proyección y queda pendiente una prueba en el proyector físico de la defensa.

| Ventana | Panorama anterior | Panorama actualizado | Inteligencia territorial |
| --- | --- | --- | --- |
| 1920 × 1080 | [Antes](capturas/antes-1920.webp) | [Después](capturas/despues-1920.webp) | [Diagnóstico](capturas/inteligencia-1920.webp) |
| 1366 × 768 | [Antes](capturas/antes-1366.webp) | [Después](capturas/despues-1366.webp) | [Diagnóstico](capturas/inteligencia-1366.webp) |
| 1280 × 720 | [Antes](capturas/antes-1280.webp) | [Después](capturas/despues-1280.webp) | [Diagnóstico](capturas/inteligencia-1280.webp) |
| Tableta, 820 × 1180 | [Antes](capturas/antes-tableta.webp) | [Después](capturas/despues-tableta.webp) | [Diagnóstico](capturas/inteligencia-tableta.webp) |
| Móvil, 390 × 844 | [Antes](capturas/antes-movil.webp) | [Después](capturas/despues-movil.webp) | [Diagnóstico](capturas/inteligencia-movil.webp) |

[Mapa territorial](capturas/mapa.webp) · [Equipamiento](capturas/equipamiento.webp) · [Tema oscuro](capturas/tema-oscuro.webp) · [Escenarios](capturas/escenarios.webp) · [Simulador](capturas/simulador.webp)
