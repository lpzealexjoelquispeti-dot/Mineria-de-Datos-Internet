import type { LogisticRegressionResponse } from "../types/api";
import { formatNumber } from "../utils/format";
import { DataTable, decimal, percentage } from "./AnalysisUI";
import { CLASSIFIER_METRICS, ClassifierScores, ConfusionMatrix, SingleROC, classifierValue } from "./ClassifierDiagnostics";

export function LogisticRegressionSection({ model }: { model: LogisticRegressionResponse }) {
  return <section className="model-section" aria-labelledby="logistic-title">
    <ClassifierScores scores={model.metricas.test} threshold={model.umbral_principal} />
    <div className="dashboard-grid model-grid model-grid--primary">
      <SingleROC id="logistic-title" title="Discriminación del acceso" model="Regresión logística" color="#195d91"
        roc={model.roc} artifact="results/modelado/metricas_regresion_logistica.json" />
      <ConfusionMatrix matrix={model.matriz_confusion_test} threshold={model.umbral_principal} />
    </div>
    <DataTable title="Coeficientes y razones de odds" filename="regresion-logistica-coeficientes"
      headers={["Término", "Coeficiente", "Odds ratio", "Asociación"]}
      rows={model.coeficientes_principales.slice(0, 8).map((row) => [
        row.descripcion, row.coeficiente, row.odds_ratio, row.coeficiente >= 0 ? "Positiva" : "Negativa",
      ])}
      formatted={(row, col) => col === 1 || col === 2 ? decimal(Number(row[col]), 3) : row[col]} />
    <p className="insight-line">Las odds son p/(1−p). Una razón mayor que 1 indica odds de acceso superiores a las de la referencia. Una razón inferior a 1 indica odds menores. La comparación mantiene fijas las demás variables.</p>
    <details className="evidence model-context-disclosure">
      <summary>Objetivo, partición y predictores</summary>
      <div className="model-context">
        <p>{model.objetivo}</p>
        <dl>
          <div><dt>Variable objetivo</dt><dd>{model.target.nombre} · {model.target.variable_fuente}</dd></div>
          <div><dt>Clase positiva</dt><dd>{percentage(model.distribucion_clases_total.porcentaje_clase_positiva, 1)}</dd></div>
          <div><dt>Registros válidos</dt><dd>{formatNumber(model.registros.registros_target_valido)}</dd></div>
          <div><dt>Entrenamiento / prueba</dt><dd>{formatNumber(model.particion.train)} / {formatNumber(model.particion.test)}</dd></div>
          <div><dt>Accuracy del baseline</dt><dd>{percentage(100 * model.baseline.accuracy_test, 1)}</dd></div>
          <div><dt>Términos con p &lt; 0,05</dt><dd>{model.statsmodels.variables_significativas_0_05.length}</dd></div>
        </dl>
      </div>
      <p>La logística se ajustó con L-BFGS y un máximo de 1.000 iteraciones. El ajuste publicado usó esos parámetros fijos y comparó el resultado con la clase mayoritaria.</p>
      <p>El preprocesador imputó la moda en las categorías y la mediana en las cantidades. Al convertir las categorías a indicadores, usó como referencias urbana, casa, red pública y tenencia de cada dispositivo.</p>
      <p>{model.interpretacion_primera_iteracion}</p>
      <DataTable title="Predictores y motivo de selección" filename="logistica-predictores"
        headers={["Código", "Variable censal", "Motivo de inclusión"]}
        rows={model.variables_utilizadas.map((row) => [row.variable, row.descripcion, row.motivo])} />
      <p className="model-disclaimer">{model.target.nota_leakage}</p>
      <DataTable title="Entrenamiento y prueba" filename="regresion-logistica-particion"
        headers={["Métrica", "Entrenamiento", "Prueba"]}
        rows={CLASSIFIER_METRICS.map(({ key, label }) => [label, model.metricas.train[key], model.metricas.test[key]])}
        formatted={(row, col) => col === 0 ? row[0] : classifierValue(Number(row[col]), CLASSIFIER_METRICS.find((metric) => metric.label === row[0])!.key)} />
    </details>
  </section>;
}
