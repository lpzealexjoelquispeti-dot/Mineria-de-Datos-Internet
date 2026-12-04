"""Exporta el informe y las diapositivas desde los resultados versionados."""

import csv
import json
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from reportlab.platypus import Image, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


RAIZ = Path(__file__).resolve().parents[1]
SALIDAS = RAIZ / "results"
DOCS = RAIZ / "docs"
DESTINO = RAIZ / "ejecuciones" / "pdf-referencia"
VERDE = colors.HexColor("#006a61")
OSCURO = colors.HexColor("#163341")
GRIS = colors.HexColor("#536773")
CLARO = colors.HexColor("#edf5f4")
BORDE = colors.HexColor("#cedbdc")


def leer_csv(ruta):
    with (SALIDAS / ruta).open(encoding="utf-8-sig", newline="") as archivo:
        return list(csv.DictReader(archivo))


def leer_json(ruta):
    return json.loads((SALIDAS / ruta).read_text(encoding="utf-8"))


def decimal(valor, lugares=2):
    return f"{float(valor):.{lugares}f}".replace(".", ",")


def entero(valor):
    return f"{int(valor):,}".replace(",", ".")


def datos_entrega():
    areas = {fila["area_label"]: fila for fila in leer_csv("tablas/areas.csv")}
    urbano = float(areas["Urbana"]["pct_algun"])
    rural = float(areas["Rural"]["pct_algun"])
    eda = leer_json("resumen_eda.json")
    acceso = next(fila for fila in eda["comparacion"] if "alg" in fila["tipo"].lower())
    regresion = leer_csv("modelado/comparacion_baseline_arbol_regresion.csv")
    return {
        "urbano": urbano,
        "rural": rural,
        "brecha": urbano - rural,
        "universo": eda["universo_tic"],
        "registros": eda["registros_lapaz"],
        "acceso": acceso,
        "clasificacion": leer_csv("modelado/comparacion_modelos_clasificacion.csv"),
        "regresion": regresion,
        "casos": leer_csv("priorizacion/casos.csv"),
        "prioridad": leer_json("priorizacion/resumen.json"),
        "kmeans": leer_json("estabilidad_kmeans/resumen.json"),
        "perfiles": leer_csv("modelado/kmeans_perfiles.csv"),
    }


def imagen(ruta, ancho, alto_max):
    archivo = SALIDAS / ruta
    w, h = ImageReader(str(archivo)).getSize()
    escala = min(ancho / w, alto_max / h)
    figura = Image(str(archivo), width=w * escala, height=h * escala)
    figura.hAlign = "LEFT"
    return figura


