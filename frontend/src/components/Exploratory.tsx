import { useState } from "react";

import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import type { AreaFilter, AreaResponse, Resumen, TerritorioConectividad } from "../types/api";
import { formatNumber } from "../utils/format";
import { AwaitData, BarRows, ChartTools, DataTable, Evidence, percentage, ViewTitle } from "./AnalysisUI";
import { DistributionChart } from "./DistributionChart";
import { TerritorialGap } from "./Executive";
import { OutliersSection } from "./OutliersSection";
import { EmptyState } from "./States";

const indicators = [
  { key: "algun_internet", label: "Algún Internet", color: "#126850" },
  { key: "internet_fijo", label: "Internet fijo", color: "#195d91" },
  { key: "internet_movil", label: "Internet móvil", color: "#64499b" },
  { key: "sin_internet", label: "Sin Internet", color: "#a34c2e" },
  { key: "sin_especificar", label: "Sin especificar", color: "#536972" },
] as const;

const municipalities = {
  todos: () => api.municipios({ limit: 100, orden: "mayor", metrica: "internet", area: "todos" }),
  urbana: () => api.municipios({ limit: 100, orden: "mayor", metrica: "internet", area: "urbana" }),
  rural: () => api.municipios({ limit: 100, orden: "mayor", metrica: "internet", area: "rural" }),
};

export default function Exploratory({ summary, areas }: { summary: Resumen; areas: AreaResponse }) {
  const [area, setArea] = useState<AreaFilter>("todos");
  const [province, setProvince] = useState("");
  const [municipality, setMunicipality] = useState("");
  const [metric, setMetric] = useState<(typeof indicators)[number]["key"]>("algun_internet");
  const provinceData = useResource(api.provincias);
  const municipalityData = useResource(municipalities[area]);
  const outliers = useResource(api.outliers);
  const current = indicators.find((item) => item.key === metric) ?? indicators[0];
  const byArea = areas.items.find((item) => item.area.toLowerCase() === area);
  const overview = byArea ?? summary;
  const reset = () => { setArea("todos"); setProvince(""); setMunicipality(""); setMetric("algun_internet"); };
  const inProvince = (municipalityData.data?.items ?? []).filter((item) => !province || item.provincia_codigo === province);
  const filtered = inProvince.filter((item) => !municipality || item.codigo === municipality);

  return <>
    <ViewTitle phase="Análisis exploratorio" title="El acceso móvil alcanza a más viviendas que el fijo">
      Compara modalidades y explora la distribución municipal. Los filtros actúan sobre el ranking, la distribución y la tabla de la selección.
    </ViewTitle>
    <div className="filter-bar" aria-label="Filtros territoriales">
      <label><span id="eda-area">Área</span><select aria-labelledby="eda-area" value={area} onChange={(event) => { setArea(event.target.value as AreaFilter); setMunicipality(""); }}>
        <option value="todos">Todas las áreas</option><option value="urbana">Urbana</option><option value="rural">Rural</option>
      </select></label>
      <label><span id="eda-provincia">Provincia</span><select aria-labelledby="eda-provincia" value={province} onChange={(event) => { setProvince(event.target.value); setMunicipality(""); }}>
        <option value="">Todas las provincias</option>
        {provinceData.data?.items.map((item) => <option key={item.codigo} value={item.codigo}>{item.nombre}</option>)}
      </select></label>
      <label><span id="eda-municipio">Municipio</span><select aria-labelledby="eda-municipio" value={municipality} disabled={!municipalityData.data} onChange={(event) => setMunicipality(event.target.value)}>
        <option value="">Todos los municipios</option>
        {[...inProvince].sort((a, b) => (a.nombre ?? "").localeCompare(b.nombre ?? "", "es-BO"))
          .map((item) => <option key={item.codigo} value={item.codigo}>{item.nombre}</option>)}
      </select></label>
      <label><span id="eda-indicador">Indicador</span><select aria-labelledby="eda-indicador" value={metric} onChange={(event) => setMetric(event.target.value as typeof metric)}>
        {indicators.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}
      </select></label>
      <button type="button" className="button button--subtle" onClick={reset}>Reiniciar filtros</button>
      {municipalityData.data && <p className="filter-status" role="status">{formatNumber(filtered.length)} municipios en la selección</p>}
    </div>
    <div className="analysis-split">
      <article className="analysis-card">
        <h2>Acceso, ausencia y respuestas sin especificar</h2>
        <p>Los porcentajes de fijo y móvil se superponen. Algún Internet, ausencia y sin especificar son categorías excluyentes.</p>
        <ChartTools title="Modalidades y respuestas según el área" source="INE · results/resumen_eda.json" filename="acceso-modalidades">
          <BarRows items={indicators.map((item) => ({ label: item.label, color: item.color, value: overview[item.key].porcentaje }))}
            label="Porcentaje de viviendas TIC por modalidad y respuesta" />
        </ChartTools>
        <Evidence result="results/resumen_eda.json · results/tablas/comparacion.csv" method="EDA y codificación censal · src/pipeline.py"
          denominator="Viviendas TIC del área seleccionada" limitation="Una vivienda puede contar en fijo y móvil. Las respuestas sin especificar no se suman a las negativas."
          ids="EDA-general · EDA-fijo · EDA-movil · EDA-no_respuesta" />
      </article>
      <TerritorialGap areas={areas} />
    </div>
    <AwaitData resource={provinceData}>{(provinces) => <>
      <article className="analysis-card">
        <div className="card-heading"><h2>Las provincias muestran coberturas distintas</h2><span className="context-chip">Todo el departamento</span></div>
        <ChartTools title="Distribución provincial del acceso" source="INE · results/tablas/provincias.csv" filename="distribucion-provincial">
          <BarRows label={current.label + " por provincia"} items={[...provinces.items]
            .sort((a, b) => b[metric].porcentaje - a[metric].porcentaje).slice(0, 8)
            .map((item) => ({ label: item.nombre ?? item.codigo, value: item[metric].porcentaje, color: current.color }))} />
        </ChartTools>
        <p className="insight-line">La figura muestra las ocho tasas más altas. La tabla reúne todas las provincias y sus viviendas TIC.</p>
        <Evidence result="results/tablas/provincias.csv" method="Agregación ponderada por viviendas · src/pipeline.py"
          denominator="Universo TIC de cada provincia" limitation="Una tasa provincial puede ocultar diferencias entre municipios de una misma provincia." ids="EDA-provincias" />
        <details className="evidence"><summary>Ver todas las provincias</summary>
          <DataTable title="Cobertura provincial" filename="conectividad-provincial" headers={["Provincia", "Viviendas TIC", current.label + " (%)"]}
            rows={provinces.items.map((item) => [item.nombre ?? item.codigo, item.total, item[metric].porcentaje])}
            formatted={(row, col) => col === 1 ? formatNumber(Number(row[col])) : col === 2 ? percentage(Number(row[col])) : row[col]} />
        </details>
      </article>
    </>}</AwaitData>
    <AwaitData resource={municipalityData}>{() => <MunicipalExploration rows={filtered} metric={current} area={area} />}</AwaitData>
    <AwaitData resource={outliers}>{(data) => <>
      <OutliersSection outliers={data} />
      {data.items[0] && <p className="insight-line">El IQR de la tasa municipal general es {percentage(data.items[0].iqr)}. El análisis atípico se calcula sobre todo el departamento y se mantiene aparte de los filtros.</p>}
      <Evidence result="results/tablas/outliers.csv · results/tablas/limites_iqr.csv" method="Regla de Tukey · src/mining.py"
        denominator="Una tasa de algún Internet por municipio" limitation="Un valor extremo orienta una revisión y puede corresponder a un municipio real de cobertura alta." ids="EDA-municipios" />
    </>}</AwaitData>
  </>;
}

