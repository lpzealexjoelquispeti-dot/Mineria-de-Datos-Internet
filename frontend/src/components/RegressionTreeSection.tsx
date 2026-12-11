import { useState } from "react";

import type { RegressionMetrics, RegressionTreeResponse } from "../types/api";
import { formatNumber } from "../utils/format";
import { BarRows, ChartTools, DataTable, decimal, percentage, XYPlot } from "./AnalysisUI";

const METRICS = [
  { key: "mae", title: "MAE (pp)" }, { key: "rmse", title: "RMSE (pp)" },
  { key: "mse", title: "MSE (pp²)" }, { key: "r2", title: "R²" },
] satisfies Array<{ key: keyof RegressionMetrics; title: string }>;

const LABELS: Record<string, string> = {
  pct_urbano: "Viviendas urbanas", pct_con_energia: "Electricidad",
  pct_computadora: "Computadora", pct_celular: "Celular",
  pct_3_o_mas_habitaciones: "3+ habitaciones", promedio_habitaciones: "Habitaciones", promedio_personas: "Personas",
  pct_red_publica_universo: "Red eléctrica pública", pct_computadora_universo: "Computadora (universo TIC)",
  pct_celular_universo: "Celular (universo TIC)", pct_3_o_mas_habitaciones_universo: "3+ habitaciones (universo TIC)",
};
const TICKS = [0, 25, 50, 75, 100];

