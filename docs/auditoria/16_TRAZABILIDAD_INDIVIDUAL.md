# Trazabilidad individual

La matriz detalla 29 commits hasta la migración `f88efcf` y el aporte municipal incorporado al cierre. Los archivos de un merge se enumeran frente a su primer padre. La autoría del código incorporado se mantiene en los commits de origen. Los nombres de la tabla reflejan la identidad declarada en Git y su grado de corroboración.

[CSV con hashes completos, archivos y descripción original](16_TRAZABILIDAD_INDIVIDUAL.csv) · [Auditoría anterior de identidades](03_APORTES_INDIVIDUALES.md)

| Autor registrado | Commit | Rama | Archivos representativos y total | Aporte | Fase | Evidencia | Integración |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Alexcito | fefe708 | rama-alex y ramas del Excel | La Paz - TIC.xlsx (1) | Excel censal inicial | Comprensión de datos | Alias sin cuenta vinculada | Integrado |
| Alexcito | ddf7edd | rama-alex | Resumen_Internet_LaPaz_Censo2024.xlsx (1) | Porcentajes y resumen censal | Comprensión de datos | Alias sin cuenta vinculada | Integrado |
| lpzealexjoelquispeti-dot | 0915dd8 | rama-alex | Presentacion.pptx (1) | Presentación previa | Evaluación | Cuenta del repositorio y firma verificada | Integrado en evidencias |
| Limber Soto | 6f0fa37 | feature/eda-limber | .gitignore, README.md (39) | EDA, tablas y gráficos | Comprensión de datos | SotoXo vinculado en la auditoría | Integrado por ancestro |
| Limber Soto | 9990fb7 | feature/dashboard-web | .gitignore, README.md (62) | FastAPI y dashboard React | Despliegue | SotoXo vinculado en la auditoría | Integrado por ancestro |
| Alexcito | be65b9a | rama-alex | .gitignore, README.md (90) | Integración inicial del dashboard | Despliegue | Autor del merge, alias sin corroborar | Integrado por ancestro |
| Limber Soto | a7f69c1 | feature/dashboard-web | README.md, geografico.py (21) | Regresión logística y panel H3.1 | Modelado | SotoXo vinculado en la auditoría | Integrado por ancestro |
| Alex Quispe Ticona | e6cdd26 | rama-alex | README.md, geografico.py (21) | Integración de regresión logística | Despliegue | Leonmroly vinculado en la auditoría | Integrado por ancestro |
| Limber Soto | b55a0f9 | feature/dashboard-web | README.md, geografico.py (24) | Árbol de clasificación | Modelado | SotoXo vinculado en la auditoría | Integrado por ancestro |
| Limber Soto | dbaf188 | feature/dashboard-web | README.md, geografico.py (27) | Árbol de regresión municipal | Modelado | SotoXo vinculado en la auditoría | Integrado por ancestro |
| Limber Soto | 99ac865 | feature/dashboard-web | README.md, responses.py (25) | Validación y reproducción de H3.3 | Evaluación | SotoXo vinculado en la auditoría | Integrado por ancestro |
| Alex Quispe Ticona | 9066e73 | rama-alex | README.md, geografico.py (49) | Integración de web y modelos | Despliegue | Leonmroly vinculado en la auditoría | Integrado por ancestro |
| Crisshubb | 76e92b4 | rama-alex | Evaluacion_Grupal_Team_Rocky.ipynb (1) | Evaluación grupal | Evaluación | Cuenta Crisshubb vinculada | Integrado por ancestro |
| Crisshubb | 5e541d4 | rama-alex | h3_03_evaluacion1_grupal_proyecto_crisp.ipynb (1) | Evaluación ejecutada | Evaluación | Cuenta Crisshubb y firma verificadas | Integrado por ancestro |
| Crisshubb | 4dd126b | rama-alex | H3_2_Arbol_Clasificacion_Internet_LaPaz.ipynb, Regresion_Logistica_Internet_LaPaz.ipynb (2) | Entregas y resultados de modelos | Evaluación | Cuenta Crisshubb y firma verificadas | Integrado por ancestro |
| Crisshubb | 82f07d3 | rama-alex | h3_03_evaluacion1_grupal_proyecto_crisp.ipynb (1) | Respuestas CRISP-DM y fuentes | Evaluación | Cuenta Crisshubb y firma verificadas | Integrado por ancestro |
| Alex Quispe Ticona | 91f7dd0 | main | README.md, H4_1_KMeans_Internet_LaPaz.ipynb (5) | Segmentación municipal H4.1 | Modelado | Leonmroly vinculado en la auditoría | Base estable histórica |
| SotoXo | 9c0ab9e | fix/estabilidad-reproducibilidad | requirements.txt, test_arbol_regresion.py (4) | Dependencias, UTF-8 y JSON | Preparación y despliegue | SotoXo autenticado y Git local | Merge b49d076 |
| SotoXo | fb12362 | fix/estabilidad-reproducibilidad | .gitignore, responses.py (25) | Reproducción y elección de H3.3 | Modelado y evaluación | SotoXo autenticado y Git local | Merge b49d076 |
| SotoXo | 6b9b3e4 | fix/estabilidad-reproducibilidad | README.md, 01_AUDITORIA_TECNICA.md (13) | Guía y 48 hallazgos | Evaluación | SotoXo autenticado y Git local | Merge b49d076 |
| SotoXo | b49d076 | develop | .gitignore, README.md (41) | Integración de estabilidad y reproducibilidad | Despliegue | Autor y padres registrados | Integrado |
| Cristopher Iori Lazcano Gutierrez | e94d806 | rama-cris | Proyecto_DM_Fase2_UNIFRANZ_clasificacion_6_paginas.pdf (1) | PDF de fase 2 | Evaluación | Cuenta Crisr vinculada | Blob exacto importado |
| Cristopher Iori Lazcano Gutierrez | d326bac | rama-cris | .gitignore, Presentacion.pptx (102) | Merge de base rama-alex | Despliegue | Cuenta Crisr vinculada | Ancestro recuperado |
| Cristopher Iori Lazcano Gutierrez | 9b3b975 | rama-cris | README.md, geografico.py (24) | Merge de base feature/dashboard-web | Despliegue | Cuenta Crisr vinculada | Ancestro recuperado |
| Cristopher Iori Lazcano Gutierrez | 8819a14 | rama-cris | H3_3_GUIA.md, H3_3_Arbol_Regresion_Internet_LaPaz.ipynb (20) | H3.3 independiente y descargador INE | Modelado y preparación | Cuenta Crisr vinculada y guía original | Integración selectiva y criterio C |
| SotoXo | b53b60a | feat/evidencias-historicas | H3_3_GUIA.md, Proyecto_DM_Fase2_UNIFRANZ_clasificacion_6_paginas.pdf (6) | Selección de seis blobs históricos | Evaluación | Autor y padres registrados. Procedencia en docs/evidencias | Merge 7afa0e5 |
| SotoXo | 7afa0e5 | develop | H3_3_GUIA.md, Proyecto_DM_Fase2_UNIFRANZ_clasificacion_6_paginas.pdf (6) | Integración de evidencias históricas | Evaluación | Autor y padres registrados | Integrado |
| SotoXo | f88efcf | fix/estructura-repositorio | CONTRIBUTING.md, validacion.yml, integridad_originales.json (128) | Migración de datos y resultados, Git Flow y CI | Evaluación y despliegue | Árbol de Git y validación posterior | Integrado en `develop` |
| Alexwuuu1 | 38bb46f | feat/verificacion-tablas-municipales | README.md, verificar_tablas_municipales.py (2) | Conciliación de agregados de EDA y K-Means | Evaluación | Commit de la rama remota y ejecución verificada | Integrado en `develop` |

## Confirmaciones y tareas reales

- Crisr y Crisshubb se mantienen como cuentas distintas hasta que el equipo acredite su relación. Los commits reconocen los aportes de cada cuenta.
- Galilea y Villa comparten la punta histórica fefe708. El autor registrado es Alexcito. El trabajo académico realizado fuera de Git queda pendiente de confirmación con evidencias fechadas.
- Galilea puede verificar el diccionario y el universo TIC y aportar ejemplos de conciliación por área en una rama propia. Villa puede repetir la instalación en un clon limpio, comprobar los filtros con evidencia y plantear mejoras documentales en una rama propia. Estas propuestas no atribuyen aportes previos.
- Los commits de validación y los merges de cierre se consultan con `git log --first-parent 7afa0e5..develop`. El autor local de esos merges es SotoXo.
