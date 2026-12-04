import type { DistribucionResponse } from "../types/api";
import { buildHistogram, formatNumber } from "../utils/format";
import { percentage, XYPlot } from "./AnalysisUI";
import { EmptyState } from "./States";

export function DistributionChart({ distribution, color }: { distribution: DistribucionResponse; color: string }) {
  const histogram = buildHistogram(distribution.items.map((item) => item.valor));
  const step = Math.max(1, Math.ceil(Math.max(...histogram.map((item) => item.cantidad)) / 4));
  return <article className="analysis-card distribution-figure">
    <h2>En qué rangos se concentran los municipios</h2>
    <p>Mediana de la selección <strong>{percentage(distribution.mediana)}</strong></p>
    {!distribution.items.length ? <EmptyState /> : <XYPlot title="Histograma de la tasa municipal"
      xTicks={[0, 20, 40, 60, 80, 100]} yTicks={[0, step, 2 * step, 3 * step, 4 * step]}
      xLabel="Tasa municipal (%)" yLabel="Número de municipios"
      series={[{ name: "Municipios", color, kind: "bars", points: histogram.map((bin, i) => ({
        x: i * 10 + 5, y: bin.cantidad, label: bin.label + " % · " + formatNumber(bin.cantidad) + " municipios",
      })) }]} />}
  </article>;
}