export function RegressionTreeSection({ model }: { model: RegressionTreeResponse }) {
  const [view, setView] = useState<"prediction" | "residual">("prediction");
  const isResidual = view === "residual";
  const max = Math.max(...model.real_vs_predicho.map((row) => Math.abs(row.error)));
  const bound = Math.max(5, Math.ceil(max / 5) * 5);
  const title = isResidual ? "Dónde el modelo subestima el acceso" : "Qué tan cerca están las predicciones";
  return <section className="model-section regression-section" aria-labelledby="regression-title">
    <div className="dashboard-grid model-grid model-grid--primary">
      <article className="model-card">
        <div className="card-heading"><h2 id="regression-title">{title}</h2><span>{model.particion.test} municipios de prueba</span></div>
        <div className="segment-controls" role="group" aria-label="Diagnóstico de regresión municipal">
          <button className="button" type="button" aria-pressed={!isResidual} onClick={() => setView("prediction")}>Real y predicho</button>
          <button className="button" type="button" aria-pressed={isResidual} onClick={() => setView("residual")}>Residuos</button>
        </div>
        <ChartTools title={title} source="INE · results/modelado/predicciones_arbol_regresion_test.csv"
          filename={isResidual ? "h33-residuos" : "h33-real-predicho"}>
          <XYPlot key={view} title={title} xTicks={TICKS} yTicks={isResidual ? [-bound, -bound / 2, 0, bound / 2, bound] : TICKS}
            xLabel={isResidual ? "Acceso predicho (%)" : "Acceso observado (%)"} yLabel={isResidual ? "Residuo (pp)" : "Acceso predicho (%)"}
            series={[
              { name: "Municipios de prueba", kind: "dots", color: "#195d91", points: model.real_vs_predicho.map((row) => ({
                x: isResidual ? row.valor_predicho : row.valor_real,
                y: isResidual ? row.error : row.valor_predicho,
                label: row.municipio + " · real " + percentage(row.valor_real) + " · predicho " + percentage(row.valor_predicho) + " · residuo " + decimal(row.error) + " pp",
              })) },
              { name: isResidual ? "Residuo cero" : "Predicción ideal", kind: "reference", color: "#536972",
                points: [{ x: 0, y: 0 }, { x: 100, y: isResidual ? 0 : 100 }] },
            ]} />
        </ChartTools>
        <p className="insight-line">{isResidual
          ? "El residuo es real menos predicho. Los valores positivos indican subestimación."
          : "La diagonal representa una predicción exacta. Selecciona un punto para identificar el municipio."}</p>
      </article>
      <article className="model-card">
        <h3>Error frente al promedio de entrenamiento</h3>
        <p>El baseline predice {percentage(model.baseline.media_train)} para cada municipio.</p>
        <table className="compact-metrics">
          <thead><tr><th scope="col">Métrica</th><th scope="col">Árbol</th><th scope="col">Baseline</th></tr></thead>
          <tbody>{METRICS.map(({ key, title }) => <tr key={key}><th scope="row">{title}</th>
            <td>{decimal(model.metricas.test[key], 3)}</td><td>{decimal(model.baseline.metricas_test[key], 3)}</td></tr>)}</tbody>
        </table>
        <p className="insight-line">MAE, MSE y RMSE miden error. R² compara el ajuste con la variación observada.</p>
      </article>
    </div>
    <DataTable title="Predicciones municipales de prueba" filename="h33-predicciones"
      headers={["Municipio", "Código", "Real (%)", "Predicho (%)", "Residuo (pp)", "Error absoluto (pp)"]}
      rows={model.real_vs_predicho.map((row) => [row.municipio, row.municipio_codigo, row.valor_real, row.valor_predicho, row.error, row.error_absoluto])}
      formatted={(row, col) => col > 1 ? decimal(Number(row[col]), 3) : row[col]} />
    <div className="analysis-split">
      <article className="model-card">
        <h3>Qué predictores usa más el árbol</h3>
        <ChartTools title="Importancia de predictores municipales" source="INE · results/modelado/importancia_variables_arbol_regresion.csv" filename="h33-importancia">
          <BarRows label="Importancia de predictores municipales" items={model.importancia_variables.map((row) => ({
            label: LABELS[row.variable] ?? row.variable, value: 100 * row.importancia, color: "#126850",
          }))} />
        </ChartTools>
        <p className="insight-line">La tenencia de celular y la proporción urbana concentran la reducción de error en las divisiones. Son características del municipio, medidas en conjunto.</p>
      </article>
      <article className="model-card">
        <h3>Cómo se evaluó la estimación municipal</h3>
        <p>{formatNumber(model.registros.municipios)} municipios · {model.particion.train} de entrenamiento y {model.particion.test} de prueba.</p>
        <p>{model.interpretacion}</p>
        <p>Un MAE de {decimal(model.metricas.test.mae, 3)} pp indica cuánto se apartó la predicción de la tasa censal en promedio absoluto. El error de un municipio concreto puede ser mayor.</p>
        <details className="evidence"><summary>Límites del análisis y estadísticas del objetivo</summary>
          <ul>{model.limitaciones.map((item) => <li key={item}>{item}</li>)}</ul>
          <p>{model.particion.nota}</p>
          <p>Mínimo {percentage(model.registros.estadisticos_target.minimo)} · Máximo {percentage(model.registros.estadisticos_target.maximo)} · Media {percentage(model.registros.estadisticos_target.promedio)} · Mediana {percentage(model.registros.estadisticos_target.mediana)}.</p>
          <p>Residuo promedio {decimal(model.residuos.promedio)} pp · rango de {decimal(model.residuos.minimo)} a {decimal(model.residuos.maximo)} pp.</p>
        </details>
      </article>
    </div>
    <details className="evidence model-context-disclosure"><summary>Predictores, hiperparámetros y validación cruzada</summary>
      <p>Variante {model.seleccion_features.variante}. {model.seleccion_features.motivo}</p>
      <p>Predictores: {model.seleccion_features.variables.map((variable) => LABELS[variable] ?? variable).join(", ")}.</p>
      <p>{model.target.nota_leakage}</p>
      <p>{model.gridsearch.configuracion_cv.tipo} de {model.gridsearch.cv} folds · semilla {model.gridsearch.configuracion_cv.random_state} · MSE CV {decimal(model.gridsearch.mejor_mse_cv, 3)} pp² · desviación {decimal(model.gridsearch.std_mse_cv, 3)} pp².</p>
      <p>{model.gridsearch.combinaciones_evaluadas} configuraciones · {model.gridsearch.ajustes_cv} ajustes de la variante y {model.gridsearch.ajustes_cv_totales} en total.</p>
      <p>Profundidad {model.estructura_arbol.profundidad} · {model.estructura_arbol.nodos} nodos y {model.estructura_arbol.hojas} hojas.</p>
      <dl>{Object.entries(model.gridsearch.mejores_parametros).map(([name, value]) => <div key={name}><dt><code>{name}</code></dt><dd>{value}</dd></div>)}</dl>
      <table className="compact-metrics"><thead><tr><th scope="col">Métrica</th><th scope="col">Entrenamiento</th><th scope="col">Prueba</th></tr></thead>
        <tbody>{METRICS.map(({ key, title }) => <tr key={key}><th scope="row">{title}</th>
          <td>{decimal(model.metricas.train[key], 3)}</td><td>{decimal(model.metricas.test[key], 3)}</td></tr>)}</tbody>
      </table>
    </details>
  </section>;
}
