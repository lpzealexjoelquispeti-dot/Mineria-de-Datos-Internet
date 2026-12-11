import { useCallback, useState } from "react";
import { ArrowRight, ChartNoAxesCombined, Database, House, ListFilter, Map, MapPin, Smartphone, UsersRound, Wifi } from "lucide-react";

import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import type { Area, Estrategia, FilaTerritorial, Nivel, Panorama } from "../types/inteligencia";
import { AwaitData, DataTable, Evidence, ViewTitle, decimal } from "./AnalysisUI";
import { DispersionEquipos, EquiposApilados, MapaMunicipal, ModalidadesAgrupadas, RankedRows, numero, puntos, tasa } from "./IntelligenceCharts";

const criterios = {
  algun_no: { nombre: "Viviendas sin Internet", unidad: "n", estrategia: "cantidad" },
  pct_sin: { nombre: "Porcentaje de viviendas sin Internet", unidad: "%", estrategia: "tasa" },
  pct_sin_determinadas: { nombre: "Porcentaje sin Internet entre respuestas determinadas", unidad: "%" },
  personas_sin: { nombre: "Personas en viviendas sin Internet", unidad: "n", estrategia: "personas" },
  sin_equipado: { nombre: "Viviendas equipadas sin Internet", unidad: "n", estrategia: "equipamiento" },
  pct_sin_equipado: { nombre: "Porcentaje equipado entre viviendas sin Internet", unidad: "%", estrategia: "equipamiento" },
  universo: { nombre: "Universo TIC", unidad: "n" },
  algun_si: { nombre: "Viviendas con algún acceso", unidad: "n" },
  fijo_si: { nombre: "Viviendas con Internet fijo", unidad: "n" },
  movil_si: { nombre: "Viviendas con Internet móvil", unidad: "n" },
  algun_sin_especificar: { nombre: "Respuestas sin especificar", unidad: "n" },
  brecha_movil_fijo: { nombre: "Brecha móvil menos fijo", unidad: "pp", estrategia: "movil" },
  brecha_urbano_rural: { nombre: "Brecha urbano-rural", unidad: "pp", estrategia: "rural" },
  movil_sin_fijo: { nombre: "Móvil con fijo negado", unidad: "n", estrategia: "movil" },
  cluster: { nombre: "Perfil de K-Means", unidad: "n" },
} satisfies Record<string, { nombre: string; unidad: "n" | "%" | "pp"; estrategia?: Estrategia }>;
type Criterio = keyof typeof criterios;
type Vista = "ranking" | "mapa" | "dispersion";
type Modo = "necesidad" | "demanda" | "planificacion";
type Preferencias = { criterio: Criterio; vista: Vista; ascendente: boolean; seleccion: string; grupo: string };

const titulos = { necesidad: "Inteligencia territorial", demanda: "Potencial de inclusión digital", planificacion: "Planificación de conectividad" };
const descripciones = {
  necesidad: "Compara la desconexión de viviendas y sus residentes por municipio, provincia o área.",
  demanda: "Cruza el acceso declarado con los dispositivos y la energía registrados en la misma vivienda.",
  planificacion: "Elige qué quieres priorizar, revisa la evidencia territorial y lleva la selección a un escenario de intervención.",
};
const objetivos: { clave: Criterio; etiqueta: string }[] = [
  { clave: "algun_no", etiqueta: "Conectar más viviendas" }, { clave: "personas_sin", etiqueta: "Alcanzar a más habitantes" },
  { clave: "pct_sin", etiqueta: "Atender la mayor tasa de desconexión" }, { clave: "sin_equipado", etiqueta: "Conectar viviendas equipadas" },
  { clave: "brecha_urbano_rural", etiqueta: "Reducir la brecha urbano-rural" }, { clave: "brecha_movil_fijo", etiqueta: "Evaluar la dependencia móvil" },
  { clave: "cluster", etiqueta: "Comparar perfiles de K-Means" },
];
const formatear = { n: numero, "%": tasa, pp: puntos };
const variableMunicipal: Record<string, string> = { pct_urbano: "Área urbana (%)", pct_con_energia: "Con energía (%)",
  pct_computadora: "Con computadora (%)", pct_celular: "Con celular (%)", pct_3_o_mas_habitaciones: "Tres o más habitaciones (%)", promedio_personas: "Personas por vivienda" };

