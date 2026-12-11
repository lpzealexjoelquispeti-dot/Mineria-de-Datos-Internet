---
name: "Conectividad digital en La Paz"
description: "Demostración censal y de planificación territorial para proyector."
colors:
  ink: "#163b39"
  muted: "#486563"
  canvas: "#f1f8f7"
  surface: "#ffffff"
  navigation: "#124345"
  selected-navigation: "#bdf0dc"
  divider: "#c9dfda"
  access: "#087f6d"
  urban: "#155e75"
  rural: "#a44d2b"
  mobile: "#59449a"
  unspecified: "#486563"
  focus: "#155e75"
typography:
  display:
    fontFamily: "Manrope, Segoe UI, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 740
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Plus Jakarta Sans, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Plus Jakarta Sans, Segoe UI, sans-serif"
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

La portada combina el contexto censal con una fotografía de La Paz y un acceso al centro territorial. La vista de diagnóstico combina un ranking, un mapa o una dispersión con una ficha de selección. La ficha ofrece un acceso al comparador con los filtros del territorio. El simulador de viviendas usa tres pasos y lleva el foco al resultado al terminar.

## Colors

En tema claro se usan verde petróleo para navegación, fondo verde pálido, superficies blancas y celeste como apoyo. El tema oscuro pasa a fondo `#101015`, superficie `#211d2c`, texto `#f3efff`, acento lavanda `#c1acff` y azul `#60a5fa`. Las variables semánticas de `frontend/src/inteligencia.css` adaptan ambas presentaciones. Azul, óxido y un tono de énfasis acompañan las series identificadas por sus etiquetas, trazos y formas. Los avisos metodológicos usan ámbar y conservan su etiqueta.

## Typography

Manrope se usa en títulos y cifras destacadas. Plus Jakarta Sans se usa en lectura, formularios y navegación. Ambas tipografías variables se sirven en WOFF2 con licencias OFL locales. El cuerpo base tiene 1 rem de tamaño y 1,5 de interlineado. Las cifras comparables son tabulares y aparecen con su unidad.

## Layout

Navegación agrupada por recorrido analítico. Las fuentes y la preparación se consultan cuando aportan a una pregunta. Las vistas usan un gráfico dominante, parejas de gráficos con la misma pregunta o una vista de detalle según la técnica. La comparación ROC y los perfiles se exploran en el área de trabajo principal; las tablas anchas desplazan su propia región.

Las herramientas se mantienen a la vista en el menú. En pantallas estrechas, la barra abre el menú y las regiones se apilan. Las tablas anchas desplazan solo su región. Modo presentación oculta la navegación lateral y permite saltar entre módulos desde la barra superior. Pantalla completa y tema se controlan desde la misma barra. El comparador coloca el resultado debajo de los controles y permite abrir la asignación detallada.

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
- **Movimiento.** Los cambios en el orden, el umbral y la ruta ilustran una actualización concreta. Las transiciones breves, los gráficos nuevos y los resultados respetan `prefers-reduced-motion`.
- **Evidencia.** «¿En qué se basa este resultado?» abre la fuente, la técnica y su límite en el módulo donde se usa. Los créditos de fotos y cartografía aparecen junto al recurso.

## Do's and Don'ts

- Usa proximidad y alineación para relacionar dato, pregunta e interpretación. Mantén una escala comparable dentro de cada técnica.
- Da prioridad al gráfico, al filtro o al dato que el equipo va a señalar.
- Usa fotografías con procedencia verificable. Reserva las tarjetas para datos, herramientas o acciones concretas.
- Usa detalles de fuente y descargas cerca de la figura. [Our World in Data](https://ourworldindata.org/redesigning-our-interactive-data-visualizations)
- Asigna colores funcionales y estados consistentes a tablas y datos. [IBM Carbon](https://www.carbondesignsystem.com/building-blocks/data-visualization/color-palettes)
- Revela valores exactos bajo demanda y conserva visible la posición de la marca. [Observable Plot](https://observablehq.com/plot/features/interactions)
- Ordena las vistas según la pregunta y la audiencia. [Tableau](https://help.tableau.com/current/pro/desktop/en-gb/dashboards_best_practices.htm)
