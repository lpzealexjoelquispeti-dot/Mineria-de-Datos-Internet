import { useState } from "react";

import type { LogisticMetrics, LogisticRegressionResponse } from "../types/api";
import { formatNumber } from "../utils/format";
import { ChartTools, decimal, percentage, XYPlot } from "./AnalysisUI";

export const CLASSIFIER_METRICS = [
  { key: "accuracy", label: "Accuracy" },
  { key: "precision", label: "Precision" },
  { key: "recall", label: "Recall" },
  { key: "f1", label: "F1" },
  { key: "roc_auc", label: "ROC-AUC" },
] satisfies Array<{ key: keyof LogisticMetrics; label: string }>;

export const classifierValue = (value: number, metric: keyof LogisticMetrics) =>
  metric === "roc_auc" ? decimal(value, 3) : percentage(value * 100, 1);

export function ClassifierScores({ scores, threshold }: { scores: LogisticMetrics; threshold: number }) {
  return <div className="model-metrics" aria-label="Métricas de prueba">
    {CLASSIFIER_METRICS.map(({ key, label }) => <article key={key}>
      <span>{label}</span><strong>{classifierValue(scores[key], key)}</strong>
      <small>{key === "roc_auc" ? "Todos los umbrales" : "Umbral " + decimal(threshold, 2)}</small>
    </article>)}
  </div>;
}

export function ConfusionMatrix({ matrix, threshold }: { matrix: LogisticRegressionResponse["matriz_confusion_test"]; threshold: number }) {
  const [mode, setMode] = useState<"counts" | "rates">("counts");
  const rows = [
    { label: "Sin Internet", entries: [["TN", matrix.tn], ["FP", matrix.fp]] as const },
    { label: "Con Internet", entries: [["FN", matrix.fn], ["TP", matrix.tp]] as const },
  ];
  return <article className="model-card">
    <h2>Qué acierta y qué confunde el modelo</h2>
    <div className="segment-controls" role="group" aria-label="Unidad de la matriz de confusión">
      <button type="button" className="button" aria-pressed={mode === "counts"} onClick={() => setMode("counts")}>Viviendas</button>
      <button type="button" className="button" aria-pressed={mode === "rates"} onClick={() => setMode("rates")}>% por clase real</button>
    </div>
    <table className="confusion-table">
      <caption>Prueba con umbral {decimal(threshold, 3)}. Filas reales, columnas predichas.</caption>
      <thead><tr><th scope="col">Observado</th><th scope="col">Sin Internet</th><th scope="col">Con Internet</th></tr></thead>
      <tbody>{rows.map(({ label, entries }) => {
        const total = entries[0][1] + entries[1][1];
        return <tr key={label}><th scope="row">{label}</th>{entries.map(([kind, count]) =>
          <td key={kind} data-error={kind === "FP" || kind === "FN" ? true : undefined}>
            {mode === "counts" ? formatNumber(count) : total ? percentage(100 * count / total, 1) : "—"}<small>{kind}</small>
          </td>)}</tr>;
      })}</tbody>
    </table>
    <p className="insight-line">FP predice acceso en una vivienda sin Internet. FN pasa por alto una vivienda con acceso.</p>
  </article>;
}

const ROC_TICKS = [0, .25, .5, .75, 1];
export const randomROC = {
  name: "Referencia al azar", color: "#536972", kind: "reference" as const,
  points: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
};
export const rocPoints = (roc: LogisticRegressionResponse["roc"]) => roc.puntos.map((point) => ({
  x: point.fpr,
  y: point.tpr,
  label: "Falsos positivos " + percentage(point.fpr * 100) + " · verdaderos positivos " + percentage(point.tpr * 100)
    + " · umbral " + (point.threshold === null ? "No disponible" : decimal(point.threshold, 3)),
}));

export function SingleROC({ id, title, model, roc, color, artifact }: {
  id: string; title: string; model: string; roc: LogisticRegressionResponse["roc"]; color: string; artifact: string;
}) {
  return <article className="model-card">
    <div className="card-heading"><h2 id={id}>{title}</h2><strong>ROC-AUC {decimal(roc.auc_test, 3)}</strong></div>
    <ChartTools title={title} source={"INE · " + artifact} filename={id + "-roc"}>
      <XYPlot title={title} xTicks={ROC_TICKS} yTicks={ROC_TICKS}
        xLabel="Tasa de falsos positivos" yLabel="Tasa de verdaderos positivos"
        series={[{ name: model, color, points: rocPoints(roc) }, randomROC]} />
    </ChartTools>
  </article>;
}