export function TerritorialIntelligence({ modo = "necesidad" }: { modo?: Modo }) {
  const [nivel, setNivel] = useState<Nivel>("municipio");
  const [area, setArea] = useState<Area>("ambas");
  const [provincia, setProvincia] = useState("");
  const [preferencias, setPreferencias] = useState<Preferencias>({ criterio: modo === "demanda" ? "sin_equipado" : "algun_no",
    vista: modo === "demanda" ? "dispersion" : "ranking", ascendente: false, seleccion: "", grupo: "" });
  const actualizar = (cambio: Partial<Preferencias>) => setPreferencias((actual) => ({ ...actual, ...cambio }));
  const [datosBase] = useState(() => () => api.inteligencia("municipio", "ambas"));
  const base = useResource(datosBase);
  const recurso = useResource(useCallback(() => api.inteligencia(nivel, area, provincia || undefined), [nivel, area, provincia]));
  const Icon = modo === "demanda" ? Smartphone : modo === "planificacion" ? ListFilter : MapPin;
  return <>
    <ViewTitle phase="Diagnóstico territorial" title={titulos[modo]} icon={Icon}>{descripciones[modo]}</ViewTitle>
    <section className="intel-control" aria-label="Selección territorial">
      <label>Nivel geográfico<select value={nivel} onChange={(e) => setNivel(e.target.value as Nivel)}>
        <option value="municipio">Municipios</option><option value="provincia">Provincias</option><option value="area">Áreas urbana y rural</option><option value="departamento">Departamento</option>
      </select></label>
      <label>Provincia<select value={provincia} onChange={(e) => setProvincia(e.target.value)}>
        <option value="">Todas</option>{base.data?.provincias.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre}</option>)}
      </select></label>
      <label>Área<select value={area} onChange={(e) => setArea(e.target.value as Area)}>
        <option value="ambas">Urbana y rural</option><option value="urbana">Urbana</option><option value="rural">Rural</option>
      </select></label>
      <details className="intel-scope"><summary><Database size={16} aria-hidden="true" /> Alcance geográfico</summary>
        <p>El municipio es la unidad más detallada identificable. Se puede desglosar por área urbana o rural. El INE define <code>i00</code> como número de vivienda. El archivo público no incluye un código que permita vincular cada vivienda con una localidad o comunidad.</p>
        <a href="https://anda.ine.gob.bo/index.php/catalog/132/data-dictionary/F10">Diccionario oficial de Vivienda</a>
      </details>
    </section>
    <AwaitData resource={recurso}>{(data) => <Workspace data={data} modo={modo} nivel={nivel} area={area} provincia={provincia}
      preferencias={preferencias} actualizar={actualizar} />}</AwaitData>
    <Evidence result="results/inteligencia/municipio_area.csv · results/inteligencia/metadatos.json"
      method="Agregación censal por municipio y área; los cruces de equipamiento, acceso y energía se calculan en el mismo registro."
      variables="v19e_f, v19e_inetfijo, v19f_inetmovil, v19c_compu, v19d_celular, v09_energia, tot_pers, urbrur, idep, iprov e imun."
      denominator="Viviendas TIC (particulares ocupadas con personas presentes). Los conteos de personas suman tot_pers válido."
      notebook="notebooks/EDA_Internet_LaPaz.ipynb · notebooks/H4_EDA_Priorizacion_Municipal.ipynb"
      script="python -m src.inteligencia_territorial"
      metric="Cantidad y porcentaje de vivienda, personas y diferencias territoriales en puntos porcentuales."
      interpretation="Priorizar por volumen muestra dónde se acumulan más casos. Priorizar por tasa muestra dónde la desconexión es más frecuente."
      limitation="La tenencia de un dispositivo no confirma interés de compra ni determina cobertura, precio o infraestructura."
      ids="EDA-general · EDA-brecha · H41-k" />
  </>;
}

