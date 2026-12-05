# Auditoría y refinamiento visual del dashboard

El dashboard se utiliza durante la demostración en vivo de Minería de Datos. Las diapositivas cubren el marco académico. [Contexto confirmado](../../PRODUCT.md) · [Sistema visual](../../DESIGN.md) · [Capturas comparables](../evidencias/refinamiento_visual/README.md)

## Veredicto

En la línea base, un encabezado de portada y un segundo encabezado por modelo relegaban la evidencia por debajo de la zona más visible del proyector. El refinamiento pone la brecha, las curvas, las matrices y la dispersión en el área de trabajo principal. La navegación de fuentes sigue disponible y la documentación metodológica se consulta en contexto.

## Hallazgos y correcciones

| Prioridad | Hallazgo verificado | Corrección |
| --- | --- | --- |
| P1 | Impeccable midió 1,6:1 y 1,4:1 en rótulos del resumen inicial. La segunda revisión encontró las mismas carencias en rótulos de atípicos al aplicar superficies claras. | Se ajustó la jerarquía y el color del texto y se retiraron elementos decorativos. Los códigos, valores y límites de los atípicos conservan contraste y tamaño de lectura. |
| P1 | Los gráficos de clasificación comenzaban en el tercer nivel de encabezados. | Las curvas y matrices son secciones de nivel dos, con título descriptivo y controles etiquetados. |
| P1 | A 1366 × 768, la tasa rural quedaba fuera de la vista inicial. | La comparación completa, incluida la brecha, y los indicadores departamentales quedaron visibles en la primera pantalla. |
| P2 | Las vistas repetían tarjetas, titulares y bloques de procedimiento. | Una composición por técnica. El detalle de variables, particiones, límites y CRISP-DM se accede mediante elementos desplegables. |
| P2 | Algunas figuras en pantallas estrechas dependían de desplazamiento lateral y las marcas tenían inspección limitada. | Los ejes se adaptan al ancho. Se puede seleccionar una observación mediante ratón, tacto o flechas. Las tablas extensas conservan su propia región desplazable. |
| P2 | El umbral del árbol, los residuos y la comparación ROC exigían recorrer varias secciones. | Controles directos para modos de matriz, estándar y Youden, curvas visibles, predicciones y residuos, perfiles y validación de k. |
| P3 | El detector identificó bordes de acento y controles con relleno insuficiente. | Superficies planas y los mismos criterios de espacio para controles y notas. |

## Uso de las skills

- **Impeccable 4.13.2, motor 0.1.36.** Se cargó el contexto de proyecto y se revisó el estado de los hooks. Se aplicaron sus flujos de producto, auditoría y refinamiento para una interfaz de operación. El detector se ejecutó en el código y en el dashboard renderizado. El comando `shot` verificó 1280 × 720, tableta y móvil. Playwright permitió comprobar controles durante la demostración y capturar cada módulo.
- **UI/UX Pro Max.** El catálogo local ayudó a decidir densidad, contraste, foco, formas distinguibles para perfiles y alternativas tabulares. La búsqueda React respaldó la carga diferida. La propuesta automática también sugirió una portada comercial. Esa parte se descartó porque la audiencia y el uso son académicos.
- **Configuración compartida.** Se versionan las decisiones de producto y diseño, el contexto del dashboard y el manifiesto de hooks con rutas relativas. Las instalaciones locales, cachés, binarios y preferencias personales quedan fuera del índice.

## Validación técnica

| Prueba | Resultado |
| --- | --- |
| Windows | 36 pruebas de minería y 19 de FastAPI. |
| Ubuntu WSL2 | 36 pruebas de minería y 19 de FastAPI. |
| Integridad de originales | Los seis archivos coinciden con el manifiesto. |
| Hallazgos | 48 valores recalculados desde agregados y predicciones, con diferencia máxima de 0,0. |
| Alcance del cambio | La comparación con la Tarea 5 confirma identidad de datos, resultados, API, código de minería y dependencias. |
| TypeScript y React | `npm run build` completó ambos pasos. La compilación no carga el paquete de gráficos de 383,49 kB de la línea base. |
| Responsividad | Los 13 módulos se revisaron a 1920 × 1080, 1366 × 768, 1280 × 720, 768 × 1024 y 390 × 844 en Chromium. |
| Impeccable en producción | Revisó el código y los 13 módulos renderizados. Tras corregir y repetir las vistas señaladas, el detector terminó con código 0 en la fuente y en todos los módulos. |
| Navegación e interacción | Se comprobó el menú y su cierre con Escape, el filtro Rural → Murillo → Palca, los perfiles, las ramas del árbol, la selección de curvas, los residuos y el enlace directo a EDA-brecha. |
| Exportaciones | Se validaron cuatro CSV y dos SVG descargados desde Chromium. Los CSV coincidieron con los resultados publicados, incluida la matriz completa de 48 filas y 12 campos. Los SVG conservaron leyendas, escalas y fuente. |
| Presentación y recuperación | El modo presentación permite saltar entre módulos. La pantalla completa funcionó en una pestaña enfocada. Se comprobó también el aviso cuando Chromium la rechazó y la recuperación tras una respuesta 503 simulada en K-Means. |

Los rangos del proyector se comprobaron mediante tamaños de navegador. La guía de demostración indica el recorrido y los controles que conviene utilizar. [Guía de demostración](../24_GUIA_DEMOSTRACION_SISTEMA.md)
