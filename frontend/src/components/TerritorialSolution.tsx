import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, MapPin, Route, TrendingUp } from "lucide-react";

import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import type { Ambito, AreaImpacto, Escenario, Impacto, MunicipioPrioritario } from "../types/solucion";
import { formatNumber } from "../utils/format";
import { AwaitData, Evidence, ViewTitle, decimal, percentage } from "./AnalysisUI";

const areas = ["urbana", "rural"] as const;
const nombres: Record<Ambito, string> = { urbana: "Urbana", rural: "Rural", departamento: "Departamento", seleccion: "Selección" };

export function TerritorialPriorities() {
  const resource = useResource(api.prioridades);
  return <>
    <ViewTitle icon={MapPin} title="Priorizar municipios" phase="Diagnóstico municipal">
      Compara los municipios por porcentaje o por número de viviendas sin Internet.
    </ViewTitle>
    <AwaitData resource={resource}>{({ municipios }) => <Prioridades municipios={municipios} />}</AwaitData>
    <Evidence result="results/priorizacion/ranking.csv · results/modelado/kmeans_municipios.csv · predicciones_arbol_regresion_test.csv"
      method="Dos rankings del EDA, agrupamiento por fijo y móvil, y estimaciones reservadas H3.3."
      denominator="Universo TIC municipal. La tasa de desconexión usa el No confirmado."
      limitation="Censo 2024. Las acciones requieren validación de campo con hogares, municipio y operadores." ids="EDA-brecha · H33-B-mae · H41-k" />
  </>;
}

