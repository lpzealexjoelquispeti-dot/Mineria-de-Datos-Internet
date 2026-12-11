"""Cruza equipamiento, acceso y personas del mismo registro del CPV 2024.

Ejecutar desde la raíz: python -m src.inteligencia_territorial
"""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

import pandas as pd

from src.census_sources import SOURCE_NAMES, verificar_fuentes_censo
from src.pipeline import inspect_csv, read_dictionary


GEOGRAFIA = ["municipio_codigo", "area"]
MODALIDADES = {"algun": "v19e_f", "fijo": "v19e_inetfijo", "movil": "v19f_inetmovil"}
VARIABLES = ["idep", "iprov", "imun", "i00", "urbrur", "v01_tipoviv", "v02_condocup",
             "v09_energia", "v19c_compu", "v19d_celular", *MODALIDADES.values(), "tot_pers"]
ESTADOS = {"si": "1", "no": "2", "sin_especificar": "9"}
EQUIPOS_DISJUNTOS = ("ambos", "solo_celular", "solo_computadora", "ninguno", "uno_otro_indeterminado", "sin_si_indeterminado")
FICHA_INE = "https://anda.ine.gob.bo/index.php/catalog/132/data-dictionary/F10"


def agregar_bloque(filas: pd.DataFrame) -> tuple[pd.DataFrame, Counter]:
    """Cada indicador se deriva antes de agrupar, incluso los cruces no excluyentes."""
    provincia = filas["idep"].str.lstrip("0") + filas["iprov"]
    area = filas["urbrur"].map({"1": "urbana", "2": "rural"})
    if area.isna().any():
        raise ValueError("Código urbano/rural fuera del diccionario en universo TIC")
    columnas = {"municipio_codigo": provincia + filas["imun"], "area": area, "universo": 1}
    calidad = Counter()
    for nombre, variable in MODALIDADES.items():
        if not filas[variable].isin(ESTADOS.values()).all():
            raise ValueError(f"{variable} contiene códigos no conciliables con el EDA histórico")
        columnas.update({f"{nombre}_{estado}": filas[variable].eq(codigo) for estado, codigo in ESTADOS.items()})
    con_internet, desconectada = columnas["algun_si"], columnas["algun_no"]

    personas = pd.to_numeric(filas["tot_pers"], errors="coerce")
    valida = personas.between(1, 9999) & personas.mod(1).eq(0)
    calidad.update({"tot_pers_vacio": int(filas["tot_pers"].eq("").sum()),
                    "tot_pers_cero": int(personas.eq(0).sum()),
                    "tot_pers_otro_invalido": int((~valida & filas["tot_pers"].ne("") & personas.ne(0)).sum())})
    suma = personas.where(valida, 0).astype("int64")
    columnas.update(personas_validas=valida, personas_con=suma.where(con_internet, 0),
                    personas_sin=suma.where(desconectada, 0), personas_ind=suma.where(columnas["algun_sin_especificar"], 0),
                    con_personas_validas=con_internet & valida, sin_personas_validas=desconectada & valida,
                    ind_personas_validas=columnas["algun_sin_especificar"] & valida)

    celular, compu = filas["v19d_celular"], filas["v19c_compu"]
    if any((v.ne("") & ~v.isin(ESTADOS.values())).any() for v in (celular, compu)):
        raise ValueError("Código de equipamiento fuera del diccionario")
    tiene_cel, tiene_compu = celular.eq("1"), compu.eq("1")
    no_cel, no_compu = celular.eq("2"), compu.eq("2")
    equipado = tiene_cel | tiene_compu
    ind_cel, ind_compu = ~(tiene_cel | no_cel), ~(tiene_compu | no_compu)
    categorias = dict(ambos=tiene_cel & tiene_compu, solo_celular=tiene_cel & no_compu,
                      solo_computadora=no_cel & tiene_compu, ninguno=no_cel & no_compu,
                      uno_otro_indeterminado=(tiene_cel & ind_compu) | (tiene_compu & ind_cel),
                      sin_si_indeterminado=~equipado & (ind_cel | ind_compu))
    columnas.update({f"sin_{k}": v & desconectada for k, v in categorias.items()})

    fuente = filas["v09_energia"]
    energia = fuente.isin(["1", "2", "3", "4"])
    sin_energia = fuente.eq("5")
    if (fuente.ne("") & ~energia & ~sin_energia).any():
        raise ValueError("Código de energía fuera del diccionario")
    elegible = equipado & desconectada
    columnas.update(celular_tic=tiene_cel, computadora_tic=tiene_compu, equipos_tic=equipado,
                    sin_celular=tiene_cel & desconectada, sin_computadora=tiene_compu & desconectada,
                    sin_celular_ind=ind_cel & desconectada, sin_computadora_ind=ind_compu & desconectada,
                    sin_equipado=elegible, sin_equipado_personas=suma.where(elegible, 0),
                    sin_equipado_personas_validas=elegible & valida,
                    sin_energia_si=energia & desconectada, sin_energia_no=sin_energia & desconectada,
                    sin_energia_ind=~(energia | sin_energia) & desconectada,
                    sin_equipado_energia=elegible & energia,
                    movil_sin_fijo=columnas["movil_si"] & columnas["fijo_no"],
                    movil_fijo=columnas["movil_si"] & columnas["fijo_si"],
                    movil_fijo_ind=columnas["movil_si"] & columnas["fijo_sin_especificar"],
                    fijo_sin_movil=columnas["fijo_si"] & columnas["movil_no"])
    datos = pd.DataFrame(columnas, index=filas.index)
    return datos.groupby(GEOGRAFIA, observed=True).sum().astype("int64"), calidad