function MunicipalExploration({ rows, metric, area }: {
  rows: TerritorioConectividad[]; metric: (typeof indicators)[number]; area: AreaFilter;
}) {
  if (!rows.length) return <EmptyState message="La combinación de filtros no contiene observaciones." />;
  const sorted = [...rows].sort((a, b) => b[metric.key].porcentaje - a[metric.key].porcentaje);
  const points = sorted.map((item) => ({ codigo: item.codigo, nombre: item.nombre ?? item.codigo, valor: item[metric.key].porcentaje }));
  const mid = Math.floor(points.length / 2);
  const median = points.length % 2 ? points[mid]!.valor : (points[mid - 1]!.valor + points[mid]!.valor) / 2;
  const source = area === "todos" ? "results/tablas/municipios.csv" : "results/tablas/municipios_area.csv";
  return <>
    <div className="analysis-split">
      {[{ title: "Municipios con las tasas más altas", items: sorted.slice(0, 10) },
        { title: "Municipios con las tasas más bajas", items: sorted.slice(-10).reverse() }].map(({ title, items }, i) => (
        <article className="analysis-card" key={title}>
          <h2>{title}</h2><p>{metric.label} · hasta 10 observaciones por extremo.</p>
          <ChartTools title={title} source={"INE · " + source} filename={i ? "ranking-inferior" : "ranking-superior"}>
            <BarRows label={title} items={items.map((item) => ({ label: item.nombre ?? item.codigo, value: item[metric.key].porcentaje, color: metric.color }))} />
          </ChartTools>
        </article>
      ))}
    </div>
    <div className="analysis-split">
      <ChartTools title="Distribución municipal de conectividad" source={"INE · " + source} filename="distribucion-municipal"
        legend={["X: intervalos de porcentaje · Y: número de municipios", "Indicador: " + metric.label]}>
        <DistributionChart distribution={{ metrica: "internet", area, items: points, mediana: median }} color={metric.color} />
      </ChartTools>
      <article className="analysis-card">
        <h2>Una tasa resume un territorio</h2>
        <p>El ranking identifica extremos. La distribución muestra cuántos municipios caen en cada intervalo de tasas.</p>
        <p className="insight-line"><strong>{percentage(median)}</strong> es la mediana para {metric.label.toLocaleLowerCase("es-BO")} en la selección.</p>
        <Evidence result={source + " · results/tablas/correspondencia_geografica.csv"} method="Ordenación por tasa e histograma por intervalos · src/pipeline.py y React"
          denominator="Viviendas TIC de cada municipio y área. Cada municipio pesa una vez en el histograma."
          limitation="Comparar tasas no sustituye revisar los conteos de viviendas en territorios de tamaños distintos." ids="EDA-municipios" />
      </article>
    </div>
    <DataTable title="Resultados municipales filtrados" filename="conectividad-municipal" headers={["Municipio", "Código", "Viviendas TIC", ...indicators.map((item) => item.label + " (%)")]}
      rows={sorted.map((item) => [item.nombre ?? item.codigo, item.codigo, item.total, ...indicators.map((indicator) => item[indicator.key].porcentaje)])}
      formatted={(row, col) => col === 2 ? formatNumber(Number(row[col])) : col > 2 ? percentage(Number(row[col])) : row[col]} />
  </>;
}
