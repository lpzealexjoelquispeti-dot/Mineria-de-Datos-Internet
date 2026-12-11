import { useEffect, useState } from "react";
import { ArrowRight, GitCompareArrows, MapPin, SlidersHorizontal, TrendingUp } from "lucide-react";

import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import type { Area, ComparacionEstrategias, EntradaEstrategias, EscenarioEstrategia, Estrategia, Panorama, Poblacion } from "../types/inteligencia";
import type { Ambito } from "../types/solucion";
import { AwaitData, DataTable, Evidence, ViewTitle, decimal } from "./AnalysisUI";
import { MapaMunicipal, numero, puntos, tasa } from "./IntelligenceCharts";
import { ErrorState, LoadingState } from "./States";
import { ImpactSimulator } from "./TerritorialSolution";

const opciones: Record<Estrategia, string> = { cantidad: "Más viviendas", tasa: "Mayor tasa", equipamiento: "Viviendas equipadas",
  rural: "Área rural", personas: "Más residentes", movil: "Predominio móvil" };
const alternativas = Object.keys(opciones) as Estrategia[];
const rotulos: Record<Ambito, string> = { departamento: "La Paz", urbana: "Urbana", rural: "Rural", seleccion: "Selección" };
const cargar = () => api.inteligencia("municipio", "ambas");

function inicial() {
  const filtros = new URLSearchParams(window.location.hash.split("?")[1]);
  const area = filtros.get("area");
  const estrategia = filtros.get("estrategia") as Estrategia;
  const defaultEstrategias = [...new Set<Estrategia>([...(alternativas.includes(estrategia) ? [estrategia] : []), "cantidad", "tasa", "equipamiento", ...(area === "urbana" ? [] : ["rural" as const])])];
  return { municipio: filtros.get("municipio") ?? "", provincia: filtros.get("provincia") ?? "",
    area: (area === "urbana" || area === "rural" ? area : "ambas") as Area,
    poblacion: (filtros.get("poblacion") === "equipadas" ? "equipadas" : "todas") as Poblacion, estrategias: defaultEstrategias };
}

export function StrategyPlanner() {
  const resource = useResource(cargar);
  const [modo, setModo] = useState<"comparar" | "manual">("comparar");
  return <>
    <ViewTitle icon={TrendingUp} title="Simulación de impacto" phase="Planificación de conectividad">
      Compara cómo se repartirían nuevas conexiones según el objetivo territorial. Los escenarios conservan el universo censal.
    </ViewTitle>
    <div className="intel-tabs intel-tabs--standalone" role="group" aria-label="Modo de simulación">
      <button type="button" aria-pressed={modo === "comparar"} onClick={() => setModo("comparar")}><GitCompareArrows size={18} aria-hidden="true" /> Comparar estrategias</button>
      <button type="button" aria-pressed={modo === "manual"} onClick={() => setModo("manual")}><SlidersHorizontal size={18} aria-hidden="true" /> Asignación manual</button>
    </div>
    {modo === "manual" ? <ImpactSimulator compact /> : <AwaitData resource={resource}>{(data) => <Comparador data={data} />}</AwaitData>}
  </>;
}

