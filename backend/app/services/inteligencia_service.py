"""Lectura de agregados y escenarios sobre unidades municipio × área disjuntas."""

from collections import Counter, defaultdict
from decimal import ROUND_CEILING, Decimal
from functools import lru_cache
import json
from typing import Iterable

import pandas as pd

from app.schemas.inteligencia import Comparacion, Filtro
from app.services.dashboard_service import _csv, leer_kmeans
from app.services.data_service import DataService
from app.services.solucion_service import Conteos, _pipeline


AREAS = ("urbana", "rural")
ESTRATEGIAS = {
    "cantidad": "Mayor cantidad de viviendas desconectadas",
    "tasa": "Mayor porcentaje de viviendas desconectadas",
    "equipamiento": "Viviendas equipadas sin Internet",
    "rural": "Viviendas desconectadas del área rural",
    "personas": "Más residentes en viviendas desconectadas",
    "movil": "Mayor brecha móvil menos fijo",
}
REGLA_ASIGNACION = (
    "Cada estrategia agota primero el municipio de mayor prioridad. Se desempata por código censal ascendente. "
    "Dentro de cada municipio se empieza por el área con más viviendas elegibles y se desempata en favor de urbana. "
    "Los grupos municipio × área son disjuntos. Cada escenario parte de la misma línea de base."
)


class SeleccionInvalida(ValueError):
    """El filtro o la asignación excede la población admisible."""


def _suma(rows: Iterable[dict]) -> Counter:
    suma = Counter()
    for fila in rows:
        suma.update(fila["conteos"])
    return suma


def _tasa(n: int, d: int) -> float | None:
    return n * 100 / d if d else None


def _publico(counts: Counter) -> dict:
    dato = dict(counts)
    cohortes = {"personas_con": counts["con_personas_validas"],
                "personas_sin": counts["sin_personas_validas"], "personas_ind": counts["ind_personas_validas"],
                "sin_equipado_personas": counts["sin_equipado_personas_validas"]}
    for campo, validas in cohortes.items():
        if 0 < validas < 5:
            dato[campo] = None
    validas_sin = counts["sin_personas_validas"]
    dato["personas_por_vivienda_sin"] = counts["personas_sin"] / validas_sin if validas_sin >= 5 else None
    for nombre, numerador, denominador in (
        ("pct_algun", "algun_si", "universo"), ("pct_sin", "algun_no", "universo"),
        ("pct_ind", "algun_sin_especificar", "universo"), ("pct_fijo", "fijo_si", "universo"),
        ("pct_movil", "movil_si", "universo"), ("pct_equipado", "equipos_tic", "universo"),
        ("pct_sin_equipado", "sin_equipado", "algun_no"), ("pct_sin_equipado_tic", "sin_equipado", "universo"),
        ("pct_movil_sin_fijo", "movil_sin_fijo", "universo"), ("pct_sin_energia", "sin_energia_si", "algun_no"),
    ):
        dato[nombre] = _tasa(counts[numerador], counts[denominador])
    dato["brecha_movil_fijo"] = _tasa(counts["movil_si"] - counts["fijo_si"], counts["universo"])
    dato["pct_sin_determinadas"] = _tasa(counts["algun_no"], counts["algun_si"] + counts["algun_no"])
    return dato


@lru_cache(maxsize=4)
def _fuentes(service: DataService) -> dict:
    raiz = service.outputs_dir
    metadatos = json.loads((raiz / "inteligencia/metadatos.json").read_text(encoding="utf-8"))
    cruces = []
    claves = set()
    for fila in _csv(raiz / "inteligencia/municipio_area.csv"):
        municipio, area = fila.pop("municipio_codigo"), fila.pop("area")
        if (municipio, area) in claves or area not in AREAS:
            raise ValueError("Las unidades municipio-área deben ser únicas.")
        claves.add((municipio, area))
        cruces.append({"municipio": municipio, "provincia": municipio[:3], "area": area,
                       "conteos": {k: int(v) for k, v in fila.items()}})
    if not cruces or dict(_suma(cruces)) != metadatos["conteos_control"]:
        raise ValueError("El agregado territorial no coincide con sus conteos de control.")
    catalogo = {r["municipio_codigo"]: r for r in service.table("correspondencia_geografica")}
    if {m for m, _ in claves} != catalogo.keys():
        raise ValueError("Los códigos no coinciden con la correspondencia censal publicada.")
    interior = {r["municipio_codigo"]: int(r["grupo"]) for r in _csv(raiz / "estabilidad_kmeans/interior_municipios.csv")}
    return {"celdas": cruces, "catalogo": catalogo, "meta": metadatos, "kmeans": leer_kmeans(service), "interior": interior}


