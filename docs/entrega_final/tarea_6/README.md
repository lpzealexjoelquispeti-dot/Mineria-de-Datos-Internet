# Tarea 6 · Conectividad digital en La Paz

El dashboard aplica los resultados de Team Rocky al diagnóstico de viviendas y municipios y calcula escenarios sobre la métrica base. La edición parte de `main` en `cb98d8741f3e481f237b368e4b22704beecad222`, verificado contra GitHub. La rama de trabajo local es `feat/solucion-conectividad`.

| Entregable | Archivo |
|---|---|
| Informe corregido | [Word](Informe_ROCKY_Tarea_6.docx) · [PDF](Informe_ROCKY_Tarea_6.pdf) |
| Defensa | [PowerPoint](Presentacion_ROCKY_Tarea_6.pptx) · [PDF](Presentacion_ROCKY_Tarea_6.pdf) |
| Guiones | [Diapositivas, 3 min](Guion_diapos_3_minutos.md) · [Sistema, 2 min](Guion_sistema_2_minutos.md) |
| Correcciones del docente | [Matriz de cumplimiento](Matriz_cumplimiento.md) |
| Verificación | [Pruebas y capturas](Verificacion.md) |
| Versiones anteriores | [Informe ampliado](../../Informe_Final_ROCKY_Capitulos_Ampliados.pdf) · [Defensa anterior](../../Presentacion_ROCKY_Defensa_Breve.pptx) |

## Demostración sin conexión

Prepara las dependencias y compila una vez antes de desconectar la computadora. Desde la raíz, en Windows con Python 3.12 y Node.js instalados:

```powershell
python -m venv .venv
& '.\.venv\Scripts\python.exe' -m pip install -r backend/requirements.txt
Push-Location frontend
npm.cmd ci
npm.cmd run build
Pop-Location
```

Inicia FastAPI y Vite en dos terminales. Estos comandos usan el entorno y la compilación locales, junto con `results/` y la documentación versionada.

```powershell
# Terminal 1, desde la raíz
& '.\.venv\Scripts\python.exe' -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000

# Terminal 2, desde la raíz
Set-Location frontend
npm.cmd run preview -- --host 127.0.0.1 --port 5173 --strictPort
```

Abre [el dashboard local](http://127.0.0.1:5173/#resumen). El modo Presentación facilita el salto entre el [simulador de vivienda](http://127.0.0.1:5173/#simulador-conectividad), la [priorización](http://127.0.0.1:5173/#priorizacion-intervenciones), la [simulación de impacto](http://127.0.0.1:5173/#simulacion-impacto) y las [conclusiones](http://127.0.0.1:5173/#solucion). Si cambias de puertos, ajusta `CORS_ORIGINS` en la API y `VITE_API_URL` antes de compilar React.

## Interpretación de los módulos

- El porcentaje de acceso es `100 × viviendas con v19e_f=1 / universo TIC`. En el escenario rural de +10 pp se agregan 40.540 conexiones al numerador. Las 30.497 respuestas sin especificar permanecen separadas.
- Los pipelines aplican `predict_proba` y clasifican con 0,50 en logística y 0,74 en árbol. El umbral de Youden se eligió con probabilidades fuera de pliegue de entrenamiento. La comparación histórica conserva 0,50 para ambos.
- La calibración descriptiva usa las 207.869 probabilidades archivadas del conjunto común de prueba. Se reproduce con `python scripts/evaluar_calibracion_clasificadores.py`, tras instalar las dependencias analíticas. Las estimaciones mantienen el alcance del censo en el que se evaluaron.
- La priorización conserva los dos rankings publicados y K-Means. Se muestra la estimación H3.3 para los 18 municipios de la prueba reservada. El perfil y la tasa observada se consultan para los 87 municipios.
- Las propuestas de intervención requieren validación de campo. El simulador de impacto calcula escenarios aritméticos sobre conteos censales.