function Workspace({ data, modo, nivel, area, provincia, preferencias, actualizar }: { data: Panorama; modo: Modo; nivel: Nivel; area: Area;
  provincia: string; preferencias: Preferencias; actualizar: (cambio: Partial<Preferencias>) => void }) {
  const { criterio: criterioElegido, vista, ascendente, seleccion, grupo } = preferencias;
  const criterio = criterioElegido === "cluster" && nivel !== "municipio" ? "algun_no" : criterioElegido;
  const medida = criterios[criterio];
  const label = formatear[medida.unidad];
  const valor = (f: FilaTerritorial) => criterio === "brecha_urbano_rural" ? f.brecha_urbano_rural
    : criterio === "cluster" ? f.cluster?.perfil : f.indicadores[criterio];
  const indicador = (a: FilaTerritorial, b: FilaTerritorial) => {
    const x = valor(a), y = valor(b);
    if (x == null) return y == null ? a.codigo.localeCompare(b.codigo) : 1;
    if (y == null) return -1;
    return (ascendente ? x - y : y - x) || a.codigo.localeCompare(b.codigo);
  };
  const filas = data.filas.filter((x) => !grupo || nivel !== "municipio" || String(x.cluster?.perfil) === grupo).sort(indicador);
  const fila = filas.find((r) => r.codigo === seleccion) ?? filas[0];
  const vistaActiva = vista === "mapa" && nivel !== "municipio" && nivel !== "provincia" ? "ranking" : vista;
  const cambiarCriterio = (clave: Criterio) => actualizar({ criterio: clave, seleccion: "" });
  const setSeleccion = (codigo: string) => actualizar({ seleccion: codigo });
  const indicadores = [
    { titulo: "Viviendas sin Internet", numero: numero(data.resumen.algun_no), detalle: `${tasa(data.resumen.pct_sin)} del universo TIC`, icono: House },
    { titulo: "Personas en viviendas sin Internet", numero: numero(data.resumen.personas_sin), detalle: "Residentes censados", icono: UsersRound },
    { titulo: "Viviendas equipadas sin Internet", numero: numero(data.resumen.sin_equipado), detalle: `${tasa(data.resumen.pct_sin_equipado)} entre las desconectadas`, icono: Smartphone },
  ];

  return <>
    <section className="intel-score" aria-label="Indicadores de la selección">
      {indicadores.map(({ titulo, numero: cantidad, detalle, icono: Icon }) => <div key={titulo}><Icon size={22} aria-hidden="true" />
        <div><span>{titulo}</span><strong key={cantidad}>{cantidad}</strong><small>{detalle}</small></div></div>)}
    </section>
    {modo === "planificacion" && <section className="intel-objectives" aria-label="Objetivo de intervención">
      <h2>¿Qué quieres priorizar?</h2>
      <div>{objetivos.filter(({ clave }) => clave !== "cluster" || nivel === "municipio").map(({ clave, etiqueta }) => <button type="button" key={clave} className="button" aria-pressed={criterio === clave} onClick={() => cambiarCriterio(clave)}>{etiqueta}</button>)}</div>
    </section>}
    <div className="intel-layout">
      <section className="analysis-card intel-visual">
        <div className="intel-tabs" role="group" aria-label="Vista territorial">
          <button type="button" aria-pressed={vistaActiva === "ranking"} onClick={() => actualizar({ vista: "ranking" })}><ListFilter size={17} aria-hidden="true" /> Ranking</button>
          {(nivel === "municipio" || nivel === "provincia") && <button type="button" aria-pressed={vistaActiva === "mapa"} onClick={() => actualizar({ vista: "mapa" })}><Map size={17} aria-hidden="true" /> Mapa</button>}
          <button type="button" aria-pressed={vistaActiva === "dispersion"} onClick={() => actualizar({ vista: "dispersion" })}><ChartNoAxesCombined size={17} aria-hidden="true" /> Dispersión</button>
        </div>
        <div className="intel-chart-heading"><div><h2>{vistaActiva === "dispersion" ? "Equipamiento y acceso a Internet" : medida.nombre}</h2>
          <p>{vistaActiva === "dispersion" ? "Busca territorios donde el equipamiento convive con un acceso más bajo." : `${filas.length} territorios en la selección`}</p></div></div>
        {vistaActiva !== "dispersion" && <div className="intel-sort">
          <label>Ordenar por<select value={criterio} onChange={(e) => cambiarCriterio(e.target.value as Criterio)}>
            {Object.entries(criterios).filter(([c]) => c !== "cluster" || nivel === "municipio").map(([c,d]) => <option key={c} value={c}>{d.nombre}</option>)}
          </select></label>
          <button className="button" aria-pressed={ascendente} onClick={() => actualizar({ ascendente: !ascendente })} type="button">{ascendente ? "Menor primero" : "Mayor primero"}</button>
        </div>}
        {vistaActiva === "ranking" && <RankedRows filas={filas} medir={valor} label={label} seleccionado={fila?.codigo ?? ""} elegir={setSeleccion} />}
        {vistaActiva === "mapa" && <MapaMunicipal filas={filas} nivel={nivel} elegido={fila?.codigo ?? ""} titulo={medida.nombre} medir={valor} etiqueta={label} seleccionar={setSeleccion} />}
        {vistaActiva === "dispersion" && <DispersionEquipos filas={filas} onSelect={setSeleccion} />}
        <p className="insight-line">{criterio === "pct_sin_equipado" ? "El denominador es el conjunto de viviendas sin Internet confirmado." : criterio === "pct_sin_determinadas"
          ? "El denominador incluye solo las respuestas Sí y No. Se excluyen las respuestas sin especificar." : criterio === "brecha_urbano_rural"
          ? "Compara porcentajes de acceso urbano y rural del mismo territorio, cuando existen las dos áreas."
          : "Las tasas de acceso y desconexión usan el universo TIC. Los casos sin especificar permanecen en el denominador."}</p>
        <div className="intel-selectors"><label className="intel-select">Abrir ficha territorial<select value={fila?.codigo ?? ""} onChange={(e) => setSeleccion(e.target.value)} disabled={!filas.length}>
          {!filas.length && <option value="">Sin territorios en esta selección</option>}{filas.map((f) => <option value={f.codigo} key={f.codigo}>{f.nombre} · {label(valor(f))}</option>)}
        </select></label>
          {nivel === "municipio" && <label className="intel-select">Filtrar perfil K-Means<select value={grupo} onChange={(e) => actualizar({ grupo: e.target.value })}>
            <option value="">Todos los perfiles</option>{data.kmeans.perfiles.map((p) => <option key={p.perfil} value={p.perfil}>Perfil {p.perfil} · {p.municipios} municipios</option>)}
          </select></label>}
        </div>
      </section>
      {fila && <Ficha fila={fila} data={data} nivel={nivel} area={area} provincia={provincia} criterio={criterio} />}
    </div>
    {fila && <section className="analysis-card intel-composition">
      <div><h2>Equipamiento en viviendas sin Internet</h2><p>{fila.nombre} · grupos sin solapamiento</p><EquiposApilados datos={fila.indicadores} /></div>
      <div><h2>Modalidades por área</h2><p>Proporción de viviendas TIC dentro de cada área</p><ModalidadesAgrupadas areas={fila.areas} /></div>
    </section>}
    {modo === "demanda" && <section className="intel-references" aria-label="Fotografías referenciales">
      <figure><img src="/fotos/antena-el-alto.webp" width={320} height={740} alt="Torre de la planta transmisora de Ciudad Satélite, El Alto" loading="lazy" />
        <figcaption><strong>Telecomunicaciones en Ciudad Satélite</strong><span>Imagen referencial. Los datos censales miden acceso declarado.</span><small><a href="https://commons.wikimedia.org/wiki/File:Cuidad_satelite,_El_Alto.jpg">HopsT.Ledezma</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es">CC BY-SA 4.0</a> · adaptada a WebP</small></figcaption></figure>
      <figure><img src="/fotos/equipos-olpc.webp" width={760} height={570} alt="Dos computadoras portátiles del proyecto educativo One Laptop per Child" loading="lazy" />
        <figcaption><strong>Equipos para la educación digital</strong><span>Imagen referencial de One Laptop per Child.</span><small><a href="https://commons.wikimedia.org/wiki/File:OLPC_computers.JPG">Marlith</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es">CC BY-SA 4.0</a> · adaptada a WebP</small></figcaption></figure>
    </section>}
    {criterio === "cluster" && <Perfiles data={data} filas={filas} />}
    <details className="analysis-card intel-disclosure">
      <summary>Tabla comparativa y exportación</summary>
      <DataTable title="Indicadores de la selección" filename="inteligencia-territorial"
        headers={["Territorio", "Universo TIC", "Con acceso", "Sin Internet", "Sin especificar", "Personas con acceso en su vivienda", "Personas en viviendas sin Internet", "Personas con respuesta indeterminada", "Personas por vivienda sin Internet", "Equipadas sin Internet", "% equipadas entre desconectadas", "Fijo", "Móvil", "Móvil sin fijo", "Brecha urbano-rural (pp)", "Perfil"]}
        rows={filas.map((f) => { const i = f.indicadores; return [f.nombre, i.universo ?? null, i.algun_si ?? null, i.algun_no ?? null, i.algun_sin_especificar ?? null, i.personas_con ?? null,
          i.personas_sin ?? null, i.personas_ind ?? null, i.personas_por_vivienda_sin ?? null, i.sin_equipado ?? null, i.pct_sin_equipado ?? null, i.fijo_si ?? null,
          i.movil_si ?? null, i.movil_sin_fijo ?? null, f.brecha_urbano_rural, f.cluster?.perfil ?? null]; })}
        formatted={(r, c) => c === 0 ? r[0] : r[c] == null ? "—" : c === 10 ? tasa(Number(r[c])) : c === 14 ? puntos(Number(r[c])) : numero(Number(r[c]))} />
    </details>
    {nivel === "municipio" && <BrechasEstimadas />}
  </>;
}