def _seleccion(fuente: dict, filtro: Filtro) -> list:
    catalogo = fuente["catalogo"]
    municipios = set(filtro.municipios)
    if not municipios <= catalogo.keys() or len(municipios) != len(filtro.municipios):
        raise SeleccionInvalida("Selecciona municipios censales válidos y sin repetir.")
    if filtro.provincia and filtro.provincia not in {c[:3] for c in catalogo}:
        raise SeleccionInvalida("La provincia seleccionada no existe en el catálogo de La Paz.")
    return [r for r in fuente["celdas"] if (not municipios or r["municipio"] in municipios)
            and (not filtro.provincia or r["provincia"] == filtro.provincia)]


def _desglose(filas: list) -> tuple[dict, float | None]:
    areas = {area: _suma(r for r in filas if r["area"] == area) for area in AREAS}
    u, r = areas.values()
    brecha = (u["algun_si"] / u["universo"] - r["algun_si"] / r["universo"]) * 100 if u["universo"] and r["universo"] else None
    return {a: _publico(v) for a, v in areas.items() if v}, brecha


@lru_cache(maxsize=32)
def panorama(service: DataService, nivel: str, area: str, provincia: str | None) -> dict:
    datos = _fuentes(service)
    catalogo, kmeans = datos["catalogo"], datos["kmeans"]
    provincias = {row["provincia_codigo"]: row["provincia"] for row in catalogo.values()}
    clusters = {m.municipio_codigo: m for m in kmeans.municipios}
    perfiles = {p.perfil: p for p in kmeans.perfiles}
    seleccion = _seleccion(datos, Filtro(provincia=provincia))
    grupos = defaultdict(list)
    for fila in seleccion:
        grupos[fila[nivel] if nivel != "departamento" else "02"].append(fila)
    filas = []
    for codigo, grupo in sorted(grupos.items()):
        muestra = [r for r in grupo if area == "ambas" or r["area"] == area]
        if not muestra:
            continue
        municipio = catalogo.get(codigo)
        cluster = clusters.get(codigo)
        desglose, brecha = _desglose(grupo)
        nombre = municipio["municipio"] if municipio else provincias.get(codigo, "La Paz" if codigo == "02" else codigo.capitalize())
        filas.append({"codigo": codigo, "nombre": nombre, "provincia": municipio["provincia"] if municipio else None,
                      "indicadores": _publico(_suma(muestra)), "areas": desglose, "brecha_urbano_rural": brecha,
                      "cluster": cluster.model_dump() if cluster else None,
                      "perfil": perfiles[cluster.perfil].model_dump() if cluster else None,
                      "grupo_interior": datos["interior"].get(codigo)})
    ranking = {}
    for campo in ("algun_no", "pct_sin", "pct_sin_determinadas", "personas_sin", "sin_equipado", "pct_sin_equipado", "brecha_movil_fijo"):
        orden = sorted((f for f in filas if f["indicadores"][campo] is not None),
                       key=lambda f: (-f["indicadores"][campo], f["codigo"]))
        ranking[campo] = {f["codigo"]: i for i, f in enumerate(orden, 1)}
    for fila in filas:
        fila["puestos"] = {campo: posiciones.get(fila["codigo"]) for campo, posiciones in ranking.items()}
    resumen = _publico(_suma(r for r in seleccion if area == "ambas" or r["area"] == area))
    departamento = _publico(_suma(r for r in datos["celdas"] if area == "ambas" or r["area"] == area))
    estabilidad = json.loads((service.outputs_dir / "estabilidad_kmeans/resumen.json").read_text(encoding="utf-8"))
    return {"filas": filas, "resumen": resumen, "departamento": departamento,
            "provincias": [{"codigo": k, "nombre": v} for k, v in sorted(provincias.items(), key=lambda x: x[1])],
            "metadatos": datos["meta"], "kmeans": {"n": kmeans.k_seleccionado, "variables": kmeans.variables,
                "silueta": kmeans.silueta_media, "perfiles": [p.model_dump() for p in kmeans.perfiles], "estabilidad": estabilidad}}


