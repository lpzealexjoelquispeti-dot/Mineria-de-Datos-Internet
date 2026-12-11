---
name: "Conectividad digital en La Paz"
description: "Instrumento de demostración de resultados censales y modelos de Minería de Datos."
colors:
  ink: "#18312b"
  muted: "#50665e"
  canvas: "#eef3ee"
  surface: "#ffffff"
  navigation: "#153a30"
  selected-navigation: "#d5efa8"
  divider: "#d3ded5"
  access: "#126850"
  urban: "#195d91"
  rural: "#a34c2e"
  mobile: "#64499b"
  unspecified: "#536972"
  focus: "#0f6198"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Segoe UI, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 740
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  body:
    fontFamily: "DM Sans, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "DM Sans, Segoe UI, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 650
    lineHeight: 1.35
rounded:
  control: "8px"
  card: "16px"
spacing:
  inline: "8px"
  groups: "16px"
  section: "24px"
components:
  control:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    typography: "{typography.label}"
    height: "44px"
---

# Design System: Conectividad digital en La Paz

## Overview

Instrumento científico interactivo para la proyección. Cada vista coloca primero el resultado que el equipo puede señalar y explicar. La geometría de los datos determina la composición: comparación directa por área, curva ROC con matriz de confusión, diagnóstico de residuos y nube de perfiles municipales.

La portada combina el contexto censal con una fotografía de La Paz. Los cuatro indicadores van antes del gráfico de la brecha y la tarjeta de modalidades. Después se accede al simulador de vivienda, la priorización y los escenarios. En los gráficos se puede consultar el dato exacto con el puntero, el tacto o el teclado.

## Colors

El verde oscuro enmarca la navegación y la portada. El verde claro identifica el módulo activo y el acceso principal. Las superficies de trabajo son claras. En los gráficos, el azul distingue el área urbana, el fijo o la logística según la comparación. El óxido distingue el área rural, la ausencia o el árbol. El violeta identifica el móvil y el gris la categoría sin especificar. Etiquetas, trazos y formas acompañan al color.

## Typography

Bricolage Grotesque se usa en los títulos y las cifras destacadas. DM Sans se usa para lectura, formularios y navegación. Ambas tipografías se sirven localmente. Los datos usan números tabulares. Los detalles del método se consultan desde el gráfico o la tabla correspondiente.

## Layout

Navegación agrupada por recorrido analítico. Las fuentes y la preparación se consultan cuando aportan a una pregunta. Las vistas usan un gráfico dominante, parejas de gráficos con la misma pregunta o una vista de detalle según la técnica. La comparación ROC y los perfiles se exploran en el área de trabajo principal; las tablas anchas desplazan su propia región.

Las herramientas se mantienen a la vista en el menú. Modelos y fuentes se despliegan cuando se consultan. En pantallas estrechas, el menú se abre desde la barra superior y las regiones se apilan. Los gráficos conservan las unidades y las tablas anchas desplazan su propia región. El control de pantalla completa está en la barra superior.

## Elevation & Depth

Los bordes y el espaciado separan las tarjetas. El sombreado se reserva para el menú superpuesto en pantallas estrechas.

## Shapes

Los controles y las tarjetas usan bordes redondeados de distinta escala. Los iconos lineales de Lucide identifican acciones, módulos y familias de indicadores. Los símbolos de los gráficos codifican diferencias entre series, centros y referencias. Las fotografías documentales llevan créditos visibles y se sirven en WebP desde el proyecto.

## Components

- **Gráficos.** Título orientado al hallazgo, unidad visible, referencias cerca de la figura y detalle bajo demanda. La exportación conserva escala, leyenda y fuente.
- **Controles.** Etiquetas explícitas, foco visible y estado seleccionado. Los botones segmentados conservan la comparación disponible.
- **Tablas.** Cabeceras persistentes, cifras tabulares, unidades explícitas y exportación de la selección.
- **Metodología.** Detalles desplegables junto al resultado, con enlaces a la matriz.
- **Navegación.** El estado actual se distingue mediante texto y fondo. La barra nunca captura el desplazamiento de la vista principal.

## Do's and Don'ts

- Usa proximidad y alineación para relacionar dato, pregunta e interpretación. Mantén una escala comparable dentro de cada técnica.
- Da prioridad al gráfico, al filtro o al dato que el equipo va a señalar.
- Usa fotografías con procedencia verificable. Reserva las tarjetas para datos, herramientas o acciones concretas.
- Usa detalles de fuente y descargas cerca de la figura. [Our World in Data](https://ourworldindata.org/redesigning-our-interactive-data-visualizations)
- Asigna colores funcionales y estados consistentes a tablas y datos. [IBM Carbon](https://www.carbondesignsystem.com/building-blocks/data-visualization/color-palettes)
- Revela valores exactos bajo demanda y conserva visible la posición de la marca. [Observable Plot](https://observablehq.com/plot/features/interactions)
- Ordena las vistas según la pregunta y la audiencia. [Tableau](https://help.tableau.com/current/pro/desktop/en-gb/dashboards_best_practices.htm)
