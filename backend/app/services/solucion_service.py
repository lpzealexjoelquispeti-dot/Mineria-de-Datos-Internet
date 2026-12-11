"""Inferencia de los pipelines publicados, prioridades EDA y escenarios TIC."""

import json
from collections import defaultdict
from dataclasses import dataclass
from decimal import ROUND_CEILING, Decimal
from functools import lru_cache
from pathlib import Path

import pandas as pd
from joblib import load

from app.schemas.solucion import Escenario, Vivienda
from app.services.dashboard_service import _csv, leer_kmeans
from app.services.data_service import DataService


PREGUNTAS = {
    "urbrur": "¿En qué área se encuentra la vivienda?",
    "v01_tipoviv": "¿Cuál es el tipo de vivienda?",
    "v09_energia": "¿De dónde proviene la energía eléctrica?",
    "v19c_compu": "¿El hogar tiene computadora, laptop o tablet?",
    "v19d_celular": "¿El hogar tiene teléfono celular?",
    "v13_habitac": "¿Cuántas habitaciones ocupan, sin contar baño ni cocina?",
    "tot_pers": "¿Cuántas personas viven en la vivienda?",
}


@lru_cache(maxsize=4)
def opciones_vivienda(service: DataService) -> dict:
    diccionario = {row["variable"]: row for row in service.table("diccionario_utilizado")}
    preguntas = {}
    for variable, pregunta in PREGUNTAS.items():
        opciones = []
        if variable != "tot_pers":
            for categoria in diccionario[variable]["codigos_o_rango"].split("; "):
                codigo, etiqueta = categoria.split(": ", 1)
                if variable != "v01_tipoviv" or int(codigo) <= 6:
                    opciones.append({"codigo": int(codigo), "etiqueta": etiqueta})
        preguntas[variable] = {"pregunta": pregunta, "opciones": opciones}
    return preguntas


@lru_cache(maxsize=8)
def _pipeline(path: Path):
    return load(path)


def predecir(service: DataService, vivienda: Vivienda) -> dict:
    datos = vivienda.model_dump()
    # Mismo contrato que seleccionar_variables en el entrenamiento.
    for campo in ("urbrur", "v01_tipoviv", "v09_energia", "v19c_compu", "v19d_celular"):
        datos[campo] = (float("nan") if campo in ("v19c_compu", "v19d_celular") and datos[campo] == 9
                       else str(datos[campo]))
    filas = pd.DataFrame([datos])
    modelos = service.outputs_dir / "modelos"
    logistica = _pipeline(modelos / "regresion_logistica.joblib")
    arbol = _pipeline(modelos / "arbol_clasificacion.joblib")
    metricas_logistica = service.logistic_summary()
    metricas_arbol = service.decision_tree_summary()
    log = _clasificar(logistica, filas, metricas_logistica["umbral_principal"])
    tree = _clasificar(arbol, filas, metricas_arbol["seleccion_umbral_roc"]["umbral"])
    ruta, hoja = _ruta_arbol(arbol, filas, opciones_vivienda(service))
    calibracion = json.loads((service.outputs_dir / "solucion" / "calibracion.json").read_text(encoding="utf-8"))
    return {
        "logistica": {**log, **_logit_local(logistica, filas, opciones_vivienda(service))},
        "arbol": {**tree, "umbral_estandar": metricas_arbol["umbral_estandar"], "ruta": ruta, "hoja": hoja},
        "discrepan": log["clasificacion"] != tree["clasificacion"],
        "importancia_global": [
            {"variable": row["variable_original"], "importancia": float(row["importancia"])}
            for row in _csv(service.outputs_dir / "modelado" / "importancia_variables_arbol_agregada.csv")
        ],
        "calibracion": calibracion,
    }


def _clasificar(pipeline, filas, umbral: float) -> dict:
    probabilidades = dict(zip(pipeline.classes_, pipeline.predict_proba(filas)[0], strict=True))
    acceso = float(probabilidades[1])
    return {"acceso": acceso, "sin_acceso": float(probabilidades[0]), "umbral": umbral,
            "clasificacion": "acceso" if acceso >= umbral else "sin_acceso"}