@lru_cache(maxsize=4)
def _datos_regresion(service: DataService) -> tuple:
    raiz = service.outputs_dir
    def leer(archivo):
        return {r["municipio_codigo"]: r for r in _csv(raiz / "modelado" / archivo)}
    return leer("dataset_regresion_municipal.csv"), leer("particion_arbol_regresion.csv"), leer("predicciones_arbol_regresion_test.csv")


@lru_cache(maxsize=95)
def municipio_modelo(service: DataService, codigo: str) -> dict:
    dataset, particion, prueba = _datos_regresion(service)
    if codigo not in dataset:
        raise KeyError(codigo)
    row = dataset[codigo]
    model = _pipeline(service.outputs_dir / "modelos/arbol_regresion.joblib")
    variables = {col: float(row[col]) if row[col] else float("nan") for col in model.feature_names_in_}
    x = pd.DataFrame([variables])
    transformado = model.named_steps["imputador"].transform(x)
    regresor = model.named_steps["modelo"]
    estructura = regresor.tree_
    hoja = int(regresor.apply(transformado)[0])
    nodo, ruta = 0, []
    while nodo != hoja:
        indice = estructura.feature[nodo]
        valor = float(transformado[0, indice])
        umbral = float(estructura.threshold[nodo])
        izquierda = valor <= umbral
        ruta.append({"nodo": nodo, "variable": model.feature_names_in_[indice], "valor": valor,
                     "umbral": umbral, "rama": "izquierda" if izquierda else "derecha"})
        nodo = int(estructura.children_left[nodo] if izquierda else estructura.children_right[nodo])
    estimado = float(model.predict(x)[0])
    if codigo in prueba and abs(float(prueba[codigo]["valor_predicho"]) - estimado) > 1e-8:
        raise ValueError("La inferencia municipal difiere del artefacto reservado de prueba.")
    observado = float(row["PORCENTAJE_ACCESO_INTERNET"])
    return {"observado": observado, "estimado": estimado, "residuo": observado - estimado,
            "particion": "prueba" if particion[codigo]["particion"] == "test" else "entrenamiento",
            "variante": "B", "ruta": ruta, "hoja": hoja,
            "variables": {col: None if pd.isna(val) else val for col, val in variables.items()}}


@lru_cache(maxsize=4)
def residuos(service: DataService) -> dict:
    dataset, _, _ = _datos_regresion(service)
    return {"municipios": [{"codigo": c, "nombre": row["municipio"],
                           **{k: v for k, v in municipio_modelo(service, c).items() if k in ("observado", "estimado", "residuo", "particion")}}
                          for c, row in dataset.items()]}


def _orden(seleccion: list, estrategia: str, equipadas: bool) -> tuple[list, str]:
    equipadas = equipadas or estrategia == "equipamiento"
    campo = "sin_equipado" if equipadas else "algun_no"
    por_municipio = defaultdict(list)
    for celda in seleccion:
        if estrategia != "rural" or celda["area"] == "rural":
            por_municipio[celda["municipio"]].append(celda)

    def puntuacion(codigo):
        suma = _suma(por_municipio[codigo])
        if estrategia == "tasa":
            return _tasa(suma[campo], suma["universo"]) or 0
        if estrategia == "personas":
            return suma["sin_equipado_personas" if equipadas else "personas_sin"]
        if estrategia == "movil":
            return _tasa(suma["movil_si"] - suma["fijo_si"], suma["universo"]) or 0
        return suma[campo]

    orden = [r for codigo in sorted(por_municipio, key=lambda c: (-puntuacion(c), c))
             for r in sorted(por_municipio[codigo], key=lambda r: (-r["conteos"][campo], r["area"] != "urbana"))
             if r["conteos"][campo] > 0]
    return orden, campo


def _conteos(c: Counter) -> Conteos:
    return Conteos(c["universo"], c["algun_si"], c["algun_no"], c["algun_sin_especificar"])


