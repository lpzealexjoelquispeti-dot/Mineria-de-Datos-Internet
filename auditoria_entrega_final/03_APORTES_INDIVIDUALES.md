# Aportes individuales verificables

Se compararon el autor y el committer de los 21 commits, los árboles modificados y la relación de la API pública de GitHub con cuentas y firmas. El autor del commit acredita una atribución registrada. La cuenta y la firma dan evidencias adicionales cuando existen. La autoría de actividades fuera del historial se considera pendiente de evidencia. En particular, dos cuentas distintas aparecen para el trabajo de Cristopher y la documentación grupal. [Historial de `main` en GitHub](https://github.com/lpzealexjoelquispeti-dot/Mineria-de-Datos-Internet/commits/main/)

| Identidad que figura en Git | Commits | Aportes comprobables | Estado de verificación |
| --- | --- | --- | --- |
| Alexcito | `fefe708`, `ddf7edd`, `be65b9a` | Excel inicial, Excel de porcentajes y primer merge del dashboard hacia `rama-alex`. | Tres commits sin firma ni cuenta enlazada por la API. Confirmar la atribución personal del alias. |
| `lpzealexjoelquispeti-dot` | `0915dd8` | Incorporación de `Presentacion.pptx`. | Firma verificada por GitHub. |
| Alex Quispe Ticona (`Leonmroly`) | `e6cdd26`, `9066e73`, `91f7dd0` | Dos merges sucesivos del dashboard, seguidos por notebook y tres CSV de K-Means y actualización del README. | Cuenta enlazada en los tres registros. Commits sin firma. |
| Limber Soto (`SotoXo`) | `6f0fa37`, `9990fb7`, `a7f69c1`, `b55a0f9`, `dbaf188`, `99ac865` | EDA y agregados, backend FastAPI y dashboard React, integración de logística, clasificación con árbol, regresión municipal y endurecimiento de validación y reproducibilidad de H3.3. | Seis commits con cuenta enlazada. Todos son ancestros de `main`, aunque `rama-limber` siga en el Excel inicial. |
| Cristopher Iori Lazcano Gutierrez (`Crisr`) | `e94d806`, `d326bac`, `9b3b975`, `8819a14` | Informe PDF de fase 2, dos merges de antecedentes en `rama-cris`, implementación independiente y guía de H3.3 y descargador censal. | Cuatro commits de rama con cuenta enlazada, sin firma. La guía de H3.3 lo identifica como responsable. |
| `Crisshubb` | `76e92b4`, `5e541d4`, `4dd126b`, `82f07d3` | Agregó, ejecutó, completó y ordenó los notebooks de evaluación CRISP-DM y sus fuentes. | Cuatro commits con cuenta enlazada. GitHub verificó la firma de `5e541d4`, `4dd126b` y `82f07d3`. La titularidad común con `Crisr` requiere evidencia del equipo. |
| Galilea y Villa | Atribución individual pendiente | Sus ramas están en `fefe708`, cuyo autor registrado es `Alexcito`. | Registrar evidencia existente de análisis, revisión, presentación o decisiones de equipo si la tienen. Evitar atribuirles el commit inicial por el nombre de la rama. |

## Alcance de la evidencia

- Los cinco merges son acciones de integración. Los cambios incorporados conservan la autoría de los commits originales. La API pública devolvió 0 Pull Requests, tanto abiertos como cerrados en la consulta `state=all`.
- `tu_correo@gmail.com` figura en las primeras integraciones de Alex y en K-Means. La API enlazó esos commits a `Leonmroly`, pero la firma y la identidad institucional siguen sin comprobar. Usar una identidad propia comprobada en los futuros commits y documentar los alias históricos sin reescribirlos.
- `git log --show-signature` informó `waitpid for gpg failed` en Windows. Para las comprobaciones de firma se usó la propiedad `commit.verification` de GitHub. Esto acredita el estado que informa el servicio, con el alcance de los commits listados.
