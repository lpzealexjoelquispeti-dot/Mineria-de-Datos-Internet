# Integración de ramas

Antes de integrar se actualizó `origin` con `git fetch origin --tags` y se compararon las referencias locales y remotas. Las ocho ramas de GitHub conservaban sus puntas de la auditoría y su referencia simbólica `HEAD` apuntaba a `rama-alex`. `main` y `origin/main` coincidían en `91f7dd0`. Se verificó un Git Bundle completo fuera del repositorio, en la carpeta Documentos. El archivo `TeamRocky-antes-integracion-2026-12-04.bundle` tiene 9.568.120 bytes y SHA-256 `ab75cd9357be9973eb71721eee78afad0644ab32d6e4fa418890167319c74c29`. Incluye las ocho ramas originales y `fix/estabilidad-reproducibilidad` en `6b9b3e4`.

## Decisiones por rama histórica

| Rama | Evidencia | Decisión |
| --- | --- | --- |
| `rama-alex` (`82f07d3`) | Ancestro de `main`. Integra las revisiones CRISP-DM y los aportes previos de web y modelos. | Conservar su referencia histórica. |
| `feature/eda-limber` (`6f0fa37`) | Ancestro de `main`. Notebook, agregados y automatización EDA. | Mantener la versión integrada y su autoría. |
| `feature/dashboard-web` (`99ac865`) | Ancestro de `main`. API, React y modelos supervisados. | Mantener la versión integrada con las correcciones de Tarea 3. |
| `rama-limber`, `rama-galilea`, `rama-villa` (`fefe708`) | Mismo commit inicial de Excel, autor `Alexcito`. | Conservar las tres referencias. Los aportes de Limber están acreditados por commits de otras ramas. |
| `rama-cris` (`8819a14`) | Informe de fase 2, implementación independiente H3.3 y dos merges anteriores. | Incorporar selectivamente evidencias y preservar los commits como ancestros. Mantener B como H3.3 oficial. |

`develop` se creó desde `91f7dd0`. El merge `b49d076` tiene como segundo padre `6b9b3e4` y conserva los tres commits locales de estabilidad y reproducibilidad. `feat/evidencias-historicas` se creó para recuperar contribuciones reales de `rama-cris`. Su commit de merge `b53b60a` conserva `8819a14` como segundo padre. La estrategia `ours` conservó deliberadamente el código vigente y permitió añadir desde esa punta seis artefactos seleccionados con `git restore --source=rama-cris`. El merge `7afa0e5` incorporó esta rama a `develop`.

Las divergencias previsibles afectaban el módulo, notebook, métricas y contrato del árbol municipal. Se resolvieron por selección explícita de contenido, sin aceptar versiones antiguas de producción. Los seis archivos importados son copias del mismo blob histórico. El PDF de fase 2 corresponde al commit `e94d806` y los otros cinco al árbol de `8819a14`. El criterio alternativo de Cristopher y su recuperación censal ya estaban representados como variante C y descargador adaptado desde la Tarea 3. [Evidencias importadas](../evidencias/README.md)

`fix/estructura-repositorio` partió de `7afa0e5`. El commit `f88efcf` registra la migración de rutas y documentación. `develop` incorpora la rama y su validación mediante un merge trazable. `main`, las ocho referencias originales y los commits de origen conservan sus hashes. Las futuras tareas usarán `feat/` o `fix/` cuando exista un cambio propio para revisar.

## Aporte detectado en la última actualización

Después del respaldo inicial aparecieron dos ramas en GitHub. `origin/develop` apunta a la base estable `91f7dd0`, que ya es ancestro de la rama integrada. Se configuró su seguimiento. `origin/feat/verificacion-tablas-municipales` contiene `38bb46f`, de Alexwuuu1. El merge incorporó su script y guía de uso y conservó el commit original como segundo padre. El merge automático de README se aplicó correctamente. Se adaptó el directorio del script a `results/` y se añadió la conciliación a la CI. La rama de origen se conserva en GitHub y en su rama local de seguimiento.