function Ficha({ fila, data, nivel, area, provincia, criterio }: { fila: FilaTerritorial; data: Panorama; nivel: Nivel; area: Area; provincia: string; criterio: Criterio }) {
  const i = fila.indicadores;
  const objetivo = (criterios[criterio] as { estrategia?: Estrategia }).estrategia;
  const filtros = new URLSearchParams({ area: nivel === "area" ? fila.codigo : area, poblacion: objetivo === "equipamiento" ? "equipadas" : "todas" });
  if (nivel === "municipio") filtros.set("municipio", fila.codigo);
  if (nivel === "provincia" || provincia) filtros.set("provincia", nivel === "provincia" ? fila.codigo : provincia);
  if (objetivo) filtros.set("estrategia", objetivo);
  return <aside className="analysis-card intel-ficha" aria-labelledby="nombre-territorio">
    <div className="ficha-title"><MapPin size={22} aria-hidden="true" /><div><h2 id="nombre-territorio">{fila.nombre}</h2><p>{fila.provincia ?? "Departamento de La Paz"} · {nivel === "area" ? fila.nombre : area === "ambas" ? "Urbana y rural" : area}</p></div></div>
    <div className="ficha-rate"><strong>{tasa(i.pct_algun)}</strong><span>Acceso observado<br /><small>{tasa(data.departamento.pct_algun)} en La Paz (mismo filtro de área)</small></span></div>
    <dl className="ficha-datos">
      <div><dt>Universo TIC</dt><dd>{numero(i.universo)}</dd></div><div><dt>Viviendas conectadas</dt><dd>{numero(i.algun_si)}</dd></div>
      <div><dt>Viviendas sin Internet</dt><dd>{numero(i.algun_no)}</dd></div><div><dt>Personas en esas viviendas</dt><dd>{numero(i.personas_sin)}</dd></div>
    </dl>
    <a className="button solution-primary ficha-action" href={`#simulacion-impacto?${filtros}`}>Simular intervención en este territorio <ArrowRight size={17} aria-hidden="true" /></a>
    <dl className="ficha-datos">
      <div><dt>Equipadas sin Internet</dt><dd>{numero(i.sin_equipado)}</dd></div><div><dt>Respuestas sin especificar</dt><dd>{numero(i.algun_sin_especificar)}</dd></div>
      <div><dt>Internet fijo</dt><dd>{tasa(i.pct_fijo)}</dd></div><div><dt>Internet móvil</dt><dd>{tasa(i.pct_movil)}</dd></div>
      <div><dt>Brecha urbano-rural</dt><dd>{puntos(fila.brecha_urbano_rural)}</dd></div><div><dt>Perfil K-Means</dt><dd>{fila.cluster ? `Perfil ${fila.cluster.perfil}` : "Por municipio"}</dd></div>
    </dl>
    <details className="solution-details"><summary>Dispositivos, energía y posiciones</summary>
      <ul className="ficha-list"><li>Con celular y sin Internet <strong>{numero(i.sin_celular)}</strong></li><li>Con computadora y sin Internet <strong>{numero(i.sin_computadora)}</strong></li>
        <li>Con energía y algún dispositivo, sin Internet <strong>{numero(i.sin_equipado_energia)}</strong></li>
        <li>Personas en viviendas equipadas sin Internet <strong>{numero(i.sin_equipado_personas)}</strong></li>
        <li>Viviendas sin Internet con energía declarada <strong>{numero(i.sin_energia_si)}</strong></li>
        <li>Habitantes por vivienda desconectada <strong>{i.personas_por_vivienda_sin == null ? "—" : decimal(i.personas_por_vivienda_sin)}</strong></li>
        <li>Puestos en la selección <strong>#{numero(fila.puestos.algun_no)} por cantidad · #{numero(fila.puestos.pct_sin)} por tasa · #{numero(fila.puestos.personas_sin)} por residentes · #{numero(fila.puestos.sin_equipado)} por equipamiento</strong></li>
        <li>Desconexión entre respuestas determinadas <strong>{tasa(i.pct_sin_determinadas)} · puesto {numero(fila.puestos.pct_sin_determinadas)}</strong></li></ul>
    </details>
    {fila.cluster && fila.perfil && <details className="solution-details"><summary>Perfil y estabilidad de K-Means</summary>
      <p>Perfil {fila.cluster.perfil} de {fila.perfil.municipios} municipios. Su representante es {fila.perfil.municipio_representativo}. Su centroide, en escala original, corresponde a {tasa(fila.perfil.pct_fijo)} de fijo y {tasa(fila.perfil.pct_movil)} de móvil.</p>
      <p>Silueta individual {decimal(fila.cluster.silueta, 3)} · distancia al centroide {decimal(fila.cluster.distancia_centroide, 3)} en escala estandarizada. Silueta global {decimal(data.kmeans.silueta, 3)} y ARI mínimo entre semillas {decimal(data.kmeans.estabilidad.ari_minimo_entre_semillas, 3)}.</p>
      {fila.grupo_interior != null && <p>Grupo {fila.grupo_interior} en el ajuste exploratorio de los 85 municipios del interior.</p>}
      <p>El perfil describe similitud municipal en el acceso fijo y móvil. Consulta la <a href="#segmentacion">estabilidad de las asignaciones</a> antes de interpretar los grupos.</p>
    </details>}
    {nivel === "municipio" && <PrediccionMunicipal key={fila.codigo} codigo={fila.codigo} area={area} />}
    <Recomendaciones fila={fila} referencia={data.departamento} criterio={criterio} />
  </aside>;
}