def _logit_local(pipeline, filas: pd.DataFrame, preguntas: dict) -> dict:
    pre = pipeline.named_steps["preprocesador"]
    modelo = pipeline.named_steps["modelo"]
    x = pre.transform(filas)
    terminos = defaultdict(list)
    for i, (nombre, coeficiente) in enumerate(zip(pre.get_feature_names_out(), modelo.coef_[0], strict=True)):
        tipo, termino = nombre.split("__", 1)
        variable, codigo = termino.rsplit("_", 1) if tipo == "categoricas" else (termino, None)
        valor = float(x[0, i])
        if codigo is None or valor != 0:
            terminos[variable].append({"codigo": codigo, "coeficiente": float(coeficiente), "valor": valor,
                                       "logit": valor * float(coeficiente)})
    categoricas = pre.named_transformers_["categoricas"]
    encoder = categoricas.named_steps["one_hot"]
    columnas = list(categoricas.feature_names_in_)
    referencias = {v: str(c[i]) for v, c, i in zip(columnas, encoder.categories_, encoder.drop_idx_, strict=True)}
    evaluados = dict(zip(columnas, categoricas.named_steps["imputador"].transform(filas[columnas])[0], strict=True))
    resultados = []
    for variable in filas:
        def etiqueta(codigo):
            return next((c["etiqueta"] for c in preguntas[variable]["opciones"] if str(c["codigo"]) == str(codigo)), str(codigo))

        activa = terminos[variable]
        resultados.append({"variable": variable, "logit": sum(t["logit"] for t in activa),
                           "coeficiente": activa[0]["coeficiente"] if activa else None,
                           "valor_modelo": etiqueta(evaluados[variable]) if variable in referencias else activa[0]["valor"],
                           "referencia": etiqueta(referencias[variable]) if variable in referencias else None,
                           "imputado": bool(pd.isna(filas.at[0, variable]))})
    return {"intercepto": float(modelo.intercept_[0]), "logit": float(pipeline.decision_function(filas)[0]),
            "contribuciones": resultados}


def _ruta_arbol(pipeline, filas, preguntas: dict) -> tuple[list[dict], dict]:
    preprocesador = pipeline.named_steps["preprocesador"]
    matriz = preprocesador.transform(filas)
    modelo = pipeline.named_steps["modelo"]
    arbol = modelo.tree_
    variables = preprocesador.get_feature_names_out()
    ruta = []
    hoja = int(modelo.apply(matriz)[0])
    nodo = 0
    while nodo != hoja:
        indice = arbol.feature[nodo]
        tipo, termino = variables[indice].split("__", 1)
        valor = float(matriz[0, indice])
        umbral = float(arbol.threshold[nodo])
        izquierda = valor <= umbral
        if tipo == "categoricas":
            variable, codigo = termino.rsplit("_", 1)
            etiqueta = next(item["etiqueta"] for item in preguntas[variable]["opciones"] if str(item["codigo"]) == codigo)
        else:
            variable, codigo, etiqueta = termino, None, None
        siguiente = int(arbol.children_left[nodo] if izquierda else arbol.children_right[nodo])
        ruta.append({"nodo": nodo, "variable": variable, "categoria": etiqueta, "codigo": codigo,
                     "valor": valor, "umbral": umbral, "operador": "≤" if izquierda else ">",
                     "rama": "izquierda" if izquierda else "derecha", "siguiente": siguiente,
                     "imputado": bool(pd.isna(filas.at[0, variable]))})
        nodo = siguiente
    return ruta, {"nodo": hoja, "viviendas_entrenamiento": int(arbol.n_node_samples[hoja])}


@dataclass(frozen=True)
class Conteos:
    universo: int = 0
    acceso: int = 0
    sin_acceso: int = 0
    sin_especificar: int = 0

    @classmethod
    def desde_fila(cls, fila: dict):
        conteos = cls(*(int(fila[clave]) for clave in ("universo", "algun_si", "algun_no", "algun_sin_especificar")))
        if conteos.universo != conteos.acceso + conteos.sin_acceso + conteos.sin_especificar:
            raise ValueError("Los conteos del universo TIC no concuerdan.")
        return conteos

    def __add__(self, otro):
        return Conteos(self.universo + otro.universo, self.acceso + otro.acceso,
                       self.sin_acceso + otro.sin_acceso, self.sin_especificar + otro.sin_especificar)

    def escenario(self, nuevas: int) -> dict:
        factor = 100 / self.universo if self.universo else None
        return {"universo": self.universo, "acceso_inicial": self.acceso, "acceso_propuesto": self.acceso + nuevas,
                "sin_acceso_inicial": self.sin_acceso, "pendientes": self.sin_acceso - nuevas,
                "sin_especificar": self.sin_especificar,
                "tasa_inicial": self.acceso * factor if factor else None,
                "tasa_propuesta": (self.acceso + nuevas) * factor if factor else None,
                "variacion_pp": nuevas * factor if factor else None}


