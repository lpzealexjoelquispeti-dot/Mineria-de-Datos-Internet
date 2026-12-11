import { useState } from "react";

import { graphUrl } from "../services/api";
import type { DecisionTreeResponse } from "../types/api";
import { formatNumber } from "../utils/format";
import { BarRows, ChartTools, DataTable, decimal } from "./AnalysisUI";
import { CLASSIFIER_METRICS, ClassifierScores, ConfusionMatrix, SingleROC, classifierValue } from "./ClassifierDiagnostics";
import { TreeLevels } from "./TreeLevels";

export function DecisionTreeSection({ model }: { model: DecisionTreeResponse }) {
  const [levelsOpen, setLevelsOpen] = useState(false);
  const [youden, setYouden] = useState(false);
  const alternative = model.seleccion_umbral_roc;
  const scores = youden ? alternative.metricas_test : model.metricas.test;
  const matrix = youden ? alternative.matriz_confusion_test : model.matriz_confusion_test;
  const threshold = youden ? alternative.umbral : model.umbral_estandar;
  const artifact = "results/modelado/metricas_arbol_clasificacion.json";

  return <section className="model-section tree-section" aria-labelledby="tree-title">
    <div className="segment-controls" role="group" aria-label="Umbral de decisión del árbol">
      <span>Umbral de prueba</span>
      <button className="button" type="button" aria-pressed={!youden} onClick={() => setYouden(false)}>Estándar · {decimal(model.umbral_estandar, 2)}</button>
      <button className="button" type="button" aria-pressed={youden} onClick={() => setYouden(true)}>Youden · {decimal(alternative.umbral, 3)}</button>
    </div>
    <ClassifierScores scores={scores} threshold={threshold} />
    <div className="dashboard-grid model-grid model-grid--primary">
      <SingleROC id="tree-title" title="Discriminación al variar el umbral" model="Árbol de decisión" color="#a34c2e"
        roc={model.roc} artifact={artifact} />
      <ConfusionMatrix matrix={matrix} threshold={threshold} />
    </div>
    <p className="insight-line">El umbral Youden se calculó en entrenamiento. Alternar el umbral cambia los errores de clasificación en prueba.</p>
    <section className="analysis-card">
      <h2>Qué variables dividen las viviendas</h2>
      <ChartTools title="Importancia agregada del árbol" source="INE · results/modelado/importancia_variables_arbol_agregada.csv" filename="arbol-clasificacion-importancia">
        <BarRows label="Importancia agregada en porcentaje" items={model.importancia_variables.agregadas.slice(0, 7).map((item) => ({
          label: item.variable_original, value: 100 * item.importancia, color: "#a34c2e",
        }))} />
      </ChartTools>
      <h3>Cómo seguir una regla de decisión</h3>
      <p>La importancia total resume cuánto redujo cada variable la impureza en todo el árbol. Una ruta de predicción muestra las divisiones recorridas para un caso concreto.</p>
      <p>Si se cumple una condición, sigue la primera rama. En la hoja, compara la probabilidad de acceso con el umbral elegido. <a href="#simulador-conectividad">Probar con una vivienda</a>.</p>
      <details className="evidence" onToggle={(event) => setLevelsOpen(event.currentTarget.open)}>
        <summary>Explorar los primeros niveles del árbol</summary>
        {levelsOpen && <TreeLevels />}
      </details>
      <details className="evidence"><summary>Ver gráfico publicado del árbol</summary>
        <figure className="tree-figure">
          <img src={graphUrl("arbol-clasificacion")} loading="lazy" alt="Niveles 0 a 3 del árbol de clasificación" />
          <figcaption>{model.estructura_arbol.nota_visualizacion} <a href={graphUrl("arbol-clasificacion")} target="_blank" rel="noreferrer">Abrir el PNG original</a></figcaption>
        </figure>
      </details>
    </section>
    <details className="evidence model-context-disclosure"><summary>Partición, validación cruzada e hiperparámetros</summary>
      <div className="model-context"><p>{model.objetivo}</p>
        <dl>
          <div><dt>Variable objetivo</dt><dd>{model.target.nombre} · {model.target.variable_fuente}</dd></div>
          <div><dt>Entrenamiento / prueba</dt><dd>{formatNumber(model.particion.train)} / {formatNumber(model.particion.test)}</dd></div>
          <div><dt>Nodos / hojas / profundidad</dt><dd>{model.estructura_arbol.nodos} / {model.estructura_arbol.hojas} / {model.estructura_arbol.profundidad}</dd></div>
          <div><dt>Validación cruzada</dt><dd>{model.gridsearch.cv} folds · ROC-AUC {decimal(model.gridsearch.mejor_roc_auc_cv, 3)}</dd></div>
          <div><dt>Ajustes evaluados</dt><dd>{model.gridsearch.ajustes_cv}</dd></div>
        </dl>
      </div>
      <dl>{Object.entries(model.gridsearch.mejores_parametros).map(([name, value]) => <div key={name}><dt><code>{name}</code></dt><dd>{value}</dd></div>)}</dl>
      <p>{model.gridsearch.estrategia}</p><p>{model.interpretacion}</p>
      <p>Antes del ajuste, el pipeline imputó categorías por moda y cantidades por mediana. Codificó cada categoría como un indicador binario. Los siete predictores son los mismos de la <a href="#logistica">regresión logística</a>.</p>
      <DataTable title="Entrenamiento, prueba y sensibilidad al umbral" filename="arbol-clasificacion-metricas"
        headers={["Métrica", "Entrenamiento estándar", "Prueba estándar", "Entrenamiento Youden", "Prueba Youden"]}
        rows={CLASSIFIER_METRICS.map(({ key, label }) => [label, model.metricas.train[key], model.metricas.test[key], alternative.metricas_train[key], alternative.metricas_test[key]])}
        formatted={(row, col) => col === 0 ? row[0] : classifierValue(Number(row[col]), CLASSIFIER_METRICS.find((metric) => metric.label === row[0])!.key)} />
    </details>
  </section>;
}