function Prioridades({ municipios }: { municipios: MunicipioPrioritario[] }) {
  const [criterio, setCriterio] = useState<"puesto_por_tasa" | "puesto_por_cantidad">("puesto_por_tasa");
  const orden = [...municipios].sort((a, b) => a[criterio] - b[criterio]);
  const [codigo, setCodigo] = useState("");
  const lider = orden[0];
  const municipio = municipios.find((item) => item.codigo === codigo) ?? lider;
  if (!municipio || !lider) return <p>No hay municipios disponibles para comparar.</p>;
  const porTasa = criterio === "puesto_por_tasa";
  const etiqueta = (m: MunicipioPrioritario) => porTasa ? percentage(m.pct_sin_internet) : formatNumber(m.algun_no);
  const diferencial = municipio.pct_movil - municipio.pct_fijo;
  return <>
    <div className="solution-territory">
      <section className="analysis-card solution-ranking">
        <h2>Viviendas sin Internet</h2>
        <div className="solution-actions" role="group" aria-label="Criterio de priorización">
          <button type="button" className="button" aria-pressed={porTasa} onClick={() => { setCriterio("puesto_por_tasa"); setCodigo(""); }}>Por tasa</button>
          <button type="button" className="button" aria-pressed={!porTasa} onClick={() => { setCriterio("puesto_por_cantidad"); setCodigo(""); }}>Por cantidad</button>
        </div>
        <ol className="solution-rank-rows">{orden.slice(0, 5).map((item) => <li key={item.codigo}>
          <button type="button" aria-pressed={item.codigo === municipio.codigo} onClick={() => setCodigo(item.codigo)}>
            <span>{item.nombre}</span><strong>{etiqueta(item)}</strong>
          </button>
          <meter min={0} max={porTasa ? 100 : lider.algun_no} value={porTasa ? item.pct_sin_internet : item.algun_no} aria-label={item.nombre + " · " + etiqueta(item)} />
        </li>)}</ol>
        <label>Consultar cualquiera de los {municipios.length} municipios
          <select value={municipio.codigo} onChange={(e) => setCodigo(e.target.value)}>
            {orden.map((m) => <option key={m.codigo} value={m.codigo}>{m[criterio]}. {m.nombre} · {etiqueta(m)}</option>)}
          </select>
        </label>
      </section>
      <section className="analysis-card solution-profile" aria-labelledby="municipio-diagnostico">
        <h2 id="municipio-diagnostico">{municipio.nombre}</h2>
        <p>{formatNumber(municipio.universo)} viviendas TIC · puesto {municipio.puesto_por_tasa} por tasa y {municipio.puesto_por_cantidad} por cantidad.</p>
        <dl className="solution-pairs">
          <div><dt>Algún acceso</dt><dd>{percentage(municipio.pct_algun)}</dd></div>
          <div><dt>Internet fijo</dt><dd>{percentage(municipio.pct_fijo)}</dd></div>
          <div><dt>Internet móvil</dt><dd>{percentage(municipio.pct_movil)}</dd></div>
          <div><dt>Sin Internet confirmado</dt><dd>{formatNumber(municipio.algun_no)} · {percentage(municipio.pct_sin_internet)}</dd></div>
          <div><dt>Sin especificar</dt><dd>{formatNumber(municipio.algun_sin_especificar)} · {percentage(municipio.pct_sin_especificar)}</dd></div>
          <div><dt>Perfil de referencia</dt><dd>Cluster {municipio.cluster} · {municipio.perfil.municipios} municipios</dd></div>
        </dl>
        <details className="solution-details">
          <summary>Contexto territorial y estimación municipal</summary>
          <p>El perfil promedia {percentage(municipio.perfil.pct_fijo)} en fijo y {percentage(municipio.perfil.pct_movil)} en móvil. Su municipio representativo es {municipio.perfil.municipio_representativo}.</p>
          {municipio.grupo_interior !== null && <p>Grupo {municipio.grupo_interior} en el ajuste exploratorio de 85 municipios.</p>}
          <p>Universo urbano {percentage(municipio.pct_urbano)}. Entre respuestas válidas de cada predictor, energía {percentage(municipio.pct_con_energia)}, computadora {percentage(municipio.pct_computadora)} y celular {percentage(municipio.pct_celular)}.</p>
          <p>Si se consideran solo respuestas determinadas, ocupa el puesto {municipio.puesto_entre_determinadas} por tasa de desconexión.</p>
          <p>{municipio.estimacion_prueba === null ? "El municipio no forma parte de la prueba reservada de H3.3." : <>Estimación reservada H3.3 de {percentage(municipio.estimacion_prueba)} frente a {percentage(municipio.pct_algun)} observado.</>}</p>
        </details>
      </section>
    </div>
    <section className="analysis-card solution-intervention">
      <h2>Qué verificar en {municipio.nombre}</h2>
      <p>{municipio.perfil.municipios === 2
        ? "Localizar zonas internas con alta concentración de viviendas sin acceso. Verificar oferta, costos, dispositivos y uso antes de escoger entre ampliación de red, apoyo económico o alfabetización digital."
        : <>El móvil supera al fijo en {decimal(diferencial)} pp. Contrastar cobertura e infraestructura con operadores y comunidades, y evaluar alternativas inalámbricas o comunitarias donde exista una barrera confirmada.</>}</p>
      <p>Confirmar respuestas sin especificar y necesidades de equipos y capacitación con una muestra local. Estas recomendaciones requieren validación de campo.</p>
      <a href={"#simulacion-impacto?municipio=" + municipio.codigo} className="button solution-primary">Simular conexiones en {municipio.nombre}<ArrowRight size={17} aria-hidden="true" /></a>
    </section>
  </>;
}

export function ImpactSimulator() {
  const resource = useResource(api.prioridades);
  return <>
    <ViewTitle icon={TrendingUp} title="Simulación de impacto" phase="Escenario de intervención">
      Calcula cuánto cambiaría el acceso si se conectaran viviendas que declararon no tener Internet en el Censo 2024.
    </ViewTitle>
    <AwaitData resource={resource}>{({ municipios }) => <ImpactoForm municipios={municipios} />}</AwaitData>
    <Evidence result="results/tablas/areas.csv · results/tablas/municipios_area.csv"
      method="Escenario aritmético. Se agrega el número hipotético al conteo con acceso y se conservan los denominadores TIC."
      denominator="Departamento, áreas urbana y rural y combinación seleccionada."
      limitation="Las viviendas con respuesta sin especificar no se suman a la capacidad de conexión. Las proyecciones del escenario son hipotéticas."
      ids="EDA-general · EDA-brecha" />
  </>;
}

