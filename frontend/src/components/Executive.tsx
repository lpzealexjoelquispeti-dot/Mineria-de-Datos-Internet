import { Building2, ChartNoAxesColumnIncreasing, House, Radio, Wifi } from "lucide-react";

import type { AreaResponse, Resumen } from "../types/api";
import { formatNumber } from "../utils/format";
import { ChartTools, decimal, Evidence, percentage } from "./AnalysisUI";

export function TerritorialGap({ areas, compact = false }: { areas: AreaResponse; compact?: boolean }) {
  const urban = areas.items.find((row) => row.area === "Urbana");
  const rural = areas.items.find((row) => row.area === "Rural");
  if (!urban || !rural) return null;
  const rows = [
    { area: urban, label: "Área urbana", color: "#08766d" },
    { area: rural, label: "Área rural", color: "#a84e23" },
  ];
  const title = "El acceso cae al pasar del área urbana a la rural";
  return <article className={"analysis-card gap-card" + (compact ? " gap-card--compact" : "")}>
    <div className="card-heading">
      <div><p className="eyebrow">Brecha territorial</p><h2>{title}</h2></div>
      <span className="context-chip">Algún Internet</span>
    </div>
    <ChartTools title={title} source="INE · Censo 2024 · results/tablas/areas.csv" filename="brecha-urbano-rural">
      <svg data-graphic="gap" viewBox="0 0 660 211" role="img" aria-label={rows.map(({ label, area }) => label + " " + percentage(area.algun_internet.porcentaje)).join(", ")}>
        {rows.map(({ area, label, color }, index) => {
          const value = area.algun_internet.porcentaje;
          const y = index * 76 + 31;
          return <g key={label} tabIndex={0}>
            <title>{label} · {percentage(value)} · {formatNumber(area.total)} viviendas TIC</title>
            <text x="0" y={y} fontSize="19" fontWeight="700" fill="#192f48">{label}</text>
            <text x="655" y={y} textAnchor="end" fontSize="23" fontWeight="750" fill={color}>{percentage(value)}</text>
            <rect x="0" y={y + 14} width="655" height="16" rx="8" fill="#e7edf2" />
            <rect x="0" y={y + 14} width={value * 6.55} height="16" rx="8" fill={color} />
          </g>;
        })}
        {[0, 25, 50, 75, 100].map((mark) => <text key={mark} x={mark * 6.55}
          y="184" textAnchor={mark === 0 ? "start" : mark === 100 ? "end" : "middle"} fontSize="16" fill="#52677d">{mark} %</text>)}
        <text x="0" y="208" fill="#52677d" fontSize="15">Porcentaje del universo TIC de cada área</text>
      </svg>
    </ChartTools>
    <p className="insight-line"><strong>{decimal(areas.brecha_urbano_rural_pp)} pp</strong> separan ambas tasas. Priorizar el diagnóstico rural permite investigar dónde se concentra la menor cobertura.</p>
    <Evidence result="results/tablas/areas.csv" method="Agregación de viviendas por área · notebooks/EDA_Internet_LaPaz.ipynb · src/pipeline.py"
      denominator="Viviendas TIC de cada área, incluidas las respuestas sin especificar"
      limitation="Hallazgo individual de Limber Soto Cazu. La diferencia es descriptiva y no establece sus causas."
      ids="EDA-urbana · EDA-rural · EDA-brecha" />
  </article>;
}

export function Executive({ summary, areas, municipalities, date }: {
  summary: Resumen; areas: AreaResponse; municipalities: number; date?: string;
}) {
  const indicators = [
    { label: "Universo TIC", value: formatNumber(summary.registros_validos), icon: House, detail: "Viviendas particulares con personas presentes" },
    { label: "Municipios analizados", value: formatNumber(municipalities), icon: Building2, detail: "Cobertura territorial del estudio" },
    { label: "Algún acceso a Internet", value: percentage(summary.algun_internet.porcentaje), icon: Wifi, detail: "Internet fijo, móvil o ambos" },
    { label: "Brecha urbano-rural", value: decimal(areas.brecha_urbano_rural_pp) + " pp", icon: ChartNoAxesColumnIncreasing, detail: "Diferencia en algún acceso a Internet" },
  ];
  return <>
    <section className="executive-hero">
      <div className="hero-copy">
        <p className="eyebrow"><span /> Censo de Población y Vivienda 2024</p>
        <h1>Conectividad digital<br /> en <em>La Paz</em></h1>
        <p>¿Dónde se concentra el acceso a Internet y qué características ayudan a entender las diferencias entre viviendas y municipios?</p>
        <a className="button button--hero" href="#exploratorio">Explorar los resultados</a>
      </div>
      <div className="hero-signal" aria-hidden="true">
        <div className="signal-grid" />
        <div className="signal-ring signal-ring--outer" />
        <div className="signal-ring signal-ring--middle" />
        <div className="signal-ring signal-ring--inner" />
        <Radio size={74} strokeWidth={1.25} />
      </div>
    </section>
    <section className="headline-kpis" aria-label="Indicadores principales">
      {indicators.map(({ label, value, detail, icon: Icon }) => <article key={label}>
        <div className="kpi-label"><Icon size={18} aria-hidden="true" />{label}</div>
        <strong>{value}</strong><span>{detail}</span>
      </article>)}
    </section>
    <div className="executive-grid">
      <TerritorialGap areas={areas} compact />
      <article className="analysis-card executive-reading">
        <div className="reading-icon"><Radio size={21} aria-hidden="true" /></div>
        <p className="eyebrow">Lectura ejecutiva</p>
        <h2>La conectividad cambia según el territorio</h2>
        <p>El acceso móvil alcanza al <strong>{percentage(summary.internet_movil.porcentaje)}</strong> de las viviendas TIC. El fijo llega al <strong>{percentage(summary.internet_fijo.porcentaje)}</strong>.</p>
        <p>Separar cobertura, predicción y perfiles municipales permite decidir qué territorios estudiar y qué datos adicionales hacen falta.</p>
        <a href="#hallazgos">Ver hallazgos y recomendaciones</a>
        <Evidence result="results/resumen_eda.json · results/tablas/municipios.csv" date={date}
          method="Análisis exploratorio censal · src/pipeline.py" denominator="Universo TIC departamental y municipios con observaciones"
          limitation="El censo registra acceso declarado. No mide velocidad, continuidad ni costo del servicio."
          ids="EDA-universo · EDA-general · EDA-municipios · EDA-fijo · EDA-movil" />
      </article>
    </div>
  </>;
}