function PrediccionMunicipal({ codigo, area }: { codigo: string; area: Area }) {
  const [abierto, setAbierto] = useState(false);
  const modelo = useResource(useCallback(() => api.municipioModelo(codigo), [codigo]), abierto);
  return <details className="solution-details" onToggle={(e) => setAbierto(e.currentTarget.open)}>
    <summary>Estimación y ruta del árbol municipal</summary>
    {abierto && <AwaitData resource={modelo}>{(p) => <>
      <div className="municipal-model-values"><label>Observado <strong>{tasa(p.observado)}</strong></label>
        <label>Estimado <strong>{tasa(p.estimado)}</strong></label><label>Residuo <strong>{puntos(p.residuo)}</strong></label></div>
      <p>Variante {p.variante} · muestra de {p.particion}. {area === "ambas" ? "Predicción para todo el municipio." : "La estimación se refiere al municipio completo aunque la ficha esté filtrada por área."}</p>
      <dl className="ficha-datos">{Object.entries(p.variables).map(([k, v]) => <div key={k}><dt>{variableMunicipal[k] ?? k}</dt><dd>{v == null ? "Imputación del pipeline" : decimal(v)}</dd></div>)}</dl>
      <ol className="compact-route">{p.ruta.map((r) => <li key={r.nodo}>{variableMunicipal[r.variable] ?? r.variable} · {decimal(r.valor)} {r.rama === "izquierda" ? "≤" : ">"} {decimal(r.umbral)}</li>)}</ol>
      <p>Hoja {p.hoja}. Si el residuo es negativo, el observado quedó por debajo del estimado. La diferencia orienta una revisión adicional. El MAE de prueba resume el desempeño del conjunto.</p>
      <Evidence result="results/modelos/arbol_regresion.joblib · results/modelado/particion_arbol_regresion.csv"
        method="Inferencia con el pipeline y recorrido de los nodos de la variante B." model="Árbol de regresión municipal H3.3" denominator="Un municipio completo"
        variables={Object.keys(p.variables).join(", ")} notebook="notebooks/H3_3_Arbol_Regresion_Internet_LaPaz.ipynb" script="src/decision_tree_regression.py"
        metric="Observado menos estimado, en puntos porcentuales" limitation="La estimación no prueba la existencia de una barrera ni incluye un intervalo individual." ids="H33-B-mae" />
    </>}</AwaitData>}
  </details>;
}

