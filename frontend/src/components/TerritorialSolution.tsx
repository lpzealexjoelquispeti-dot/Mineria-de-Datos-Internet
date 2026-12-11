import { useEffect, useRef, useState, type FormEvent } from "react";
import { Route, TrendingUp } from "lucide-react";

import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import type { Ambito, AreaImpacto, Escenario, Impacto, MunicipioPrioritario } from "../types/solucion";
import { formatNumber } from "../utils/format";
import { AwaitData, Evidence, ViewTitle, decimal, percentage } from "./AnalysisUI";

const areas = ["urbana", "rural"] as const;
const nombres: Record<Ambito, string> = { urbana: "Urbana", rural: "Rural", departamento: "Departamento", seleccion: "Selección" };

export function ImpactSimulator({ compact = false }: { compact?: boolean }) {
  const resource = useResource(api.prioridades);
  return <>
    {!compact && <ViewTitle icon={TrendingUp} title="Simulación de impacto" phase="Escenario de intervención">
      Calcula cuánto cambiaría el acceso si se conectaran viviendas que declararon no tener Internet en el Censo 2024.
    </ViewTitle>}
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
    const filtros = new URLSearchParams(window.location.hash.split("?")[1]);
    const inicial = filtros.get("municipio");
    const provincia = filtros.get("provincia");
    if (inicial && municipios.some((m) => m.codigo === inicial)) return [inicial];
    return provincia ? municipios.filter((m) => m.codigo.startsWith(provincia)).map((m) => m.codigo) : [];
  });
  const [area, setArea] = useState<Escenario["area"]>(() => {
    const inicial = new URLSearchParams(window.location.hash.split("?")[1]).get("area");
    return inicial === "urbana" || inicial === "rural" ? inicial : "ambas";
  });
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