def informe(d):
    ruta = DESTINO / "Informe_Final_Conectividad_La_Paz.pdf"
    estilos = {
        "titulo": ParagraphStyle("Título", fontName="Helvetica-Bold", fontSize=34, leading=39, textColor=OSCURO, spaceAfter=19),
        "cap": ParagraphStyle("Capítulo", fontName="Helvetica-Bold", fontSize=23, leading=27, textColor=OSCURO, spaceAfter=13),
        "sec": ParagraphStyle("Sección", fontName="Helvetica-Bold", fontSize=12, leading=15, textColor=VERDE, spaceBefore=7, spaceAfter=6, keepWithNext=True),
        "texto": ParagraphStyle("Texto", fontName="Helvetica", fontSize=10.5, leading=15, textColor=OSCURO, spaceAfter=8, alignment=TA_LEFT),
        "pie": ParagraphStyle("Fuente", fontName="Helvetica", fontSize=8.5, leading=11, textColor=GRIS, spaceBefore=5, spaceAfter=8),
    }
    paginas = []

    def p(texto, estilo="texto"):
        paginas.append(Paragraph(texto, estilos[estilo]))

    def cap(titulo):
        paginas.append(PageBreak())
        p(titulo, "cap")

    def tabla(filas, anchos):
        objetos = [[Paragraph(escape(str(celda)), estilos["pie"]) for celda in fila] for fila in filas]
        t = Table(objetos, colWidths=anchos, repeatRows=1, hAlign="LEFT")
        t.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), CLARO),
            ("LINEBELOW", (0, 0), (-1, 0), 1, VERDE),
            ("LINEBELOW", (0, 1), (-1, -1), 0.3, BORDE),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
            ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ]))
        paginas.extend((t, Spacer(1, 8)))

    p("MINERÍA DE DATOS · EQUIPO ROCKY", "sec")
    paginas.append(Spacer(1, 72))
    p("Acceso a Internet fijo y móvil en viviendas del departamento de La Paz en 2024", "titulo")
    p("Informe del proyecto | Censo de Población y Vivienda 2024", "sec")
    paginas.append(Spacer(1, 45))
    p("Resumen", "cap")
    p(f"El proyecto aplica CRISP-DM para caracterizar la conectividad digital en La Paz y orientar su diagnóstico territorial. De {entero(d['universo'])} viviendas del universo TIC, {decimal(d['acceso']['% Sí'])} % declaró algún acceso a Internet. La diferencia entre áreas urbanas y rurales fue de {decimal(d['brecha'])} puntos porcentuales. Se entrenaron modelos supervisados de clasificación por vivienda y regresión municipal, y se exploraron perfiles con K-Means. La priorización incorpora tanto la tasa como la cantidad de viviendas sin acceso y evalúa el tratamiento de las respuestas sin especificar. Los resultados respaldan decisiones de diagnóstico complementario, con límites propios de un corte censal.")
    p("Palabras clave: conectividad digital, vivienda, Censo 2024, CRISP-DM, K-Means.", "pie")

    cap("1. Planteamiento del problema")
    p("El acceso digital condiciona el uso de trámites, educación y servicios en línea. El porcentaje departamental puede ocultar diferencias entre áreas y municipios, por lo que un diagnóstico territorial debe distinguir la intensidad de la brecha y el número de viviendas afectadas.")
    p("Reto de aprendizaje basado en retos", "sec")
    p("<b>Idea general.</b> Conectividad digital en las viviendas de La Paz.<br/><b>Pregunta esencial.</b> ¿Dónde se concentra la falta de acceso y cómo se pueden comparar territorios de tamaños distintos?<br/><b>Reto.</b> Construir un diagnóstico reproducible que permita escoger casos para verificación territorial.")
    p("Pregunta general", "sec")
    p("¿Cómo se distribuye el acceso a Internet fijo y móvil de las viviendas del universo TIC en el departamento de La Paz en 2024 y qué patrones ayudan a orientar un diagnóstico municipal?")
    p("Objetivo general", "sec")
    p("Analizar el acceso declarado a Internet fijo y móvil mediante técnicas de minería de datos para identificar brechas y orientar la selección de municipios que requieren un diagnóstico de conectividad.")
    p("Objetivos específicos", "sec")
    tabla([
        ["Pregunta específica", "Objetivo"],
        ["¿Cómo varían las tasas entre áreas y municipios?", "Cuantificar las brechas, sus denominadores y la sensibilidad a respuestas sin especificar."],
        ["¿Qué desempeño logran los modelos supervisados?", "Evaluar la clasificación por vivienda y la regresión municipal con datos reservados y referencias comparables."],
        ["¿Qué municipios presentan perfiles similares?", "Agrupar municipios y evaluar la estabilidad frente al ajuste, los casos extremos y el escalado."],
    ], [191, 286])
    p("Justificación", "sec")
    p("El análisis aporta una lectura social y práctica de las diferencias territoriales. Su estructura metodológica facilita comprobar cálculos y comparar alternativas. La distinción entre nivel de acceso y volumen afectado ayuda a formular preguntas antes de decidir una intervención.")

    cap("2. Marco teórico y antecedentes")
    p("El INE publicó resultados nacionales sobre acceso de los hogares a Internet, incluidos cambios entre censos. Ese antecedente motiva el estudio y utiliza una unidad estadística distinta de las viviendas del universo TIC de este proyecto. A escala internacional, la UIT documenta diferencias urbano-rurales en el uso individual de Internet. Ambos antecedentes aportan contexto para un análisis territorial.")
    p("Definiciones operativas", "sec")
    p("<b>Universo TIC.</b> Viviendas particulares con personas presentes elegibles para las preguntas de acceso. <b>Algún Internet.</b> Respuesta afirmativa en el indicador censal combinado. <b>Brecha urbano-rural.</b> Diferencia entre tasas de acceso en puntos porcentuales. <b>Respuesta sin especificar.</b> Categoría censal que se informa por separado.")
    p("Técnicas de minería de datos", "sec")
    p("La regresión logística estima probabilidades de clasificación y el árbol de clasificación divide los registros con reglas sobre los predictores. El árbol de regresión estima una tasa municipal continua. K-Means agrupa municipios por distancias a centroides sobre tasas escaladas. La silueta evalúa separación y cohesión, y el índice Rand ajustado mide concordancia entre particiones.")

    cap("3. Metodología CRISP-DM")
    tabla([
        ["Fase", "Aplicación en el proyecto"],
        ["Comprensión del negocio", "Apoyar la identificación de municipios y áreas para diagnóstico. El éxito técnico exige tasas trazables y resultados que se puedan regenerar."],
        ["Comprensión de los datos", f"Explorar {entero(d['registros'])} registros de vivienda de La Paz. Examinar el diccionario, faltantes, atípicos, distribuciones y relaciones."],
        ["Preparación", "Filtrar el universo TIC, conservar las categorías Sí, No y Sin especificar, validar claves y agregar indicadores por área y municipio."],
        ["Modelado", "Ajustar regresión logística y árbol de clasificación por vivienda. Entrenar un árbol de regresión territorial y ajustar K-Means con tasas de Internet fijo y móvil."],
        ["Evaluación", "Comparar la clasificación en los mismos casos de prueba. Evaluar el árbol territorial en 18 municipios reservados frente al predictor de media. Revisar silueta, tamaños y sensibilidad de los perfiles."],
        ["Despliegue", "Servir resultados agregados mediante FastAPI y React. Documentar la fuente, las huellas de los archivos y los comandos de ejecución. Revisar los indicadores cuando existan datos comparables nuevos."],
    ], [121, 356])
    p("Tratamiento de las respuestas", "sec")
    p("La tasa principal conserva las respuestas sin especificar en el denominador del universo TIC. Para verificar cuánto influye esta decisión se vuelve a calcular la tasa municipal de no acceso entre las respuestas determinadas. Los casos fuera del universo se excluyen del indicador.")

    cap("4. Resultados exploratorios y supervisados")
    p(f"Las tasas de algún acceso fueron {decimal(d['urbano'])} % en área urbana y {decimal(d['rural'])} % en área rural. La diferencia fue de {decimal(d['brecha'])} puntos porcentuales. En el departamento, el universo TIC contiene {entero(d['acceso']['Sí'])} respuestas afirmativas y {entero(d['acceso']['Sin especificar'])} sin especificar.")
    tabla([["Clasificación", "ROC AUC", "F1"]] + [
        [fila["modelo"], decimal(fila["roc_auc"], 3), decimal(fila["f1"], 3)] for fila in d["clasificacion"]
    ], [275, 101, 101])
    p("Las métricas de ambos clasificadores son cercanas. El árbol obtuvo una ROC AUC ligeramente superior y la regresión logística un F1 ligeramente superior en los resultados publicados.")
    tabla([["Regresión municipal", "MAE (pp)", "RMSE (pp)"]] + [
        [fila["modelo"], decimal(fila["mae"]), decimal(fila["rmse"])] for fila in d["regresion"]
    ], [275, 101, 101])
    p("El árbol territorial redujo el error absoluto medio frente al predictor de media en los municipios reservados. La evaluación corresponde a una sola partición de 18 municipios. Los errores se interpretan en puntos porcentuales de acceso declarado.")
    p("Fuente: results/tablas/areas.csv y tablas de comparación en results/modelado/.", "pie")

    cap("5. Prioridades municipales")
    pr = d["prioridad"]
    p(f"El análisis comparó {pr['municipios']} municipios. Se calcularon brechas dentro de los {pr['municipios_con_ambas_areas']} con datos urbanos y rurales. Al usar respuestas determinadas, {pr['coincidencias_top_10']} municipios coincidieron entre ambos grupos de diez puestos iniciales y el cambio máximo fue de {pr['maximo_cambio_absoluto_puestos']} puestos.")
    paginas.append(imagen("priorizacion/tasa_y_cantidad.png", 477, 263))
    p("Figura 1. La escala vertical es logarítmica. Los casos resaltados representan criterios distintos de diagnóstico.", "pie")
    tabla([["Municipio", "Sin Internet", "Tasa", "Criterio"]] + [
        [fila["municipio"], entero(fila["algun_no"]), f"{decimal(fila['pct_sin_internet'])} %", fila["criterio"]]
        for fila in d["casos"]
    ], [135, 81, 58, 203])

    cap("6. Segmentación y estabilidad")
    k = d["kmeans"]
    p(f"El ajuste de referencia seleccionó k={k['referencia']['k']} (silueta {decimal(k['referencia']['silueta'], 3)}) y su menor grupo tuvo {k['referencia']['menor_grupo']} municipios. El ARI mínimo entre las semillas probadas fue {decimal(k['ari_minimo_entre_semillas'], 3)}. Al volver a ajustar con los 85 municipios y comparar al mismo k, el ARI fue {decimal(k['ari_sin_la_paz_y_el_alto_mismo_k'], 3)}. En la referencia esos 85 integraban un solo perfil; el reajuste los divide en dos.")
    paginas.append(imagen("estabilidad_kmeans/perfiles.png", 477, 255))
    p("Figura 2. Los colores identifican grupos dentro de cada panel. Los números de grupo corresponden a cada ajuste.", "pie")
    p(f"En la exploración de los 85 municipios se eligió k={k['interior']['k']} con silueta {decimal(k['interior']['silueta'], 3)} entre los ajustes que cumplen un mínimo de {k['minimo_municipios_por_perfil']} municipios por perfil. El ARI al cambiar a escalado robusto fue {decimal(k['escalados'][1]['ari_robusto_vs_estandar'], 3)} en ese escenario. Los perfiles orientan preguntas sobre las modalidades de acceso y dependen de las decisiones de preparación.")

    cap("7. Discusión, conclusiones y recomendaciones")
    p("La diferencia urbana y rural es compatible con el panorama general de brechas publicado por el INE y la UIT. Sus indicadores se refieren a hogares o personas, por lo que una comparación cuantitativa directa requeriría armonizar definiciones y denominadores.")
    p("Conclusiones", "sec")
    p("La conectividad presenta diferencias territoriales que quedan ocultas en el promedio departamental. La tasa de no acceso describe la intensidad local y el conteo permite estimar la escala del diagnóstico. El desempeño supervisado y los perfiles de K-Means aportan perspectivas adicionales, sujetas a los supuestos descritos.")
    p("Recomendaciones y límites", "sec")
    p("Combinar tasa y cantidad al seleccionar municipios para revisión. Validar las prioridades con datos independientes de infraestructura, disponibilidad, precio y calidad. Repetir la evaluación con particiones territoriales y nuevos datos comparables antes de usar modelos para una decisión operativa. El censo es transversal y la interpretación del análisis es descriptiva.")
    p("Referencias", "sec")
    p('Instituto Nacional de Estadística de Bolivia. (2025). <link href="https://anda.ine.gob.bo/index.php/catalog/132/related-materials" color="#006a61">Censo de Población y Vivienda 2024. Catálogo y recursos.</link><br/>Unión Internacional de Telecomunicaciones. (2024). <link href="https://www.itu.int/itu-d/reports/statistics/2024/11/10/ff24-internet-use-in-urban-and-rural-areas/" color="#006a61">Facts and Figures 2024. Internet use in urban and rural areas.</link><br/>Laurel Cossio, E. A. (2026). <link href="https://github.com/ealaurel/MINERIA_DATOS_2026_2" color="#006a61">Material de Minería de Datos.</link>')
    p("Anexo de trazabilidad", "sec")
    p("La matriz de preguntas y objetivos está en el capítulo 1. El README de la entrega vincula los notebooks, comandos y tablas que reproducen cada resultado. El prototipo se ejecuta desde frontend/ y backend/ con las instrucciones del README principal.")
    paginas.append(imagen(DOCS / "dashboard-demostracion.png", 477, 200))
    p("Figura 3. Dashboard local con resultados del Censo de Población y Vivienda 2024.", "pie")

    def pie(pagina, documento):
        pagina.setStrokeColor(BORDE)
        pagina.line(59, 51, 536, 51)
        pagina.setFont("Helvetica", 8)
        pagina.setFillColor(GRIS)
        pagina.drawString(59, 36, "Equipo Rocky  /  Conectividad digital en La Paz")
        pagina.drawRightString(536, 36, str(documento.page))

    simple = SimpleDocTemplate(
        str(ruta), title="Acceso a Internet fijo y móvil en viviendas de La Paz en 2024",
        author="Equipo Rocky", leftMargin=59, rightMargin=59, topMargin=55, bottomMargin=67,
    )
    simple.build(paginas, onFirstPage=pie, onLaterPages=pie)


