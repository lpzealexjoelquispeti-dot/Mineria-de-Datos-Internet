import { useState } from "react";

import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import type { ClusterProfile, KMeansResponse } from "../types/api";
import { formatNumber } from "../utils/format";
import { AwaitData, BarRows, ChartTools, DataTable, decimal, Evidence, percentage, ViewTitle, XYPlot, type ChartSeries } from "./AnalysisUI";

const COLORS = ["#08766d", "#a84e23", "#6956a3", "#235e9a", "#64748b"];
const PERCENT_TICKS = [0, 25, 50, 75, 100];

export function KMeansSection() {
  const clusters = useResource(api.kmeans);
  return <>
    <ViewTitle phase="Segmentación K-Means" title="Las tasas de acceso revelan perfiles municipales">
      Cada municipio se representa por su porcentaje de Internet fijo y móvil. El agrupamiento descubre similitudes sin una variable objetivo.
    </ViewTitle>
    <AwaitData resource={clusters}>{(data) => <Clusters data={data} />}</AwaitData>
  </>;
}

function profileName(profile: ClusterProfile, all: ClusterProfile[]) {
  const sorted = [...all].sort((left, right) => left.pct_algun - right.pct_algun);
  if (sorted[0]?.perfil === profile.perfil) return "Menor acceso medio";
  if (sorted.at(-1)?.perfil === profile.perfil) return "Mayor acceso medio";
  return "Acceso medio intermedio";
}

