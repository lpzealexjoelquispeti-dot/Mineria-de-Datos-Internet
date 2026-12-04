# Plan de publicación para revisión

## Permisos y rama predeterminada

El conector autenticado identificó a `SotoXo` y devolvió `push=true`, `admin=false` para `lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet`. `rama-alex` sigue siendo la rama predeterminada. El propietario `lpzealexjoelquispeti-dot`, u otro administrador, debe abrir **Settings → Default branch**, seleccionar `main` y confirmar. Esto cambia la selección predeterminada y conserva `rama-alex` con su nombre e historial. Después, los clones pueden refrescar `origin/HEAD` mediante `git remote set-head origin -a`. [Documentación oficial de GitHub](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-branches-in-your-repository/changing-the-default-branch)

## Secuencia propuesta

1. Revisar localmente las ramas `fix/estabilidad-reproducibilidad`, `feat/evidencias-historicas`, `fix/estructura-repositorio` y `develop`. Actualizar referencias con `git fetch origin --tags`. Confirmar que `origin/main` sigue en el commit revisado y que una eventual rama remota `develop` es ancestro del `develop` local. Si existe trabajo divergente, revisarlo con sus autores antes de una publicación normal.
2. Revisar `git log --graph --oneline main..develop` y `git diff --stat main...develop`, además del inventario y la [validación](../auditoria/17_VALIDACION_POST_INTEGRACION.md). Los merges locales ya contienen cada rama de trabajo. Revisarlos por separado con `git show --diff-merges=first-parent <commit-de-merge>`.
3. Tras recibir autorización, publicar las ramas sin forzar. La secuencia preferida conserva los merges locales como se verificaron. Si GitHub rechaza un cambio de workflow por alcance de credenciales, el propietario o un colaborador autorizado deberá usar una credencial habilitada para actualizar Actions.

   ```bash
   git push origin refs/heads/fix/estabilidad-reproducibilidad:refs/heads/fix/estabilidad-reproducibilidad
   git push origin refs/heads/feat/evidencias-historicas:refs/heads/feat/evidencias-historicas
   git push origin refs/heads/fix/estructura-repositorio:refs/heads/fix/estructura-repositorio
   git push origin refs/heads/develop:refs/heads/develop
   ```

4. Observar Actions en `develop`. La CI prueba Python y compila React con agregados versionados. La reproducción con microdatos y las pruebas censales se certifican mediante la evidencia local.
5. Cuando se autorice promover la versión estable, abrir un PR **base `main` ← compare `develop`**. Requerir aprobación y resolver cualquier cambio posterior a la auditoría. Elegir **Create a merge commit** para conservar las contribuciones. El cambio de rama predeterminada queda a cargo del administrador.

### Borradores de revisión por cambio

Los tres cambios ya están integrados localmente en `develop`. Si se publica esa punta completa, sus diferencias se presentan como secciones del único PR de promoción. Abrir PR separados solo tiene sentido si el equipo decide crear primero un `develop` remoto desde la base estable y revisar los cambios uno a uno antes de publicar la rama integrada. En ese caso, revisar la equivalencia de árboles al final y reconciliar merges de revisión sin reescribir referencias.

| Rama de origen | Título para revisión | Descripción y evidencia |
| --- | --- | --- |
| `fix/estabilidad-reproducibilidad` | Estabiliza la reproducción censal y unifica H3.3 | Conserva los tres commits originales. Corrige FastAPI, UTF-8 y JSON, verifica los seis originales y compara A/B/C con CV común. Enlazar `08_CORRECCIONES_TECNICAS.md` y la comparación H3.3. |
| `feat/evidencias-historicas` | Integra las evidencias históricas de Cristopher | Importa guía, informe y cuatro agregados municipales. La rama conserva `8819a14` como ancestro, con selección explícita de archivos. Enlazar `14_INTEGRACION_DE_RAMAS.md` y la evidencia de identidad de blobs. |
| `fix/estructura-repositorio` | Migra las rutas a data y results y prepara la validación | Traslada artefactos con `git mv`, actualiza notebooks, backend y tests, organiza documentación y configura CI sin originales. Enlazar `15_ESTRUCTURA_FINAL_REPOSITORIO.md`, `17_VALIDACION_POST_INTEGRACION.md` y la matriz. |
| `develop` | Promueve el proyecto validado y trazable a main | Presenta las tres integraciones, la autenticidad de los seis originales, la reproducción de los 48 hallazgos, la compilación y la comprobación del tablero. H3.3 mantiene B, MAE 5,048 pp y R² 0,460. |

## Revisión de archivos antes de autorizar

Comprobar el índice y los objetos nuevos de la historia a publicar. Los CSV agregados, los `.joblib` y las tablas de predicciones derivadas ya versionadas se trasladaron a `results/`. Los originales y el ZIP, los subconjuntos de microdatos, las ejecuciones, los entornos y `node_modules` quedan fuera del índice. El examen de archivos y blobs contrastó `.env*`, patrones de llaves privadas, tokens y rutas locales. Los `.env.example` contienen únicamente parámetros de ejemplo. El único hallazgo histórico fue la antigua ruta genérica de Descargas en `auditoria_entrega_final/05_REPRODUCIBILIDAD.md` en la historia de la Tarea 3. Se retiró de la versión vigente. Como se preservaron los commits, el propietario debe conocer ese hallazgo al revisar el historial de las ramas antes de autorizar la publicación.

Durante la Tarea 4 se consultó GitHub y se actualizaron las referencias locales. La publicación, los PR y los cambios de configuración quedan pendientes de autorización.