function Comparador({ data }: { data: Panorama }) {
  const [filtros, setFiltros] = useState(inicial);
  const [presupuesto, setPresupuesto] = useState(1000);
  const [control, setControl] = useState<"cantidad" | "porcentaje">("cantidad");
  const [proporcion, setProporcion] = useState(5);
  const [objetivo, setObjetivo] = useState("");
  const [ambito, setAmbito] = useState<Ambito>("rural");
  const [bases, setBases] = useState<{ clave: string; datos?: ComparacionEstrategias; error?: string }>();
  const [calculado, setCalculado] = useState<{ clave: string; datos?: ComparacionEstrategias; error?: string }>();
  const [reintento, setReintento] = useState(0);
  const municipios = data.filas.filter((f) => !filtros.provincia || f.codigo.startsWith(filtros.provincia));
  const admiteRural = filtros.area !== "urbana" && municipios.some((m) => (!filtros.municipio || filtros.municipio === m.codigo) && m.areas.rural);
  const compatibles = filtros.estrategias.filter((id) => id !== "rural" || admiteRural);
  const estrategias = compatibles.length >= 2 ? compatibles : [...new Set<Estrategia>([...compatibles, "cantidad", "tasa"])].slice(0, 2);
  const config: EntradaEstrategias = { provincia: filtros.provincia || undefined, municipios: filtros.municipio ? [filtros.municipio] : [],
    area: filtros.area, poblacion: filtros.poblacion, conexiones: 0, estrategias };
  const clave = JSON.stringify(config);

  useEffect(() => {
    const abort = new AbortController();
    api.compararEstrategias(JSON.parse(clave), abort.signal).then((datos) => setBases({ clave, datos })).catch((error: Error) => {
      if (!abort.signal.aborted) setBases({ clave, error: error.message });
    });
    return () => abort.abort();
  }, [clave, reintento]);

  const base = bases?.clave === clave ? bases.datos : undefined;
  const errorBase = bases?.clave === clave ? bases.error : undefined;
  const limite = base?.limite_comun ?? 0;
  const cantidad = control === "porcentaje" ? Math.floor(limite * proporcion / 100) : Math.min(limite, presupuesto);
  const valorMeta = Number(objetivo);
  const metaValida = objetivo === "" || valorMeta >= 0 && valorMeta <= 100;
  const solicitud = JSON.stringify({ ...config, conexiones: cantidad,
    objetivo: objetivo !== "" && metaValida ? { ambito, incremento_pp: valorMeta } : undefined });

  useEffect(() => {
    if (!base || !metaValida) return;
    const abort = new AbortController();
    const timer = window.setTimeout(() => {
      api.compararEstrategias(JSON.parse(solicitud), abort.signal).then((datos) => setCalculado({ clave: solicitud, datos })).catch((error: Error) => {
        if (!abort.signal.aborted) setCalculado({ clave: solicitud, error: error.message });
      });
    }, 140);
    return () => { window.clearTimeout(timer); abort.abort(); };
  }, [base, solicitud, metaValida, reintento]);

  const vigente = calculado?.clave === solicitud && metaValida ? calculado : undefined;
  function elegirEstrategia(id: Estrategia) {
    const activas = estrategias;
    if (activas.includes(id) && activas.length === 2) return;
    setFiltros({ ...filtros, estrategias: activas.includes(id) ? activas.filter((e) => e !== id) : [...activas, id] });
  }

  return <>
    <section className="analysis-card scenario-builder" aria-labelledby="alcance-escenario">
      <div className="scenario-builder-top"><div><h2 id="alcance-escenario">Diseña la intervención</h2>
        <p>Las estrategias reciben la misma cantidad de conexiones. Cambian los municipios, las áreas y los hogares que podrían beneficiarse.</p></div>
        <span className="scenario-limit"><strong>{base ? numero(limite) : "—"}</strong> conexiones comparables</span>
      </div>
      <div className="scenario-filters">
        <label>Provincia<select value={filtros.provincia} onChange={(e) => setFiltros({ ...filtros, provincia: e.target.value, municipio: "" })}>
          <option value="">Todas las provincias</option>{data.provincias.map((p) => <option key={p.codigo} value={p.codigo}>{p.nombre}</option>)}
        </select></label>
        <label>Municipio<select value={filtros.municipio} onChange={(e) => setFiltros({ ...filtros, municipio: e.target.value })}>
          <option value="">Todos los municipios de la selección</option>{municipios.map((m) => <option key={m.codigo} value={m.codigo}>{m.nombre}</option>)}
        </select></label>
        <label>Área elegible<select value={filtros.area} onChange={(e) => setFiltros({ ...filtros, area: e.target.value as Area })}>
          <option value="ambas">Urbana y rural</option><option value="rural">Rural</option><option value="urbana">Urbana</option>
        </select></label>
        <label>Población elegible<select value={filtros.poblacion} onChange={(e) => setFiltros({ ...filtros, poblacion: e.target.value as Poblacion })}>
          <option value="todas">Viviendas sin Internet confirmado</option><option value="equipadas">Con algún dispositivo y sin Internet</option>
        </select></label>
      </div>
      <fieldset className="scenario-strategies"><legend>Estrategias a comparar</legend>
        <div>{alternativas.map((e) => <label key={e}><input type="checkbox" checked={estrategias.includes(e)} onChange={() => elegirEstrategia(e)}
          disabled={e === "rural" && !admiteRural || estrategias.length === 2 && estrategias.includes(e)} /><span>{opciones[e]}</span></label>)}</div>
        <small>Selecciona al menos dos. El límite común es la menor capacidad entre las estrategias activas.{!admiteRural && " La selección actual no admite una intervención rural."}</small>
      </fieldset>
      <div className="scenario-budget">
        <div>
          <div className="segment-controls" role="group" aria-label="Unidad de control del presupuesto">
            <button className="button" type="button" aria-pressed={control === "cantidad"} onClick={() => setControl("cantidad")}>Cantidad</button>
            <button className="button" type="button" aria-pressed={control === "porcentaje"} onClick={() => setControl("porcentaje")}>Porcentaje</button>
          </div>
          <label htmlFor="conexiones-estrategias">{control === "cantidad" ? "Nuevas conexiones" : "Porcentaje del límite común"}</label>
          <div className="scenario-slider">
            <input type="range" min={0} max={control === "porcentaje" ? 100 : Math.max(limite,1)} step={1} disabled={!limite}
              aria-label={control === "cantidad" ? "Ajustar conexiones" : "Ajustar porcentaje"} value={control === "porcentaje" ? proporcion : cantidad}
              onChange={(e) => (control === "porcentaje" ? setProporcion : setPresupuesto)(Number(e.target.value))} />
            <input id="conexiones-estrategias" type="number" min={0} max={control === "porcentaje" ? 100 : limite} step={1}
              value={control === "porcentaje" ? proporcion : cantidad} disabled={!limite} onChange={(e) => {
                const valor = Math.max(0, Math.trunc(Number(e.target.value)));
                if (control === "porcentaje") setProporcion(Math.min(100, valor)); else setPresupuesto(valor);
              }} />
          </div>
          <small>{numero(cantidad)} conexiones por estrategia. {base ? `${numero(base.universo_elegido)} viviendas en el universo seleccionado.` : "Consultando las capacidades censales…"}</small>
        </div>
        <div className="scenario-meta">
          <label>Ámbito de la meta<select value={ambito} onChange={(e) => setAmbito(e.target.value as Ambito)}>
            {Object.entries(rotulos).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
          </select></label>
          <label>Meta de mejora (pp)<input type="number" min={0} max={100} step={0.01} value={objetivo} placeholder="Opcional" onChange={(e) => setObjetivo(e.target.value)} /></label>
        </div>
      </div>
      {!metaValida && <p className="solution-error" role="alert">La meta debe estar entre 0 y 100 puntos porcentuales.</p>}
      {base && !limite && <p className="solution-note solution-note--attention">Al menos una estrategia se queda sin viviendas elegibles. Cambia el área, el territorio o las estrategias activas.</p>}
    </section>
    {errorBase || vigente?.error ? <ErrorState message={errorBase ?? vigente?.error ?? ""} onRetry={() => setReintento((v) => v + 1)} />
      : !vigente?.datos ? <LoadingState /> : <Resultados datos={vigente.datos} territorios={data.filas} />}
    <Evidence result="results/inteligencia/municipio_area.csv" method="Escenario aritmético y asignación determinista por municipio y área."
      denominator="Universo TIC fijo del departamento, municipio, área y selección. Elegibles: No confirmado; con dispositivo para la estrategia de equipamiento."
      variables="v19e_f, v19c_compu, v19d_celular, tot_pers y urbrur" script="backend/app/services/inteligencia_service.py"
      metric="Acceso propuesto = 100 × (con acceso observado + nuevas conexiones) ÷ universo TIC. Meta en pp: se redondea hacia arriba a una vivienda."
      interpretation="Con igual número de conexiones, el cambio departamental es idéntico. Se diferencian la distribución de las conexiones, la brecha y la población potencial."
      limitation="No se sabe qué viviendas serán conectadas. La estimación de personas aplica el promedio del grupo elegible de cada celda, como en una selección uniforme. Se omite cuando la celda no tiene conteos de personas completos o divulgables. Sin especificar nunca entra en la selección." ids="EDA-general · EDA-brecha" />
  </>;
}

function Resultados({ datos, territorios }: { datos: ComparacionEstrategias; territorios: Panorama["filas"] }) {
  const [indicador, setIndicador] = useState<Ambito | "brecha">("rural");
  const [elegido, setElegido] = useState<Estrategia | "">("");
  const escenario = datos.escenarios.find((e) => e.id === elegido) ?? datos.escenarios[0];
  const tasas = datos.escenarios.map((e) => ({ e, antes: indicador === "brecha" ? e.brecha.inicial : e.tasas[indicador].tasa_inicial,
    despues: indicador === "brecha" ? e.brecha.propuesta : e.tasas[indicador].tasa_propuesta }));
  const valores = tasas.flatMap(({ antes, despues }) => [antes, despues]).filter((v): v is number => v != null);
  const min = Math.min(...valores), max = Math.max(...valores);
  const desde = Number.isFinite(min) ? Math.floor(min - 1) : 0, hasta = Number.isFinite(max) ? Math.ceil(max + 1) : 100;
  const escala = (n: number) => 4 + (n - desde) / (hasta - desde || 1) * 92;
  const valor = indicador === "brecha" ? puntos : tasa;
  const primera = datos.escenarios[0];
  return <div className="scenario-results" aria-label="Resultados comparados">
    <section className="analysis-card scenario-chart" aria-labelledby="escenarios-titulo">
      <div className="scenario-builder-top"><div><h2 id="escenarios-titulo">Una meta, varias distribuciones</h2>
        <p>{numero(primera?.nuevas)} nuevas conexiones llevarían el acceso departamental de {tasa(primera?.tasas.departamento.tasa_inicial)} a <strong>{tasa(primera?.tasas.departamento.tasa_propuesta)}</strong> en todos los escenarios.</p></div></div>
      <div className="segment-controls" role="group" aria-label="Indicador para comparar">
        {(["rural", "urbana", "departamento", "seleccion", "brecha"] as const).map((k) => <button type="button" key={k} className="button"
          aria-pressed={indicador === k} onClick={() => setIndicador(k)}>{k === "brecha" ? "Brecha" : rotulos[k]}</button>)}
      </div>
      <div className="dumbbell-legend"><span><i /> Actual</span><span><i /> Escenario</span><small>Escala ampliada {desde} a {hasta} {indicador === "brecha" ? "pp" : "%"}</small></div>
      <ul className="scenario-dumbbell">
        {tasas.map(({ e, antes, despues }) => <li key={e.id}>
          <button type="button" aria-pressed={escenario?.id === e.id} onClick={() => setElegido(e.id)}>
            <span>{opciones[e.id]}</span>
            <span className="dumbbell-track" aria-hidden="true">{antes != null && despues != null && <>
              <i className="dumbbell-span" style={{ left: `${escala(Math.min(antes, despues))}%`, width: `${Math.abs(escala(despues) - escala(antes))}%` }} />
              <i className="dumbbell-before" style={{ left: `${escala(antes)}%` }} /><i className="dumbbell-after" style={{ left: `${escala(despues)}%` }} />
            </>}</span>
            <strong>{valor(antes)} <ArrowRight size={14} aria-hidden="true" /> {valor(despues)}</strong>
          </button>
        </li>)}
      </ul>
    </section>
    {escenario && <EscenarioDetalle escenario={escenario} territorios={territorios} />}
    <details className="analysis-card intel-disclosure"><summary>Comparación completa y regla de asignación</summary>
      <p>{datos.regla}</p>
      <DataTable title="Distribución y alcance por escenario" filename="comparacion-estrategias-conectividad"
        headers={["Estrategia", "Nuevas", "Urbanas", "Rurales", "Elegibles", "Cobertura elegible", "Personas en el universo elegible", "Personas estimadas", "La Paz", "Urbana", "Rural", "Brecha (pp)", "Pendientes"]}
        rows={datos.escenarios.map((e) => [opciones[e.id], e.nuevas, e.areas.urbana ?? 0, e.areas.rural ?? 0, e.elegibles, tasa(e.cobertura), e.personas_elegibles, e.personas_estimadas,
          tasa(e.tasas.departamento.tasa_propuesta), tasa(e.tasas.urbana.tasa_propuesta), tasa(e.tasas.rural.tasa_propuesta), puntos(e.brecha.propuesta), e.tasas.departamento.pendientes])} />
      <p>Los totales de elegibilidad se calculan para cada estrategia. La estimación de personas utiliza promedios observados entre viviendas elegibles y supone selección uniforme dentro de cada municipio y área. Identificar a las personas efectivamente beneficiadas requiere conocer las viviendas atendidas.</p>
    </details>
  </div>;
}

function EscenarioDetalle({ escenario: e, territorios }: { escenario: EscenarioEstrategia; territorios: Panorama["filas"] }) {
  const [abrirMapa, setAbrirMapa] = useState(false);
  const [municipio, setMunicipio] = useState("");
  const asignados = new Map(e.municipios.map((m) => [m.codigo, m]));
  const filasMapa = territorios.filter((f) => asignados.has(f.codigo));
  const seleccionado = asignados.get(municipio) ?? e.municipios[0];
  return <section className="analysis-card scenario-detail">
    <div className="ficha-title"><MapPin size={21} aria-hidden="true" /><div><h2>{opciones[e.id]}</h2><p>{e.nombre}</p></div></div>
    <dl className="ficha-datos">
      <div><dt>Conexiones urbanas</dt><dd>{numero(e.areas.urbana ?? 0)}</dd></div><div><dt>Conexiones rurales</dt><dd>{numero(e.areas.rural ?? 0)}</dd></div>
      <div><dt>Elegibles atendidas</dt><dd>{tasa(e.cobertura)}</dd></div><div><dt>Viviendas pendientes en la selección</dt><dd>{numero(e.tasas.seleccion.pendientes)}</dd></div>
      <div><dt>Personas en viviendas elegibles</dt><dd>{numero(e.personas_elegibles)}</dd></div><div><dt>Personas estimadas en viviendas a conectar</dt><dd>{e.personas_estimadas == null ? "—" : `≈ ${decimal(e.personas_estimadas, 0)}`}</dd></div>
    </dl>
    {e.objetivo && <p className="solution-note">Meta de {puntos(e.objetivo.incremento_pp)} en {rotulos[e.objetivo.ambito]}. Requiere {numero(e.objetivo.necesarias)} conexiones; con este escenario quedarían {numero(e.objetivo.faltan)}. {e.objetivo.factible ? "Está dentro de la capacidad elegible." : "Supera la capacidad elegible de la estrategia."}</p>}
    {e.municipios.length > 0 && <details className="solution-details"><summary>Asignación por municipio y área</summary>
      <DataTable title="Cambio en el municipio completo" filename={`asignacion-${e.id}`} headers={["Municipio", "Urbanas", "Rurales", "Actual", "Escenario", "Variación"]}
        rows={e.municipios.map((m) => [m.nombre, e.asignaciones.find((a) => a.codigo === m.codigo && a.area === "urbana")?.nuevas ?? 0,
          e.asignaciones.find((a) => a.codigo === m.codigo && a.area === "rural")?.nuevas ?? 0, tasa(m.tasa_inicial), tasa(m.tasa_propuesta), puntos(m.variacion_pp)])} />
    </details>}
    {seleccionado && <details className="solution-details" onToggle={(event) => setAbrirMapa(event.currentTarget.open)}>
      <summary>Mapa del cambio municipal</summary>
      {abrirMapa && <>
        <MapaMunicipal filas={filasMapa} nivel="municipio" elegido={seleccionado.codigo} titulo="Cambio hipotético del acceso municipal"
          medir={(fila) => asignados.get(fila.codigo)?.variacion_pp} etiqueta={puntos} seleccionar={setMunicipio} />
        <p>{seleccionado.nombre} · {numero(seleccionado.nuevas)} conexiones · {tasa(seleccionado.tasa_inicial)} a {tasa(seleccionado.tasa_propuesta)}.</p>
      </>}
    </details>}
  </section>;
}
