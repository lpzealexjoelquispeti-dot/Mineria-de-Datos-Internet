---
name: "Conectividad digital en La Paz"
description: "Instrumento de demostración de resultados censales y modelos de Minería de Datos."
colors:
  ink: "#172a31"
  muted: "#49616a"
  canvas: "#f5f7f6"
  surface: "#ffffff"
  navigation: "#edf2ef"
  divider: "#c9d5d0"
  access: "#126850"
  urban: "#195d91"
  rural: "#a34c2e"
  mobile: "#64499b"
  unspecified: "#536972"
  focus: "#0f6198"
typography:
  display:
    fontFamily: "Aptos Display, Segoe UI Variable Display, Segoe UI, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 740
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Aptos, Segoe UI Variable, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Aptos, Segoe UI Variable, Segoe UI, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 650
    lineHeight: 1.35
rounded:
  control: "4px"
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

En la apertura, las dos tasas territoriales comparten una escala. Los valores generales quedan al lado del gráfico. La interacción de referencia permite señalar una marca y consultar el dato exacto con el puntero, el tacto o el teclado.

## Colors

Superficies claras con tinta oscura. El verde identifica acceso general. El azul distingue urbano, fijo o logística según la familia de gráficos. El óxido distingue rural, ausencia o el árbol en una comparación. El violeta identifica móvil. La categoría sin especificar usa gris. Dentro de cada figura el significado se mantiene. Etiquetas, trazos y formas acompañan al color.

## Typography

Una familia local orientada a interfaz, con una cara de título de la misma familia si está instalada. Los datos usan números tabulares. Las etiquetas de gráficos se conservan directas y legibles. La lectura principal debe funcionar a distancia y los detalles secundarios quedan sobre la fuente o la metodología.

## Layout

Navegación agrupada por recorrido analítico. Las fuentes y la preparación se consultan cuando aportan a una pregunta. Las vistas usan un gráfico dominante, parejas de gráficos con la misma pregunta o una vista de detalle según la técnica. La comparación ROC y los perfiles se exploran en el área de trabajo principal; las tablas anchas desplazan su propia región.

En pantallas estrechas, las regiones se apilan. Los gráficos reducen marcas de escala y conservan las unidades. En modo presentación, el navegador aporta la pantalla completa y el selector de módulo sigue disponible. El movimiento se reserva para estados y selección.

## Elevation & Depth

Las superficies planas, los separadores y el espaciado definen grupos. El sombreado se reserva para separar una navegación superpuesta en pantallas estrechas.

## Shapes

Esquinas breves en controles. Los símbolos de los gráficos codifican diferencias reales entre series, centros y referencias.

## Components

- **Gráficos.** Título orientado al hallazgo, unidad visible, referencias cerca de la figura y detalle bajo demanda. La exportación conserva escala, leyenda y fuente.
- **Controles.** Etiquetas explícitas, foco visible y estado seleccionado. Los botones segmentados conservan la comparación disponible.
- **Tablas.** Cabeceras persistentes, cifras tabulares, unidades explícitas y exportación de la selección.
- **Metodología.** Detalles desplegables junto al resultado, con enlaces a la matriz.
- **Navegación.** El estado actual se distingue mediante texto y fondo. La barra nunca captura el desplazamiento de la vista principal.

## Do's and Don'ts

- Usa proximidad y alineación para relacionar dato, pregunta e interpretación. Mantén una escala comparable dentro de cada técnica.
- Da prioridad al gráfico, al filtro o al dato que el equipo va a señalar.
- Evita adornos de portada, degradados, etiquetas decorativas, tarjetas anidadas y bloques teóricos repetidos.
- Usa detalles de fuente y descargas cerca de la figura. [Our World in Data](https://ourworldindata.org/redesigning-our-interactive-data-visualizations)
- Asigna colores funcionales y estados consistentes a tablas y datos. [IBM Carbon](https://www.carbondesignsystem.com/building-blocks/data-visualization/color-palettes)
- Revela valores exactos bajo demanda y conserva visible la posición de la marca. [Observable Plot](https://observablehq.com/plot/features/interactions)
- Ordena las vistas según la pregunta y la audiencia. [Tableau](https://help.tableau.com/current/pro/desktop/en-gb/dashboards_best_practices.htm)