function ImpactoForm({ municipios }: { municipios: MunicipioPrioritario[] }) {
  const [codigos, setCodigos] = useState<string[]>(() => {
    const inicial = new URLSearchParams(window.location.hash.split("?")[1]).get("municipio");
    return inicial && municipios.some((municipio) => municipio.codigo === inicial) ? [inicial] : [];
  });
  const [area, setArea] = useState<Escenario["area"]>("ambas");
  const [ambito, setAmbito] = useState<Ambito>("rural");
  const [incremento, setIncremento] = useState("");
  const [cantidades, setCantidades] = useState<Record<AreaImpacto, string>>({ urbana: "0", rural: "0" });
  const [base, setBase] = useState<Impacto>();
  const [resultado, setResultado] = useState<Impacto>();
  const [errorBase, setErrorBase] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.impacto({ municipios: codigos, area, nuevas_urbanas: 0, nuevas_rurales: 0 }, controller.signal)
      .then(setBase).catch((err: Error) => { if (!controller.signal.aborted) setErrorBase(err.message); });
    return () => controller.abort();
  }, [codigos, area, revision]);

  function limpiar() { setResultado(undefined); setError(""); }

  function seleccionar(seleccion: string[], areaNueva: Escenario["area"]) {
    limpiar(); setBase(undefined); setErrorBase("");
    setCantidades({ urbana: "0", rural: "0" });
    setCodigos(seleccion); setArea(areaNueva); setRevision((v) => v + 1);
  }

  async function simular(escenario: Escenario) {
    limpiar(); setCargando(true);
    try { setResultado(await api.impacto(escenario)); }
    catch (err) { setError(err instanceof Error ? err.message : "No se pudo calcular el escenario."); }
    finally { setCargando(false); }
  }

  function calcular(event: FormEvent) {
    event.preventDefault();
    void simular({ municipios: codigos, area, nuevas_urbanas: Number(cantidades.urbana), nuevas_rurales: Number(cantidades.rural),
      objetivo: incremento === "" ? undefined : { ambito, incremento_pp: Number(incremento) } });
  }

  async function ejemploRural() {
    seleccionar([], "rural"); setAmbito("rural"); setIncremento("10"); setCargando(true);
    const objetivo = { ambito: "rural", incremento_pp: 10 } as const;
    const escenario = { municipios: [], area: "rural", nuevas_urbanas: 0, nuevas_rurales: 0, objetivo } as const;
    try {
      const inicial = await api.impacto({ ...escenario, municipios: [] });
      if (!inicial.objetivo?.factible) { setResultado(inicial); return; }
      setCantidades({ urbana: "0", rural: String(inicial.objetivo.necesarias) });
      setResultado(await api.impacto({ ...escenario, municipios: [], nuevas_rurales: inicial.objetivo.necesarias }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar el ejemplo.");
    } finally { setCargando(false); }
  }

  const disponibles = base?.disponibles;
  const orden = [...municipios].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const datos = resultado ?? base;
  return <>
    <form className="analysis-card solution-form" onSubmit={calcular}>
      <fieldset disabled={cargando}>
        <legend>Población y conexiones propuestas</legend>
        <button className="button" type="button" onClick={() => void ejemploRural()}>Ejemplo · aumentar 10 pp el acceso rural</button>
        <div className="solution-fields">
          <label>Área elegible<select value={area} onChange={(e) => seleccionar(codigos, e.target.value as Escenario["area"])}>
            <option value="ambas">Urbana y rural</option><option value="rural">Solo rural</option><option value="urbana">Solo urbana</option>
          </select></label>
          <label>Municipios elegibles<select value="" onChange={(e) => { if (e.target.value) seleccionar([...codigos, e.target.value], area); }}>
            <option value="">{codigos.length ? "Agregar otro municipio" : "Todo el departamento · agregar filtro"}</option>
            {orden.filter((m) => !codigos.includes(m.codigo)).map((m) => <option key={m.codigo} value={m.codigo}>{m.nombre}</option>)}
          </select></label>
        </div>
        {codigos.length > 0 && <div className="solution-actions">{codigos.map((codigo) => {
          const nombre = municipios.find((m) => m.codigo === codigo)?.nombre;
          return <button className="button" key={codigo} type="button" aria-label={"Quitar " + nombre}
            onClick={() => seleccionar(codigos.filter((m) => m !== codigo), area)}>{nombre} ×</button>;
        })}<button className="button button--subtle" type="button" onClick={() => seleccionar([], area)}>Todos los municipios</button></div>}
        <div className="solution-fields">
          {areas.map((clave) => <label key={clave}>Nuevas conexiones · {clave}
            <input aria-describedby={"disponibles-" + clave} type="number" min={0} max={disponibles?.[clave]} step={1} required
              value={cantidades[clave]} disabled={!disponibles?.[clave]} onChange={(e) => {
                setCantidades({ ...cantidades, [clave]: e.target.value }); limpiar();
              }} /><small id={"disponibles-" + clave}>{disponibles ? `${formatNumber(disponibles[clave])} disponibles` : "Consultando disponibilidad…"}</small>
          </label>)}
          <label>Ámbito del objetivo<select value={ambito} onChange={(e) => { setAmbito(e.target.value as Ambito); limpiar(); }}>
            {(Object.keys(nombres) as Ambito[]).map((nombre) => <option key={nombre} value={nombre}>{nombres[nombre]}</option>)}
          </select></label>
          <label>Objetivo de mejora (pp, opcional)<input type="number" min={0} max={100} step={0.0001} value={incremento}
            onChange={(e) => { setIncremento(e.target.value); limpiar(); }} /></label>
        </div>
        <button className="button solution-primary" disabled={!base} type="submit">{cargando ? "Calculando…" : "Calcular escenario"}</button>
      </fieldset>
      {error && <p role="alert" className="solution-error">{error}</p>}
      {errorBase && <p role="alert" className="solution-error">{errorBase} <button className="button" type="button" onClick={() => { setErrorBase(""); setRevision((v) => v + 1); }}>Reintentar</button></p>}
    </form>
    <div className="sr-only" aria-live="polite">{resultado && `Escenario calculado. Acceso departamental ${percentage(resultado.tasas.departamento.tasa_propuesta ?? 0)}.`}</div>
    {datos && <ImpactoResultados datos={datos} focusHeading={Boolean(resultado)} />}
  </>;
}

function ImpactoResultados({ datos, focusHeading }: { datos: Impacto; focusHeading: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (focusHeading) heading.current?.focus(); }, [focusHeading]);
  const diferencia = (valor: number) => (valor > 0 ? "+" : "") + decimal(valor) + " pp";
  const tasa = (valor: number | null) => valor === null ? "Sin universo" : percentage(valor);
  return <section className="analysis-card solution-results">
    <h2 ref={heading} tabIndex={-1}>Situación censal y escenario hipotético</h2>
    <div className="data-table" role="region" aria-label="Cambios en la métrica y la brecha" tabIndex={0}>
      <table>
        <thead><tr><th>Indicador</th><th>Inicial</th><th>Escenario</th><th>Variación</th><th>Sin acceso inicial</th><th>Pendientes</th><th>Universo TIC</th></tr></thead>
        <tbody>
          {(["departamento", "rural", "urbana", "seleccion"] as const).map((clave) => {
            const fila = datos.tasas[clave];
            return <tr key={clave}><th scope="row">{nombres[clave]}</th><td>{tasa(fila.tasa_inicial)}</td><td>{tasa(fila.tasa_propuesta)}</td>
              <td>{fila.variacion_pp === null ? "—" : diferencia(fila.variacion_pp)}</td><td>{formatNumber(fila.sin_acceso_inicial)}</td><td>{formatNumber(fila.pendientes)}</td><td>{formatNumber(fila.universo)}</td></tr>;
          })}
          <tr><th scope="row">Brecha urbana menos rural</th><td>{decimal(datos.brecha.inicial)} pp</td><td>{decimal(datos.brecha.propuesta)} pp</td>
            <td>{diferencia(datos.brecha.variacion_pp)}</td><td colSpan={3}>Diferencia entre tasas por área</td></tr>
        </tbody>
      </table>
    </div>
    <p>{formatNumber(datos.tasas.departamento.sin_especificar)} respuestas departamentales sin especificar permanecen separadas de las viviendas pendientes.</p>
    {datos.objetivo && <div className={datos.objetivo.factible ? "solution-note" : "solution-note solution-note--attention"}>
      <strong>Objetivo · {nombres[datos.objetivo.ambito]} +{decimal(datos.objetivo.incremento_pp)} pp</strong>
      <p>Se requieren al menos {formatNumber(datos.objetivo.necesarias)} nuevas conexiones para llegar a {percentage(datos.objetivo.tasa_objetivo)}. Después del escenario faltarían {formatNumber(datos.objetivo.faltan)}.</p>
      {!datos.objetivo.factible && <p>La selección solo tiene {formatNumber(datos.objetivo.disponibles)} viviendas elegibles para ese ámbito. Amplía el alcance o ajusta el objetivo.</p>}
    </div>}
  </section>;
}