def comparar(service: DataService, entrada: Comparacion) -> dict:
    datos = _fuentes(service)
    geografia = _seleccion(datos, entrada)
    seleccion = [r for r in geografia if entrada.area == "ambas" or r["area"] == entrada.area]
    if not seleccion:
        raise SeleccionInvalida("La selección no tiene viviendas TIC en esa área.")
    ordenes = {e: _orden(seleccion, e, entrada.poblacion == "equipadas") for e in entrada.estrategias}
    limites = {e: sum(r["conteos"][campo] for r in orden) for e, (orden, campo) in ordenes.items()}
    limite = min(limites.values())
    if entrada.conexiones > limite:
        raise SeleccionInvalida(f"La comparación admite hasta {limite} conexiones iguales para todos los escenarios.")

    base_total = _suma(datos["celdas"])
    base_area = {a: _suma(r for r in datos["celdas"] if r["area"] == a) for a in AREAS}
    por_codigo = defaultdict(list)
    for fila in geografia:
        por_codigo[fila["municipio"]].append(fila)
    base_seleccion = _suma(seleccion)
    base = {"departamento": base_total, **base_area, "seleccion": base_seleccion}
    objetivo = None
    if entrada.objetivo:
        poblacion = base[entrada.objetivo.ambito]
        necesarias = int((Decimal(poblacion["universo"]) * entrada.objetivo.incremento_pp / 100).to_integral_value(rounding=ROUND_CEILING))
        objetivo = {"ambito": entrada.objetivo.ambito, "necesarias": necesarias, "incremento_pp": float(entrada.objetivo.incremento_pp)}
    escenarios = []
    for estrategia, (orden, campo) in ordenes.items():
        disponibles = limites[estrategia]
        equipado = campo == "sin_equipado"
        campo_personas = "sin_equipado_personas" if equipado else "personas_sin"
        campo_validas = "sin_equipado_personas_validas" if equipado else "sin_personas_validas"
        personas_validas = sum(c["conteos"][campo_validas] for c in orden)
        personas = sum(c["conteos"][campo_personas] for c in orden)
        suma_personas, personas_estimables = 0.0, True
        nuevas_area, nuevas_municipio = Counter(), Counter()
        asignaciones, faltan = [], entrada.conexiones
        for celda in orden:
            if not faltan:
                break
            c = celda["conteos"]
            elegibles = c[campo]
            nuevas = min(faltan, elegibles)
            faltan -= nuevas
            nuevas_area[celda["area"]] += nuevas
            nuevas_municipio[celda["municipio"]] += nuevas
            if c[campo_validas] == elegibles and elegibles >= 5:
                suma_personas += nuevas * c[campo_personas] / elegibles
            else:
                personas_estimables = False
            asignaciones.append({"codigo": celda["municipio"], "area": celda["area"], "nuevas": nuevas, "elegibles": elegibles})
        tasas = {a: _conteos(c).escenario(nuevas_area[a] if a in AREAS else entrada.conexiones) for a, c in base.items()}
        brecha = {fase: tasas["urbana"][f"tasa_{fase}"] - tasas["rural"][f"tasa_{fase}"] for fase in ("inicial", "propuesta")}
        municipios = [{"codigo": c, "nombre": datos["catalogo"][c]["municipio"], "nuevas": n,
                       **_conteos(_suma(por_codigo[c])).escenario(n)} for c, n in nuevas_municipio.items()]
        if objetivo:
            ambito = objetivo["ambito"]
            aplicadas = nuevas_area[ambito] if ambito in AREAS else entrada.conexiones
            cap_objetivo = sum(r["conteos"][campo] for r in orden if ambito not in AREAS or r["area"] == ambito)
            objetivo_estrategia = {**objetivo, "faltan": max(0, objetivo["necesarias"] - aplicadas),
                                 "factible": objetivo["necesarias"] <= cap_objetivo}
        else:
            objetivo_estrategia = None
        escenarios.append({"id": estrategia, "nombre": ESTRATEGIAS[estrategia], "elegibles": disponibles,
                           "personas_elegibles": personas if personas_validas == disponibles and disponibles >= 5 else None,
                           "personas_estimadas": round(suma_personas, 1) if personas_estimables else None,
                           "cobertura": _tasa(entrada.conexiones, disponibles), "nuevas": entrada.conexiones,
                           "tasas": tasas, "brecha": brecha, "asignaciones": asignaciones, "municipios": municipios,
                           "areas": dict(nuevas_area), "objetivo": objetivo_estrategia})
    return {"escenarios": escenarios, "limite_comun": limite, "capacidades": limites, "regla": REGLA_ASIGNACION,
            "poblacion": entrada.poblacion, "area": entrada.area, "universo_elegido": base_seleccion["universo"]}