function Clusters({ data }: { data: KMeansResponse }) {
  const [profile, setProfile] = useState("");
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState("name");
  const all = data.perfiles;
  const colors = new Map(all.map((item, index) => [item.perfil, COLORS[index % COLORS.length]]));
  const groups = all.filter((item) => !profile || String(item.perfil) === profile);
  const filtered = data.municipios.filter((item) => groups.some((group) => group.perfil === item.perfil) &&
    (item.municipio + " " + item.municipio_codigo).toLocaleLowerCase("es-BO").includes(search.trim().toLocaleLowerCase("es-BO")));
  const sorted = [...filtered].sort((left, right) => order === "coverage" ? right.pct_algun - left.pct_algun :
    left.municipio.localeCompare(right.municipio, "es-BO"));
  const xTicks = data.evaluacion.map((row) => row.k);
  const inertias = data.evaluacion.map((row) => row.inercia);
  const scaleStep = Math.max(1, Math.ceil(Math.max(...inertias) / 5));
  const metrics = [
    {
      metric: "inercia" as const, name: "El descenso de la inercia se suaviza",
      mark: data.k_codo, markName: "Codo geométrico", format: "Inercia",
      ticks: [0, 1, 2, 3, 4, 5].map((i) => i * scaleStep),
      note: "La inercia disminuye al aumentar k. El codo resume dónde se reduce el beneficio de añadir otro grupo.",
    },
    {
      metric: "silueta" as const, name: "La silueta elige k = " + data.k_seleccionado,
      mark: data.k_seleccionado, markName: "Máximo de silueta", format: "Silueta media",
      ticks: data.evaluacion.some((row) => row.silueta < 0) ? [-1, -0.5, 0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1],
      note: "La silueta compara cohesión y separación. Un valor alto describe la partición observada en estas variables.",
    },
  ];
  const scatter: ChartSeries[] = groups.map((group) => ({
    name: "Perfil " + group.perfil, color: colors.get(group.perfil)!, kind: "dots",
    points: filtered.filter((row) => row.perfil === group.perfil).map((row) => ({
      x: row.pct_fijo, y: row.pct_movil, label: row.municipio + " · fijo " + percentage(row.pct_fijo) + " · móvil " + percentage(row.pct_movil),
    })),
  }));
  scatter.push({
    name: "Centroides", color: "#173552", kind: "center",
    points: groups.map((item) => ({ x: item.pct_fijo, y: item.pct_movil,
      label: "Centroide del perfil " + item.perfil + " · fijo " + percentage(item.pct_fijo) + " · móvil " + percentage(item.pct_movil) })),
  });
  return <>
    <div className="headline-kpis headline-kpis--three">
      {[
        ["Municipios", formatNumber(data.municipios_analizados), "Cada municipio pesa una vez"],
        ["Grupos seleccionados", String(data.k_seleccionado), "Mayor silueta media"],
        ["Silueta media", decimal(data.silueta_media, 3), "Rango teórico de −1 a 1"],
      ].map(([label, value, info]) => <article key={label}><div className="kpi-label">{label}</div><strong>{value}</strong><span>{info}</span></article>)}
    </div>
    <div className="analysis-split">
      {metrics.map(({ metric, name, mark, markName, format, ticks, note }) => {
        const series: ChartSeries[] = [{ name: format, color: "#08766d", points: data.evaluacion.map((row) => ({ x: row.k, y: row[metric] })) }];
        const chosen = data.evaluacion.find((row) => row.k === mark);
        if (chosen) series.push({ name: markName, color: "#a84e23", kind: "center", points: [{ x: chosen.k, y: chosen[metric], label: markName + " · k = " + chosen.k }] });
        return <article className="analysis-card" key={metric}><h2>{name}</h2>
          <ChartTools title={name} filename={"kmeans-" + metric} source="INE · results/modelado/kmeans_evaluacion.csv">
            <XYPlot title={name} xTicks={xTicks} yTicks={ticks} xLabel="Número de grupos (k)" yLabel={format} series={series} />
          </ChartTools>
          <p className="insight-line">{note}</p>
        </article>;
      })}
    </div>
    <Evidence result="results/modelado/kmeans_evaluacion.csv" method={data.estandarizacion + " " + data.criterio_seleccion + " · src/kmeans.py · notebooks/H4_1_KMeans_Internet_LaPaz.ipynb"}
      denominator={data.unidad} limitation="El codo es una referencia geométrica. La decisión publicada usa la silueta y depende de las variables seleccionadas." ids="H41-k · H41-silueta · H41-inercia" />
    <section className="analysis-card">
      <h2>El acceso fijo y móvil separa los segmentos</h2>
      <p>Cada punto es un municipio. Los rombos son los centroides expresados en las tasas originales.</p>
      <div className="filter-bar">
        <label>Perfil<select value={profile} onChange={(event) => setProfile(event.target.value)}>
          <option value="">Todos los perfiles</option>
          {all.map((item) => <option key={item.perfil} value={item.perfil}>Perfil {item.perfil} · {profileName(item, all)}</option>)}
        </select></label>
        <label>Buscar municipio<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
        <label>Ordenar tabla<select value={order} onChange={(event) => setOrder(event.target.value)}>
          <option value="name">Municipio (A–Z)</option><option value="coverage">Mayor acceso primero</option>
        </select></label>
        <button className="button button--subtle" onClick={() => { setProfile(""); setSearch(""); setOrder("name"); }}>Reiniciar filtros</button>
        <span role="status" className="filter-status">{formatNumber(filtered.length)} de {formatNumber(data.municipios_analizados)} municipios</span>
      </div>
      <ChartTools title="Internet fijo y móvil por segmento municipal" filename="kmeans-segmentos" source="INE · results/modelado/kmeans_municipios.csv y kmeans_perfiles.csv">
        <XYPlot title="Dispersión municipal y centroides" xTicks={PERCENT_TICKS} yTicks={PERCENT_TICKS} xUnit=" %" yUnit=" %"
          xLabel="Viviendas con Internet fijo (%)" yLabel="Viviendas con Internet móvil (%)" series={scatter} />
      </ChartTools>
      <p className="insight-line">Los centroides resumen las tasas medias del segmento. Una media de municipios no equivale a una tasa ponderada por viviendas.</p>
      <Evidence result="results/modelado/kmeans_municipios.csv · results/modelado/kmeans_perfiles.csv" method="Segmentación no supervisada y centroides · src/kmeans.py"
        denominator="Universo TIC de cada municipio para las tasas. Cada municipio pesa una vez para el perfil."
        limitation="Los grupos describen similitudes de conectividad. No confirman causalidad ni una tipología permanente." ids="H41-P1-* · H41-P2-*" />
    </section>
    <div className="analysis-split">
      {all.map((item) => <article className="analysis-card profile-card" key={item.perfil} style={{ borderTopColor: colors.get(item.perfil) }}>
        <div className="card-heading"><div><p className="eyebrow">Perfil {item.perfil}</p><h2>{profileName(item, all)}</h2></div>
          <span className="context-chip">{formatNumber(item.municipios)} municipios</span></div>
        <ChartTools title={"Tasas medias del perfil " + item.perfil} source="INE · results/modelado/kmeans_perfiles.csv" filename={"kmeans-perfil-" + item.perfil}>
          <BarRows label={"Tasas medias del perfil " + item.perfil} items={[
            { label: "Internet fijo", value: item.pct_fijo, color: "#235e9a" },
            { label: "Internet móvil", value: item.pct_movil, color: "#6956a3" },
            { label: "Algún Internet", value: item.pct_algun, color: "#08766d" },
          ]} />
        </ChartTools>
        <p>Municipio más próximo al centroide: <strong>{item.municipio_representativo}</strong>.</p>
      </article>)}
    </div>
    <DataTable title="Municipios por perfil" filename="kmeans-municipios"
      headers={["Municipio", "Código", "Perfil", "Viviendas TIC", "Fijo (%)", "Móvil (%)", "Algún Internet (%)", "Distancia al centroide", "Silueta"]}
      rows={sorted.map((row) => [row.municipio, row.municipio_codigo, row.perfil, row.universo, row.pct_fijo, row.pct_movil, row.pct_algun, row.distancia_centroide, row.silueta])}
      formatted={(row, col) => col === 3 ? formatNumber(Number(row[col])) : col >= 4 && col <= 6 ? percentage(Number(row[col])) :
        col > 6 ? decimal(Number(row[col]), 3) : row[col]} />
    <div className="callout"><strong>Cómo usar los segmentos</strong><p>Explorar los municipios de menor acceso medio y separar las necesidades de fijo y móvil. Revisar después el tamaño de la población, el contexto y la calidad del servicio para orientar decisiones.</p></div>
  </>;
}