def presentacion(d):
    ruta = DESTINO / "Presentacion_Final_Conectividad_La_Paz.pdf"
    lienzo = canvas.Canvas(str(ruta), pagesize=(960, 540))
    ancho, alto = 960, 540
    lienzo.setTitle("Conectividad digital en La Paz")
    lienzo.setAuthor("Equipo Rocky")

    def texto(valor, x, y, espacio, tam=21, negrita=False, color=OSCURO):
        estilo = ParagraphStyle(
            "Diapositiva", fontName="Helvetica-Bold" if negrita else "Helvetica",
            fontSize=tam, leading=tam * 1.17, textColor=color,
        )
        p = Paragraph(escape(valor), estilo)
        _, h = p.wrap(espacio, alto)
        p.drawOn(lienzo, x, y - h)

    def pagina(seccion, titulo):
        lienzo.setFillColor(colors.HexColor("#f9fcfb"))
        lienzo.rect(0, 0, ancho, alto, fill=1, stroke=0)
        texto(seccion, 57, 491, 850, 14, True, VERDE)
        texto(titulo, 57, 459, 850, 33, True)

    def terminar(fuente):
        lienzo.setStrokeColor(BORDE)
        lienzo.line(57, 52, 903, 52)
        texto(fuente, 57, 40, 790, 10, color=GRIS)
        texto(f"{lienzo.getPageNumber():02}", 880, 40, 36, 10, True, VERDE)
        lienzo.showPage()

    def caja(valor, etiqueta, x, y, w=270):
        lienzo.setFillColor(CLARO)
        lienzo.roundRect(x, y - 108, w, 108, 9, fill=1, stroke=0)
        texto(valor, x + 17, y - 13, w - 34, 32, True, VERDE)
        texto(etiqueta, x + 17, y - 62, w - 34, 15)

    def figura(ruta_figura, x, y, w, h):
        lector = ImageReader(str(SALIDAS / ruta_figura))
        lienzo.drawImage(lector, x, y, width=w, height=h, preserveAspectRatio=True, anchor="c", mask="auto")

    pagina("EQUIPO ROCKY · CENSO 2024", "Conectividad digital en La Paz")
    texto("¿Dónde conviene empezar a revisar la falta de acceso a Internet?", 57, 362, 805, 30)
    caja(f"{decimal(d['brecha'])} pp", "Brecha de acceso urbano-rural", 57, 249, 385)
    caja(f"{decimal(d['acceso']['% Sí'])} %", "Viviendas con algún Internet en el universo TIC", 463, 249, 420)
    terminar("Fuente: INE, Censo 2024 · results/resumen_eda.json y results/tablas/areas.csv")

    pagina("COMPRENSIÓN Y PREPARACIÓN", "Un mismo universo para comparar")
    caja(entero(d["registros"]), "Registros de vivienda en La Paz", 57, 355)
    caja(entero(d["universo"]), "Viviendas particulares con personas presentes", 345, 355)
    caja(entero(d["acceso"]["Sin especificar"]), "Respuestas sin especificar dentro del universo", 633, 355)
    texto("Tasa de acceso = respuestas Sí ÷ viviendas elegibles × 100", 57, 210, 840, 23, True)
    texto("La tasa principal conserva la categoría «Sin especificar» en el denominador. El análisis de sensibilidad recalcula el indicador entre respuestas determinadas.", 57, 163, 800, 21)
    terminar("Fuente: results/resumen_eda.json · Notebook EDA_Internet_LaPaz.ipynb")

    pagina("RESULTADOS · DEFENSA PROPUESTA PARA LIMBER", "La brecha urbano-rural fue de " + decimal(d["brecha"]) + " pp")
    for nombre, valor, y, color in (("Urbana", d["urbano"], 286, VERDE), ("Rural", d["rural"], 188, colors.HexColor("#779da1"))):
        texto(nombre, 57, y + 29, 135, 21, True)
        lienzo.setFillColor(CLARO)
        lienzo.roundRect(188, y, 618, 37, 5, fill=1, stroke=0)
        lienzo.setFillColor(color)
        lienzo.roundRect(188, y, 618 * valor / 100, 37, 5, fill=1, stroke=0)
        texto(f"{decimal(valor)} %", 823, y + 31, 100, 18, True)
    texto("Porcentaje de viviendas con algún Internet. Ambas barras comparten una escala de 0 a 100 %.", 57, 115, 850, 17)
    terminar("Fuente: results/tablas/areas.csv")

    pagina("RESULTADOS · DEFENSA PROPUESTA PARA CRISTOPHER", "El árbol territorial redujo el error medio")
    for fila, x, etiqueta in zip(d["regresion"], (57, 378), ("Predictor basado en la media", "Árbol de regresión municipal")):
        caja(f"{decimal(fila['mae'])} pp", etiqueta, x, 348, 300)
    filas = d["clasificacion"]
    texto(f"En clasificación por vivienda, la ROC AUC fue {decimal(filas[0]['roc_auc'], 3)} para logística y {decimal(filas[1]['roc_auc'], 3)} para el árbol.", 57, 207, 820, 22, True)
    texto("Para la regresión territorial se reservaron 18 municipios de prueba. El error se expresa en puntos porcentuales de acceso.", 57, 135, 850, 18)
    terminar("Fuente: results/modelado/comparacion_baseline_arbol_regresion.csv y comparacion_modelos_clasificacion.csv")

    k = d["kmeans"]
    pagina("RESULTADOS · DEFENSA PROPUESTA PARA ALEX QUISPE", "La segmentación de referencia separó dos municipios")
    perfil1, perfil2 = d["perfiles"]
    caja(perfil1["municipios"], "Municipios en el perfil de acceso fijo bajo", 57, 347, 345)
    caja(perfil2["municipios"], "La Paz y El Alto forman el otro perfil", 426, 347, 345)
    texto(f"Silueta media de referencia: {decimal(k['referencia']['silueta'], 3)}", 57, 202, 850, 22, True)
    texto("Cada municipio pesa igual. El ajuste usa tasas de Internet fijo y móvil estandarizadas.", 57, 146, 840, 19)
    terminar("Fuente: notebooks/H4_1_KMeans_Internet_LaPaz.ipynb y results/modelado/kmeans_perfiles.csv")

    pagina("RESULTADOS · DEFENSA PROPUESTA PARA GALILEA", "La prioridad cambia al comparar tasa y cantidad")
    figura("priorizacion/tasa_y_cantidad.png", 51, 78, 584, 333)
    a, b = d["casos"][:2]
    for fila, y in ((a, 354), (b, 259)):
        texto(fila["municipio"], 653, y, 230, 19, True)
        texto(f"{entero(fila['algun_no'])} viviendas · {decimal(fila['pct_sin_internet'])} %", 653, y - 29, 245, 17)
    texto(f"{d['prioridad']['coincidencias_top_10']} de los diez primeros se repiten al cambiar el denominador.", 653, 154, 235, 16)
    terminar("Fuente: results/priorizacion/ · Notebook H4_EDA_Priorizacion_Municipal.ipynb")

    pagina("RESULTADOS · DEFENSA PROPUESTA PARA VILLA", "Los perfiles cambian al separar La Paz y El Alto")
    figura("estabilidad_kmeans/perfiles.png", 52, 108, 858, 286)
    texto(f"En los 85 municipios: k={k['interior']['k']} y silueta {decimal(k['interior']['silueta'], 3)}. ARI al cambiar el escalado: {decimal(k['escalados'][1]['ari_robusto_vs_estandar'], 3)}.", 57, 97, 850, 15)
    terminar("Fuente: results/estabilidad_kmeans/ · Notebook H4_KMeans_Estabilidad_Municipal.ipynb")

    pagina("CONCLUSIONES Y DESPLIEGUE", "Qué decisiones respaldan los resultados")
    for n, titular, detalle in (
        (0, "Seleccionar municipios para diagnóstico", "Cruzar tasa y cantidad de viviendas sin acceso para distinguir necesidades relativas y volumen afectado."),
        (1, "Contrastar con datos de infraestructura", "Verificar disponibilidad, calidad y costo del servicio con fuentes adicionales."),
        (2, "Validar antes de usar los perfiles", "Revisar la sensibilidad del agrupamiento y probar el modelo territorial con otras particiones."),
    ):
        y = 369 - n * 94
        texto(titular, 57, y, 850, 22, True, VERDE)
        texto(detalle, 57, y - 31, 850, 18)
    terminar("Trazabilidad de tablas, código y fuentes en docs/README.md")
    lienzo.save()


if __name__ == "__main__":
    DESTINO.mkdir(parents=True, exist_ok=True)
    datos = datos_entrega()
    informe(datos)
    presentacion(datos)