@lru_cache(maxsize=4)
def territorio(service: DataService) -> dict:
    raiz = service.outputs_dir
    ranking = {r["municipio_codigo"]: r for r in _csv(raiz / "priorizacion" / "ranking.csv")}
    kmeans = leer_kmeans(service)
    clusters = {m.municipio_codigo: m.perfil for m in kmeans.municipios}
    perfiles = {p.perfil: p for p in kmeans.perfiles}
    interior = {r["municipio_codigo"]: int(r["grupo"]) for r in _csv(raiz / "estabilidad_kmeans" / "interior_municipios.csv")}
    territoriales = {r["municipio_codigo"]: r for r in _csv(raiz / "modelado" / "dataset_regresion_municipal.csv")}
    predicciones = {r["municipio_codigo"]: r for r in _csv(raiz / "modelado" / "predicciones_arbol_regresion_test.csv")}
    municipios = []
    for row in service.table("municipios"):
        codigo = row["municipio_codigo"]
        orden, caracteristicas, perfil = ranking[codigo], territoriales[codigo], perfiles[clusters[codigo]]
        pred = predicciones.get(codigo)
        municipios.append({
            "codigo": codigo, "nombre": row["municipio"],
            **{k: float(row[k]) for k in ("pct_algun", "pct_fijo", "pct_movil", "pct_sin_internet", "pct_sin_especificar")},
            **{k: int(row[k]) for k in ("universo", "algun_no", "algun_sin_especificar")},
            **{k: int(orden[k]) for k in ("puesto_por_tasa", "puesto_por_cantidad", "puesto_entre_determinadas")},
            **{k: float(caracteristicas[k]) for k in ("pct_urbano", "pct_con_energia", "pct_computadora", "pct_celular")},
            "cluster": perfil.perfil, "perfil": perfil.model_dump(), "grupo_interior": interior.get(codigo),
            "estimacion_prueba": float(pred["valor_predicho"]) if pred else None,
        })
    return {"municipios": municipios}


@lru_cache(maxsize=4)
def _conteos_territoriales(service: DataService) -> tuple[dict, dict]:
    areas = {r["area_label"].lower(): Conteos.desde_fila(r) for r in service.table("areas")}
    municipios_area = {(r["municipio_codigo"], r["area_label"].lower()): Conteos.desde_fila(r)
                       for r in service.table("municipios_area")}
    for area, conteos in areas.items():
        if sum((v for (_, a), v in municipios_area.items() if a == area), Conteos()) != conteos:
            raise ValueError("Los agregados por municipio y área no concuerdan.")
    return areas, municipios_area


def simular_impacto(service: DataService, entrada: Escenario) -> dict:
    areas, municipios_area = _conteos_territoriales(service)
    codigos = set(entrada.municipios)
    if len(codigos) != len(entrada.municipios) or not codigos <= {codigo for codigo, _ in municipios_area}:
        raise ValueError("Selecciona municipios válidos y sin repetir.")
    seleccion = {area: Conteos() for area in areas}
    for area, conteos in areas.items():
        if entrada.area in ("ambas", area):
            seleccion[area] = sum((municipios_area.get((codigo, area), Conteos()) for codigo in codigos), Conteos()) if codigos else conteos
    nuevas = {"urbana": entrada.nuevas_urbanas, "rural": entrada.nuevas_rurales}
    for area, cantidad in nuevas.items():
        if cantidad > seleccion[area].sin_acceso:
            raise ValueError(f"Área {area}: solo hay {seleccion[area].sin_acceso} viviendas confirmadas sin Internet en la selección.")

    inicial = {**areas, "departamento": sum(areas.values(), Conteos()), "seleccion": sum(seleccion.values(), Conteos())}
    total = sum(nuevas.values())
    tasas = {a: valores.escenario(nuevas.get(a, total)) for a, valores in inicial.items()}
    urbana, rural = tasas["urbana"], tasas["rural"]
    brecha = {fase: urbana[f"tasa_{fase}"] - rural[f"tasa_{fase}"] for fase in ("inicial", "propuesta")}
    brecha["variacion_pp"] = brecha["propuesta"] - brecha["inicial"]
    objetivo = None
    if entrada.objetivo:
        ambito = entrada.objetivo.ambito
        base = inicial[ambito]
        if not base.universo:
            raise ValueError("El objetivo necesita un universo TIC con viviendas.")
        necesarias = int((entrada.objetivo.incremento_pp * base.universo / 100).to_integral_value(rounding=ROUND_CEILING))
        elegibles = seleccion[ambito].sin_acceso if ambito in seleccion else inicial["seleccion"].sin_acceso
        aplicadas = nuevas.get(ambito, total)
        objetivo = {"ambito": ambito, "incremento_pp": float(entrada.objetivo.incremento_pp), "necesarias": necesarias,
                    "faltan": max(0, necesarias - aplicadas), "factible": necesarias <= elegibles,
                    "disponibles": elegibles, "tasa_objetivo": (base.acceso * 100 / base.universo) + float(entrada.objetivo.incremento_pp)}
    return {"tasas": tasas, "brecha": brecha, "objetivo": objetivo,
            "disponibles": {area: c.sin_acceso for area, c in seleccion.items()}}
