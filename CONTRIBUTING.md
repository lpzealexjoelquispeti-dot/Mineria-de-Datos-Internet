# Contribuir a Team Rocky

`develop` reúne cambios revisados. `main` identifica la versión estable. Las ramas históricas conservan el trabajo previo y sus autores.

## Trabajo por tarea

1. Actualiza las referencias con `git fetch origin` y revisa si el equipo modificó `develop`.
2. Crea una rama desde el `develop` revisado con `git switch -c feat/nombre` para una funcionalidad o `git switch -c fix/nombre` para una corrección. Usa un nombre que describa una tarea real.
3. Comprueba `git var GIT_AUTHOR_IDENT` y conserva la identidad propia. Usa una descripción en español en imperativo, por ejemplo `Corrige la lectura del manifiesto censal`. Agrupa en cada commit los archivos de un mismo cambio.
4. Ejecuta las pruebas que correspondan y deja evidencia en el PR. Para un cambio de datos o métricas, genera una ejecución aislada y contrástala con la matriz publicada.
5. Abre un PR hacia `develop` cuando se autorice la publicación. Registra revisión y pruebas. Usa un commit de merge para conservar los aportes. Pide revisión de conflictos de rutas, esquemas o modelos al autor correspondiente.

## Comprobaciones para promover a `main`

- La integración tiene una base actualizada y los autores y commits pueden verificarse.
- Pasan las pruebas Python y la compilación React en el entorno documentado. Se revisaron los resultados de CI cuando el flujo se ejecutó en GitHub.
- Se verificaron los seis originales localmente y los resultados regenerados coinciden con la [matriz](docs/metodologia/10_MATRIZ_TRAZABILIDAD.md).
- El diff y los commits destinados a publicarse se revisaron para detectar microdatos, entornos, dependencias locales, variables privadas y archivos temporales.
- El PR de promoción de `develop` a `main` recibió la aprobación correspondiente.

## Verificaciones locales y CI

GitHub Actions instala Python y prueba los módulos con artefactos agregados versionados. Las pruebas que requieren el censo se omiten explícitamente si los originales están ausentes. El trabajo de React instala el lockfile y ejecuta la compilación. La [reproducción completa](README.md#flujo-integral-y-etapas) verifica fuentes y entrena los modelos localmente. Sus microdatos y carpetas de ejecución quedan ignorados.

Los nombres de cuentas o ramas por sí solos no acreditan autoría. La [matriz de aportes](docs/auditoria/16_TRAZABILIDAD_INDIVIDUAL.md) indica la procedencia y el estado de cada contribución.