function Recomendaciones({ fila, referencia, criterio }: { fila: FilaTerritorial; referencia: Panorama["departamento"]; criterio: Criterio }) {
  const i = fila.indicadores;
  const recomendacion = (criterio === "brecha_urbano_rural" || (fila.brecha_urbano_rural ?? 0) > 0 && criterio === "pct_sin") && fila.areas.rural ? {
    accion: "Contrastar alternativas de conexión rural compartida, inalámbrica o satelital.", hallazgo: `${numero(fila.areas.rural.algun_no)} viviendas rurales sin Internet y ${puntos(fila.brecha_urbano_rural)} de brecha entre áreas.`,
    verificar: "Medir cobertura por zona, disponibilidad eléctrica, acceso físico y costos de operación.", seguimiento: "Cambio del acceso rural y conexiones verificadas.",
  } : criterio === "brecha_movil_fijo" || criterio === "movil_sin_fijo" ? {
    accion: "Evaluar capacidad móvil y alternativas de acceso fijo o inalámbrico.", hallazgo: `${numero(i.movil_sin_fijo)} viviendas declararon móvil y negaron acceso fijo.`,
    verificar: "Contrastar mediciones de cobertura, calidad y oferta de fijo en campo.", seguimiento: "Viviendas con servicio utilizable y pruebas de estabilidad.",
  } : (i.pct_equipado ?? 0) < (referencia.pct_equipado ?? 0) && (i.sin_ninguno ?? 0) > (i.sin_equipado ?? 0) ? {
    accion: "Evaluar equipamiento y acompañamiento en habilidades digitales.", hallazgo: `${numero(i.sin_ninguno)} viviendas desconectadas respondieron No a ambos dispositivos.`,
    verificar: "Consultar acceso compartido a dispositivos, necesidades de aprendizaje y restricciones económicas.", seguimiento: "Hogares con equipo utilizable y acceso verificado.",
  } : {
    accion: "Investigar disponibilidad, asequibilidad y alternativas de conexión con los hogares.", hallazgo: `${numero(i.sin_equipado)} viviendas con al menos un dispositivo declararon no tener Internet.`,
    verificar: "Consultar servicios ofrecidos, mediciones de cobertura y condiciones de contratación.", seguimiento: "Nuevas conexiones verificadas entre viviendas elegibles.",
  };
  return <details className="solution-details recommendation" open>
    <summary>Intervención para evaluar</summary><p><strong>{recomendacion.accion}</strong></p>
    <dl><dt>Hallazgo censal</dt><dd>{recomendacion.hallazgo}</dd><dt>Qué comprobar en campo</dt><dd>{recomendacion.verificar}</dd>
      <dt>Indicador de seguimiento</dt><dd>{recomendacion.seguimiento}</dd></dl>
    <Evidence result="results/inteligencia/municipio_area.csv" method="Cruce descriptivo de respuestas en el mismo registro"
      denominator="Viviendas TIC de la selección" variables="Acceso, equipamiento y área" script="src/inteligencia_territorial.py"
      interpretation="Hipótesis de intervención basada en una característica observada." limitation="Validar oferta, cobertura y barreras antes de decidir una intervención." />
  </details>;
}

