import { ArrowLeftRight, ArrowRight, Building2, House, Map, MapPin, Router, Smartphone, TrendingUp, Wifi } from "lucide-react";

import type { AreaResponse, Resumen } from "../types/api";
import { formatNumber } from "../utils/format";
import { ChartTools, decimal, Evidence, percentage, usePlotWidth } from "./AnalysisUI";

const SCALE = [0, 25, 50, 75, 100];

export function TerritorialGap({ areas, showGap = true }: { areas: AreaResponse; showGap?: boolean }) {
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
    <div className="card-heading"><div><h2>Acceso urbano y rural</h2><p>Viviendas con algún acceso a Internet, por área</p></div>
      {showGap && <strong className="gap-result">{decimal(areas.brecha_urbano_rural_pp)} <abbr title="puntos porcentuales">pp</abbr></strong>}
    </div>
    <ChartTools title={title} source="INE · Censo 2024 · results/tablas/areas.csv" filename="brecha-urbano-rural">
      <div ref={ref} className="chart-canvas">
      <svg data-graphic="gap" viewBox={"0 0 " + width + " 176"} role="img" aria-label={rows.map(({ label, area }) => label + " " + percentage(area.algun_internet.porcentaje)).join(", ")}>
        <title>Tasas comparadas sobre la misma escala de 0 a 100 %</title>
        {SCALE.map((mark) => <g key={mark}>
          <line x1={x(mark)} x2={x(mark)} y1="30" y2="143" stroke="#c9d5d0" strokeDasharray={mark ? "3 5" : undefined} />
          <text x={x(mark)} y="166" textAnchor="middle" fontSize={width < 390 ? "12" : "14"} fill="#49616a">{mark} %</text>
        </g>)}
        {rows.map(({ area, label, color }, index) => {
          const value = area.algun_internet.porcentaje;
          const y = index * 59 + 32;
          return <g key={label} tabIndex={0} aria-label={label + ": " + percentage(value) + " de " + formatNumber(area.total) + " viviendas TIC"}>
            <title>{label} · {percentage(value)} · {formatNumber(area.total)} viviendas TIC</title>
            <text x={origin} y={y} fontSize={width < 390 ? "16" : "19"} fontWeight="700" fill="#172a31">{label}</text>
            <rect x={origin} y={y + 9} width={x(value) - origin} height="23" rx="5" fill={color} />
            <text x={x(value) + 7} y={y + 27} fontSize={width < 390 ? "16" : "19"} fontWeight="740" fill={color}>{percentage(value)}</text>
          </g>;
        })}
      </svg>
      </div>
    </ChartTools>
    <Evidence result="results/tablas/areas.csv" method="Agregación de viviendas por área · notebooks/EDA_Internet_LaPaz.ipynb · src/pipeline.py"
      denominator="Viviendas TIC de cada área, incluidas las respuestas sin especificar"
      limitation="Hallazgo individual de Limber Soto Cazu. Las tasas describen una diferencia de acceso."
      ids="EDA-urbana · EDA-rural · EDA-brecha" />
  </article>;
}

