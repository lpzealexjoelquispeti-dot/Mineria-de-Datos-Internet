# Verificación y evidencias

## Pruebas de Python y FastAPI

| Verificación | Resultado |
|---|---|
| `python -m pytest -q tests` | 41 pruebas aprobadas. La suite incluye pruebas de reproducibilidad, EDA, regresión, priorización, validación provincial y estabilidad. |
| `python -m pytest -q backend/tests` | 42 pruebas aprobadas. Incluye comparación con `predict_proba`, clases, ruta del árbol, umbrales, imputación, validación censal, límites, errores controlados, datos territoriales y CORS. |
| `GET /api/trazabilidad` | 48 hallazgos. Se contrastaron identificadores y valores con la matriz versionada. |
| `python -m scripts.verificar_fuentes_censo` | Huellas de Vivienda y del diccionario conciliadas con el manifiesto. |

La prueba de enlaces físicos en rutas acentuadas necesitó ejecutarse fuera del aislamiento de Windows. FastAPI emitió una advertencia de deprecación del adaptador TestClient para httpx.

## React y navegador

`npm run build` completó TypeScript y Vite. Chrome ejecutó la compilación en escritorio (1440 × 1000) y móvil (390 × 840). La prueba bloqueó el tráfico no local, detectó cero solicitudes externas y cero errores de JavaScript. Se probaron la navegación, las predicciones con acuerdo y discrepancia, la ruta del árbol, el cambio de criterio, el traslado del municipio al simulador de impacto y el límite de conexiones disponibles. Se revisaron las conclusiones, el salto en modo presentación y los motivos de selección de variables. La vista móvil no generó desbordamiento horizontal.

| Pantalla | Qué se comprobó |
|---|---|
| [Simulador de conectividad](evidencias/01-simulador.png) | Logística 60,48 % frente a árbol 63,63 %. Clases distintas con umbrales 0,50 y 0,74. |
| [Priorización](evidencias/02-priorizacion.png) | Ayata lidera por tasa, El Alto por cantidad. Se consultó perfil y contexto territorial. |
| [Simulación de impacto](evidencias/03-impacto.png) | 40.540 conexiones rurales elevarían el indicador departamental a 73,74 % y reducirían la brecha a 27,25 pp. |
| [Vista móvil](evidencias/04-simulador-movil.png) | El formulario y la comparación funcionan a 390 px. |

## Verificación de los documentos

El informe sigue el índice de `estructura_proyecto_mineria_de_datos_2.docx` y toma como antecedente el PDF ampliado del equipo. Se conservan sus objetivos, fases, fuentes, cifras de evaluación y atribuciones de la defensa. Word actualizó los índices y exportó un informe de 26 páginas. El PowerPoint tiene diez diapositivas, cinco gráficos nativos con datos editables y diez notas con guion y fuentes. Se comprobaron la estructura del paquete PPTX, la geometría, la extracción de texto y el renderizado de ambos PDF.