function Perfiles({ data, filas }: { data: Panorama; filas: FilaTerritorial[] }) {
  return <section className="analysis-card"><h2>Qué distingue a los perfiles municipales</h2>
    <p>Los dos perfiles se ajustaron con fijo y móvil. La vivienda desconectada, sus residentes y el equipamiento se agregan después para orientar la revisión.</p>
    <DataTable title="Perfiles frente a las necesidades visibles" filename="perfiles-necesidades"
      headers={["Perfil", "Municipios oficiales", "Centroide fijo", "Centroide móvil", "Representante", "Sin Internet en selección", "Personas en esas viviendas", "Equipadas sin Internet"]}
      rows={data.kmeans.perfiles.map((p) => { const lista = filas.filter((f) => f.cluster?.perfil === p.perfil);
        const sum = (clave: string) => lista.reduce((a, f) => a + (f.indicadores[clave] ?? 0), 0);
        return [p.perfil, p.municipios, tasa(p.pct_fijo), tasa(p.pct_movil), p.municipio_representativo, numero(sum("algun_no")), numero(sum("personas_sin")), numero(sum("sin_equipado"))]; })} />
    <p>Silueta global {decimal(data.kmeans.silueta, 3)}. Sin La Paz ni El Alto, el ajuste exploratorio tiene silueta {decimal(data.kmeans.estabilidad.interior.silueta, 3)} y el ARI de las asignaciones con el mismo k es {decimal(data.kmeans.estabilidad.ari_sin_la_paz_y_el_alto_mismo_k, 3)}. Estos perfiles no asignan inversiones.</p>
    <Evidence result="results/modelado/kmeans_perfiles.csv · results/estabilidad_kmeans/resumen.json" model="K-Means oficial" method="Agrupamiento no supervisado y análisis de estabilidad"
      denominator="87 municipios, con igual peso" variables="pct_fijo y pct_movil" notebook="notebooks/H4_1_KMeans_Internet_LaPaz.ipynb"
      script="src/kmeans.py · src/estabilidad_kmeans.py" limitation="Grupos de similitud sensibles a la muestra, el escalado y los municipios extremos." ids="H41-k · H41-silueta" />
  </section>;
}