export function Executive({ summary, areas, municipalities, date }: {
  summary: Resumen; areas: AreaResponse; municipalities: number; date?: string;
}) {
  const metrics = [
    { label: "Con acceso a Internet", value: percentage(summary.algun_internet.porcentaje), detail: `${formatNumber(summary.algun_internet.cantidad)} viviendas con acceso`, icon: Wifi, tone: "green" },
    { label: "Brecha urbano-rural", value: `${decimal(areas.brecha_urbano_rural_pp)} pp`, detail: "Diferencia en puntos porcentuales", icon: ArrowLeftRight, tone: "rust" },
    { label: "Viviendas analizadas", value: formatNumber(summary.registros_validos), detail: "Universo censal TIC", icon: Building2, tone: "blue" },
    { label: "Municipios analizados", value: formatNumber(municipalities), detail: "Departamento de La Paz", icon: Map, tone: "olive" },
  ];
  const tools = [
    { href: "#simulador-conectividad", title: "Simulador de conectividad", description: "Responde siete preguntas y compara lo que estiman los dos modelos para una vivienda.", icon: House, tone: "green" },
    { href: "#priorizacion-intervenciones", title: "Priorizar municipios", description: "Consulta dónde hay más viviendas sin Internet, por cantidad o por porcentaje.", icon: MapPin, tone: "rust" },
    { href: "#simulacion-impacto", title: "Simular impacto", description: "Calcula cuánto cambiaría el acceso si se conectaran más viviendas.", icon: TrendingUp, tone: "blue" },
  ];
  return <>
    <header className="dashboard-hero">
      <div className="hero-copy">
        <h1>Conectividad digital en La&nbsp;Paz</h1>
        <p>Consulta el acceso a Internet fijo y móvil en las viviendas de La Paz según el Censo 2024.</p>
        <a className="button hero-cta" href="#inteligencia-territorial"><Map size={18} aria-hidden="true" /> Explorar necesidad territorial <ArrowRight size={17} aria-hidden="true" /></a>
      </div>
      <figure className="hero-photo">
        <img src="/fotos/la-paz.webp" width={1500} height={844} alt="La ciudad de La Paz desde El Alto, con el Illimani al fondo" fetchPriority="high" />
        <figcaption className="photo-credit">
          <span><MapPin size={15} aria-hidden="true" /> La Paz desde El Alto · foto referencial</span>
          <span><a href="https://commons.wikimedia.org/wiki/File:Vista_de_la_ciudad_de_La_Paz.jpg">KalaVERITA</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es">CC BY-SA 4.0</a></span>
        </figcaption>
      </figure>
    </header>
    <dl className="home-metrics" aria-label="Indicadores de conectividad">
      {metrics.map(({ label, value, detail, icon: Icon, tone }) => <div className="home-metric" key={label}>
        <span className="dashboard-icon" data-tone={tone}><Icon size={20} aria-hidden="true" /></span>
        <div><dt>{label}</dt><dd>{value}<small>{detail}</small></dd></div>
      </div>)}
    </dl>
    <div className="executive-grid">
      <TerritorialGap areas={areas} showGap={false} />
      <section className="analysis-card executive-reading" aria-labelledby="modalidades">
        <figure className="territory-photo">
          <img src="/fotos/yumani.webp" width={900} height={598} alt="Terrazas agrícolas y viviendas de Yumani, en la Isla del Sol" loading="lazy" />
          <figcaption className="photo-credit">
            <span><MapPin size={14} aria-hidden="true" /> Yumani, Isla del Sol · referencial</span>
            <span><a href="https://commons.wikimedia.org/wiki/File:Isla_del_Sol_01.jpg">LBM1948</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.es">CC BY-SA 4.0</a></span>
          </figcaption>
        </figure>
        <h2 id="modalidades">Modalidades de acceso</h2>
        <dl className="mode-stats">
          <div><dt><Smartphone size={17} aria-hidden="true" /> Móvil</dt><dd>{percentage(summary.internet_movil.porcentaje)}</dd></div>
          <div><dt><Router size={17} aria-hidden="true" /> Fijo</dt><dd>{percentage(summary.internet_fijo.porcentaje)}</dd></div>
        </dl>
        <p>Una vivienda puede declarar ambas modalidades.</p>
        <Evidence result="results/resumen_eda.json · results/tablas/municipios.csv" date={date}
          method="Se cuentan las viviendas que declararon algún acceso y se divide por el universo TIC. Una vivienda puede declarar acceso fijo y móvil."
          denominator="Viviendas particulares con personas presentes, incluidas las respuestas sin especificar."
          limitation="El censo registra acceso declarado. La medición de velocidad, continuidad y costo requiere otros datos."
          ids="EDA-universo · EDA-general · EDA-municipios · EDA-fijo · EDA-movil" />
      </section>
    </div>
    <section className="home-tools" aria-labelledby="herramientas">
      <h2 id="herramientas">Herramientas de diagnóstico</h2>
      <div className="home-tools-grid">
        {tools.map(({ href, title, description, icon: Icon, tone }) => <a href={href} className="tool-card" key={href}>
          <span className="dashboard-icon" data-tone={tone}><Icon size={22} aria-hidden="true" /></span>
          <ArrowRight className="tool-arrow" size={20} aria-hidden="true" />
          <h3>{title}</h3><p>{description}</p>
        </a>)}
      </div>
      <div className="analysis-route-links" aria-label="Resultados de los modelos">
        <a href="#comparacion">Comparar clasificadores</a><a href="#regresion">Ver errores municipales</a><a href="#segmentacion">Explorar perfiles de conectividad</a>
      </div>
    </section>
  </>;
}
