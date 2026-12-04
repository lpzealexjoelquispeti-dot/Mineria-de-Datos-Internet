import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useState } from "react";

import type {
  DecisionTreeResponse,
  LogisticMetrics,
} from "../types/api";
import { formatNumber } from "../utils/format";
import { graphUrl } from "../services/api";
import { ChartTools, DataTable, decimal } from "./AnalysisUI";
import { TreeLevels } from "./TreeLevels";


const METRICS: Array<{ key: keyof LogisticMetrics; label: string }> = [
  { key: "accuracy", label: "Accuracy" },
  { key: "precision", label: "Precision" },
  { key: "recall", label: "Recall" },
  { key: "f1", label: "F1" },
  { key: "roc_auc", label: "ROC-AUC" },
];


function percent(value: number) {
  return `${(value * 100).toFixed(1).replace(".", ",")} %`;
}


export function DecisionTreeSection({ model }: { model: DecisionTreeResponse }) {
  const [levelsOpen, setLevelsOpen] = useState(false);
  const matrix = model.matriz_confusion_test;
  const importance = model.importancia_variables.agregadas.slice(0, 7);
  const params = model.gridsearch.mejores_parametros;

  return (
    <section className="model-section tree-section" aria-labelledby="tree-title">
      <div className="model-hero model-hero--tree">
        <div>
          <h2 id="tree-title">Árbol de Decisión — Clasificación</h2>
          <p>{model.objetivo}</p>
        </div>
        <div className="model-hero__facts">
          <span>Optimización</span>
          <strong>GridSearchCV · {model.gridsearch.cv} folds</strong>
          <small>ROC-AUC CV {model.gridsearch.mejor_roc_auc_cv.toFixed(3)}</small>
        </div>
      </div>

      <div className="model-metrics" aria-label="Métricas del árbol en prueba">
        {METRICS.map(({ key, label }) => (
          <article key={key}>
            <span>{label}</span>
            <strong>{percent(model.metricas.test[key])}</strong>
            <small>Test · umbral {model.umbral_estandar.toFixed(1)}</small>
          </article>
        ))}
      </div>

      <div className="model-context model-context--tree">
        <p>{model.interpretacion}</p>
        <dl>
          <div><dt>Profundidad</dt><dd>{model.estructura_arbol.profundidad}</dd></div>
          <div><dt>Nodos / hojas</dt><dd>{formatNumber(model.estructura_arbol.nodos)} / {formatNumber(model.estructura_arbol.hojas)}</dd></div>
          <div><dt>Umbral ROC</dt><dd>{model.seleccion_umbral_roc.umbral.toFixed(3)}</dd></div>
          <div><dt>Casos test</dt><dd>{formatNumber(model.particion.test)}</dd></div>
        </dl>
      </div>

      <div className="dashboard-grid model-grid">
        <article className="model-card">
          <div className="model-card__heading">
            <div><p className="section-number">MEJORES HIPERPARÁMETROS</p><h3>Complejidad seleccionada</h3></div>
            <span>{model.gridsearch.ajustes_cv} ajustes CV</span>
          </div>
          <div className="tree-params">
            <div><code>max_depth</code><strong>{params.max_depth}</strong></div>
            <div><code>min_samples_split</code><strong>{params.min_samples_split}</strong></div>
            <div><code>min_samples_leaf</code><strong>{params.min_samples_leaf}</strong></div>
          </div>
          <p className="model-disclaimer">{model.gridsearch.estrategia}</p>
        </article>

        <article className="model-card">
          <div className="model-card__heading">
            <div><p className="section-number">MATRIZ DE CONFUSIÓN · TEST</p><h3>Umbral estándar 0,5</h3></div>
          </div>
          <div className="confusion-wrap">
            <div className="confusion-axis confusion-axis--top">Predicción</div>
            <div className="confusion-axis confusion-axis--side">Valor real</div>
            <div className="confusion-matrix">
              <div className="confusion-label" /><div className="confusion-label">Sin Internet</div><div className="confusion-label">Con Internet</div>
              <div className="confusion-label">Sin Internet</div><div className="confusion-cell confusion-cell--correct"><strong>{formatNumber(matrix.tn)}</strong><span>TN</span></div><div className="confusion-cell confusion-cell--error"><strong>{formatNumber(matrix.fp)}</strong><span>FP</span></div>
              <div className="confusion-label">Con Internet</div><div className="confusion-cell confusion-cell--error"><strong>{formatNumber(matrix.fn)}</strong><span>FN</span></div><div className="confusion-cell confusion-cell--correct"><strong>{formatNumber(matrix.tp)}</strong><span>TP</span></div>
            </div>
          </div>
        </article>
      </div>

      <div className="dashboard-grid model-grid">
        <article className="model-card">
          <div className="model-card__heading">
            <div><p className="section-number">Curva ROC</p><h3>La curva distingue errores y aciertos al variar el umbral</h3></div>
            <span>AUC {model.roc.auc_test.toFixed(3)}</span>
          </div>
          <ChartTools title="Curva ROC del árbol de clasificación" source="INE · results/modelado/metricas_arbol_clasificacion.json" filename="arbol-clasificacion-roc"
            legend={["X: tasa de falsos positivos · Y: tasa de verdaderos positivos", "Línea discontinua: referencia al azar"]}>
          <div className="model-roc">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={model.roc.puntos} margin={{ top: 12, right: 18, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#d6e0e8" />
                <XAxis dataKey="fpr" type="number" domain={[0, 1]} tickFormatter={(value) => Number(value).toFixed(1)} />
                <YAxis dataKey="tpr" type="number" domain={[0, 1]} tickFormatter={(value) => Number(value).toFixed(1)} />
                <Tooltip formatter={(value: number) => value.toFixed(3)} labelFormatter={(value, payload) => {
                  const threshold: number | null | undefined = payload[0]?.payload.threshold;
                  return "Falsos positivos " + decimal(Number(value), 3) + " · umbral " + (threshold == null ? "No disponible" : decimal(threshold, 3));
                }} />
                <ReferenceLine segment={[{ x: 0, y: 0 }, { x: 1, y: 1 }]} stroke="#9aa9b6" strokeDasharray="5 5" />
                <Line type="stepAfter" dataKey="tpr" name="TPR" stroke="#b26128" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          </ChartTools>
        </article>

        <article className="model-card">
          <div className="model-card__heading">
            <div><p className="section-number">IMPORTANCIA AGREGADA</p><h3>Variables originales</h3></div>
            <span>Suma {model.importancia_variables.suma_agregada.toFixed(3)}</span>
          </div>
          <ChartTools title="Importancia agregada de variables del árbol" source="INE · results/modelado/importancia_variables_arbol_agregada.csv" filename="arbol-clasificacion-importancia">
          <div className="importance-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={importance} layout="vertical" margin={{ top: 10, right: 24, bottom: 10, left: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e1e7ec" />
                <XAxis type="number" domain={[0, "dataMax"]} tickFormatter={(value) => `${(Number(value) * 100).toFixed(0)} %`} />
                <YAxis type="category" dataKey="variable_original" width={105} />
                <Tooltip formatter={(value: number) => percent(value)} />
                <Bar dataKey="importancia" name="Importancia" fill="#b26128" radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          </ChartTools>
          <p className="model-disclaimer">Predictores con mayor contribución al criterio del árbol. Su importancia no prueba causalidad.</p>
        </article>
      </div>

      <DataTable title="Entrenamiento, prueba y sensibilidad al umbral" filename="arbol-clasificacion-metricas"
        headers={["Métrica", "Train estándar", "Test estándar", "Train Youden", "Test Youden"]}
        rows={METRICS.map(({ label, key }) => [label, model.metricas.train[key], model.metricas.test[key],
          model.seleccion_umbral_roc.metricas_train[key], model.seleccion_umbral_roc.metricas_test[key]])}
        formatted={(row, column) => column === 0 ? row[0] : row[0] === "ROC-AUC" ? decimal(Number(row[column]), 3) : percent(Number(row[column]))} />
      <p className="insight-line">El umbral alternativo fue seleccionado en {model.seleccion_umbral_roc.origen}. Comparar ambos umbrales permite ver cómo cambian los falsos positivos y la detección de viviendas con acceso.</p>
      <article className="model-card">
        <h3>Cómo seguir una regla de decisión</h3>
        <p>En cada nodo se contrasta una variable con su umbral. Si se cumple la condición se sigue la rama izquierda. La hoja indica la clase predicha.</p>
        <details className="evidence" onToggle={(event) => setLevelsOpen(event.currentTarget.open)}><summary>Explorar los primeros niveles del árbol</summary>
          {levelsOpen && <TreeLevels />}
        </details>
        <details className="evidence"><summary>Ver gráfico publicado del árbol</summary>
          <figure className="tree-figure">
            <img src={graphUrl("arbol-clasificacion")} loading="lazy" alt="Primeros niveles del árbol de clasificación entrenado con datos censales" />
            <figcaption>{model.estructura_arbol.nota_visualizacion} <a href={graphUrl("arbol-clasificacion")} target="_blank" rel="noreferrer">Abrir el PNG a tamaño original</a></figcaption>
          </figure>
        </details>
      </article>
    </section>
  );
}
