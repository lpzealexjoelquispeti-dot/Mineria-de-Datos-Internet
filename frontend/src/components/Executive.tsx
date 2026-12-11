import type { AreaResponse, Resumen } from "../types/api";
import { formatNumber } from "../utils/format";
import { ChartTools, decimal, Evidence, percentage, usePlotWidth, ViewTitle } from "./AnalysisUI";

const SCALE = [0, 25, 50, 75, 100];

export function TerritorialGap({ areas }: { areas: AreaResponse }) {
  const { ref, width } = usePlotWidth();
  const urban = areas.items.find((row) => row.area === "Urbana");
  const rural = areas.items.find((row) => row.area === "Rural");
  if (!urban || !rural) return null;
  const rows = [
    { area: urban, label: "Urbana", color: "#195d91" },
    { area: rural, label: "Rural", color: "#a34c2e" },
  ];
  const title = "El acceso urbano supera al rural";
  const origin = width < 390 ? 21 : 40;
  const x = (value: number) => origin + value * (width - origin - 77) / 100;
  return <article className="analysis-card gap-card">
    <div className="card-heading"><div><h2>{title}</h2><p>Viviendas TIC con algún Internet, por área</p></div>
      <strong className="gap-result">{decimal(areas.brecha_urbano_rural_pp)} <abbr title="puntos porcentuales">pp</abbr></strong>
    </div>
    <ChartTools title={title} source="INE · Censo 2024 · results/tablas/areas.csv" filename="brecha-urbano-rural">
      <div ref={ref} className="chart-canvas">
      <svg data-graphic="gap" viewBox={"0 0 " + width + " 210"} role="img" aria-label={rows.map(({ label, area }) => label + " " + percentage(area.algun_internet.porcentaje)).join(", ")}>
        <title>Tasas comparadas sobre la misma escala de 0 a 100 %</title>
        {SCALE.map((mark) => <g key={mark}>
          <line x1={x(mark)} x2={x(mark)} y1="43" y2="168" stroke="#c9d5d0" strokeDasharray={mark ? "3 5" : undefined} />
          <text x={x(mark)} y="192" textAnchor="middle" fontSize={width < 390 ? "13" : "16"} fill="#49616a">{mark} %</text>
        </g>)}
        {rows.map(({ area, label, color }, index) => {
          const value = area.algun_internet.porcentaje;
          const y = index * 68 + 47;
          return <g key={label} tabIndex={0} aria-label={label + ": " + percentage(value) + " de " + formatNumber(area.total) + " viviendas TIC"}>
            <title>{label} · {percentage(value)} · {formatNumber(area.total)} viviendas TIC</title>
            <text x={origin} y={y} fontSize={width < 390 ? "16" : "19"} fontWeight="700" fill="#172a31">{label}</text>
            <rect x={origin} y={y + 9} width={x(value) - origin} height="23" rx="2" fill={color} />
            <text x={x(value) + 7} y={y + 27} fontSize={width < 390 ? "16" : "19"} fontWeight="740" fill={color}>{percentage(value)}</text>
          </g>;
        })}
      </svg>
      </div>
    </ChartTools>
    <p className="insight-line">La brecha orienta el diagnóstico rural.</p>
    <Evidence result="results/tablas/areas.csv" method="Agregación de viviendas por área · notebooks/EDA_Internet_LaPaz.ipynb · src/pipeline.py"
      denominator="Viviendas TIC de cada área, incluidas las respuestas sin especificar"
      limitation="Hallazgo individual de Limber Soto Cazu. Las tasas describen una diferencia de acceso."
      ids="EDA-urbana · EDA-rural · EDA-brecha" />
  </article>;
}

export function Executive({ summary, areas, municipalities, date }: {
  summary: Resumen; areas: AreaResponse; municipalities: number; date?: string;
}) {
  return <>
    <ViewTitle phase="Resumen ejecutivo" title="Conectividad digital en La Paz">
      Censo de Población y Vivienda 2024 · Acceso a Internet fijo y móvil.
    </ViewTitle>
    <div className="executive-grid">
      <TerritorialGap areas={areas} />
      <section className="analysis-card executive-reading" aria-label="Cobertura departamental">
        <h2>Métrica base departamental</h2>
        <dl className="executive-statistics">
          <div><dt>Con algún Internet</dt><dd>{percentage(summary.algun_internet.porcentaje)}</dd></div>
          <div><dt>Viviendas TIC</dt><dd>{formatNumber(summary.registros_validos)}</dd></div>
          <div><dt>Municipios analizados</dt><dd>{formatNumber(municipalities)}</dd></div>
        </dl>
        <p>{formatNumber(summary.algun_internet.cantidad)} viviendas con algún acceso ÷ {formatNumber(summary.registros_validos)} viviendas TIC.</p>
        <p>Internet móvil <strong>{percentage(summary.internet_movil.porcentaje)}</strong> · Fijo <strong>{percentage(summary.internet_fijo.porcentaje)}</strong></p>
        <a href="#exploratorio">Explorar por municipio y área</a>
        <Evidence result="results/resumen_eda.json · results/tablas/municipios.csv" date={date}
          method="Análisis exploratorio censal · src/pipeline.py" denominator="Universo TIC departamental y municipios con observaciones"
          limitation="El censo registra acceso declarado. La medición de velocidad, continuidad y costo requiere otros datos."
          ids="EDA-universo · EDA-general · EDA-municipios · EDA-fijo · EDA-movil" />
      </section>
    </div>
    <div className="analysis-route-links" aria-label="Recorrido de la demostración">
      <a href="#simulador-conectividad">Estimar acceso de una vivienda</a>
      <a href="#priorizacion-intervenciones">Priorizar intervenciones</a>
      <a href="#simulacion-impacto">Simular nuevas conexiones</a>
      <a href="#comparacion">Comparar predicciones de viviendas</a>
      <a href="#regresion">Ver errores municipales</a>
      <a href="#segmentacion">Explorar perfiles de conectividad</a>
    </div>
  </>;
}