export function SolutionPath() {
  const summary = useResource(api.resumen);
  const areasData = useResource(api.areas);
  return <>
    <ViewTitle icon={Route} title="Del diagnóstico a la intervención" phase="Conclusiones de la aplicación">
      Recorrido de la demostración para decidir dónde verificar y cómo medir una posible intervención.
    </ViewTitle>
    <AwaitData resource={summary}>{(data) => <AwaitData resource={areasData}>{(areasData) => {
      const urbana = areasData.items.find((a) => a.area === "Urbana")?.algun_internet.porcentaje;
      const rural = areasData.items.find((a) => a.area === "Rural")?.algun_internet.porcentaje;
      return <section className="analysis-card solution-baseline"><h2>Métrica base de acceso</h2>
        <p><strong>{percentage(data.algun_internet.porcentaje)}</strong> de viviendas TIC declararon algún Internet fijo o móvil.</p>
        <p>{formatNumber(data.algun_internet.cantidad)} con acceso ÷ {formatNumber(data.registros_validos)} viviendas particulares con personas presentes.</p>
        {urbana !== undefined && rural !== undefined && <p>{percentage(urbana)} urbana · {percentage(rural)} rural · {decimal(urbana - rural)} pp de brecha.</p>}
      </section>;
    }}</AwaitData>}</AwaitData>
    <ol className="solution-steps">
      <li><h2><a href="#exploratorio">Localizar las brechas con el EDA</a></h2><p>Comparar el acceso declarado por área y municipio con denominadores TIC explícitos.</p></li>
      <li><h2><a href="#simulador-conectividad">Verificar señales en viviendas</a></h2><p>Contrastar dos clasificaciones y leer la ruta del árbol para orientar preguntas de diagnóstico.</p></li>
      <li><h2><a href="#regresion">Contrastar las tasas municipales</a></h2><p>H3.3 aporta una referencia de estimación y muestra dónde puede equivocarse.</p></li>
      <li><h2><a href="#segmentacion">Reconocer perfiles con K-Means</a></h2><p>El acceso fijo y móvil ayuda a decidir qué hipótesis conviene comprobar en cada territorio.</p></li>
      <li><h2><a href="#priorizacion-intervenciones">Elegir una prioridad y validar la intervención</a></h2><p>Usar la tasa o el volumen de desconexión según el objetivo de la intervención.</p></li>
      <li><h2><a href="#simulacion-impacto">Medir el efecto hipotético</a></h2><p>Traducir nuevas conexiones en puntos porcentuales y contrastar la brecha con el punto de partida.</p></li>
    </ol>
  </>;
}