function BrechasEstimadas() {
  const [abierto, setAbierto] = useState(false);
  const [particion, setParticion] = useState<"prueba" | "entrenamiento">("prueba");
  const resource = useResource(api.residuosMunicipales, abierto);
  return <details className="analysis-card intel-disclosure" onToggle={(e) => setAbierto(e.currentTarget.open)}>
    <summary>Municipios con acceso observado inferior al estimado</summary>
    {abierto && <AwaitData resource={resource}>{({ municipios }) => <>
      <p>La diferencia orienta diagnósticos adicionales. La partición de entrenamiento describe ajustes sobre municipios que el modelo ya utilizó.</p>
      <label className="intel-select">Partición<select value={particion} onChange={(e) => setParticion(e.target.value as typeof particion)}><option value="prueba">Prueba reservada</option><option value="entrenamiento">Entrenamiento</option></select></label>
      <DataTable title="Residuos negativos" filename={`residuos-${particion}`} headers={["Municipio", "Observado", "Estimado", "Residuo"]}
        rows={municipios.filter((m) => m.particion === particion && m.residuo < 0).sort((a,b) => a.residuo - b.residuo).map((m) => [m.nombre, tasa(m.observado), tasa(m.estimado), puntos(m.residuo)])} />
    </>}</AwaitData>}
  </details>;
}