def conciliar(datos: pd.DataFrame, raiz: Path) -> None:
    publicado = pd.read_csv(raiz / "results/tablas/municipios_area.csv", dtype={"municipio_codigo": "string"})
    publicado["area"] = publicado["area_label"].str.lower()
    base = ["universo", *(f"{modalidad}_{estado}" for modalidad in MODALIDADES for estado in ESTADOS)]
    pd.testing.assert_frame_equal(datos[base].sort_index(), publicado.set_index(GEOGRAFIA)[base].sort_index(),
                                  check_index_type=False)
    if not (datos[[f"sin_{c}" for c in EQUIPOS_DISJUNTOS]].sum(axis=1) == datos["algun_no"]).all():
        raise ValueError("La partición de equipos no suma el total de viviendas desconectadas")
    if not (datos[[f"sin_{c}" for c in EQUIPOS_DISJUNTOS[:3] + ("uno_otro_indeterminado",)]].sum(axis=1)
            == datos["sin_equipado"]).all():
        raise ValueError("Los conjuntos equipados no concuerdan")


def generar(raiz: Path) -> dict:
    fuentes = verificar_fuentes_censo(raiz, guardar=False)
    carpeta = raiz / "data/originales"
    vivienda, diccionario = (carpeta / n for n in SOURCE_NAMES)
    catalogo = read_dictionary(diccionario)
    dep = next(clave.zfill(2) for clave, nombre in catalogo["dep_res_cod"]["categorias"].items() if nombre == "La Paz")
    estructura = inspect_csv(vivienda)
    acumulados, calidad, ids = [], Counter(), set()
    for bloque in pd.read_csv(vivienda, sep=estructura["separator"], encoding="utf-8-sig", usecols=VARIABLES,
                              dtype="string", keep_default_na=False, chunksize=200_000):
        filas = bloque.loc[bloque["idep"].eq(dep) & bloque["v01_tipoviv"].isin(list("123456")) & bloque["v02_condocup"].isin(["0", "1"])]
        if filas.empty:
            continue
        identificadores = set(filas["i00"])
        if "" in identificadores or len(identificadores) != len(filas) or not ids.isdisjoint(identificadores):
            raise ValueError("Se detectó un identificador de vivienda vacío o repetido en La Paz TIC")
        ids.update(identificadores)
        agregado, revision = agregar_bloque(filas)
        acumulados.append(agregado)
        calidad.update(revision)

    datos = pd.concat(acumulados).groupby(level=GEOGRAFIA).sum().sort_index()
    municipios = datos.index.get_level_values("municipio_codigo").unique()
    if not set(municipios).issubset(catalogo["mun_res_cod"]["categorias"]) or not {c[:3] for c in municipios} <= set(catalogo["prov_res_cod"]["categorias"]):
        raise ValueError("Los códigos no corresponden a los catálogos del diccionario oficial")
    conciliar(datos, raiz)
    metadatos = {
        "fuentes": fuentes, "catalogo": FICHA_INE, "script": "python -m src.inteligencia_territorial",
        "variables": [v for v in VARIABLES if v != "i00"], "territorios": ["departamento", "provincia", "municipio", "área urbana/rural"],
        "geografia": "IDEP, IPROV e IMUN identifican el territorio. URBRUR distingue área urbana/rural. ANDA define I00 como número de vivienda; el CSV público no enlaza localidad o comunidad.",
        "regla_tic": "Tipo particular 1–6 y ocupación 0 o 1; mismos registros del EDA.",
        "tot_pers": "Total de personas censadas en la vivienda. Válidos en TIC: enteros de 1 a 9.999. Cero es incoherente con la ocupación; el denominador del promedio incluye solo viviendas con un conteo válido.",
        "equipado": "Algún Sí en v19c_compu o v19d_celular; un Sí confirmado basta con independencia del otro campo.",
        "energia": "Código 1, 2, 3 o 4: fuente eléctrica declarada; 5: no tiene; vacío: indeterminado.",
        "cruces": "No confirmado de Internet: v19e_f=2. Celular, computadora y energía son cruces del mismo registro; los cruces simples admiten solapamiento. Los seis grupos de equipamiento son excluyentes.",
        "privacidad": "Sin identificadores, viviendas individuales ni coordenadas. Se publica hasta municipio × área. Se comprueba un mínimo de cinco viviendas TIC por unidad y se detiene la publicación si una suma de personas se basa en 1–4 viviendas válidas.",
        "calidad": dict(calidad), "municipios": len(municipios), "provincias": len({c[:3] for c in municipios}),
        "celdas_municipio_area": len(datos), "minimo_universo_municipio_area": int(datos["universo"].min()),
        "conteos_control": {k: int(v) for k, v in datos.sum().items()},
    }
    if metadatos["minimo_universo_municipio_area"] < 5:
        raise ValueError("Una unidad municipal-área requiere protección adicional antes de publicarse")
    cohortes = ["con_personas_validas", "sin_personas_validas", "ind_personas_validas", "sin_equipado_personas_validas"]
    if datos[cohortes].apply(lambda c: c.between(1, 4)).any().any():
        raise ValueError("Un subgrupo de residentes requiere protección adicional antes de publicarse")
    salida = raiz / "results/inteligencia"
    salida.mkdir(exist_ok=True)
    datos.to_csv(salida / "municipio_area.csv", encoding="utf-8", lineterminator="\n")
    (salida / "metadatos.json").write_text(json.dumps(metadatos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return metadatos


if __name__ == "__main__":
    resultado = generar(Path(__file__).resolve().parents[1])
    print(json.dumps(resultado["conteos_control"], indent=2))
