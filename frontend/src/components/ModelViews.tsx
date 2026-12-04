import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import type { DecisionTreeResponse, LogisticMetrics, LogisticRegressionResponse } from "../types/api";
import { formatNumber } from "../utils/format";
import { AwaitData, ChartTools, DataTable, decimal, Evidence, percentage, ViewTitle, XYPlot } from "./AnalysisUI";
import { DecisionTreeSection } from "./DecisionTreeSection";
import { LogisticRegressionSection } from "./LogisticRegressionSection";
import { RegressionTreeSection } from "./RegressionTreeSection";

const models = [
  { key: "accuracy", name: "Accuracy" }, { key: "precision", name: "Precision" },
  { key: "recall", name: "Recall" }, { key: "f1", name: "F1-score" }, { key: "roc_auc", name: "ROC-AUC" },
] satisfies Array<{ key: keyof LogisticMetrics; name: string }>;

export function LogisticView() {
  const resource = useResource(api.regresionLogistica);
  return <>
    <ViewTitle phase="Regresión logística" title="Las características de la vivienda ayudan a discriminar el acceso">
      El modelo estima la probabilidad de que una vivienda TIC con respuesta determinada tenga acceso a Internet.
    </ViewTitle>
    <AwaitData resource={resource}>{(model) => <>
      <LogisticRegressionSection model={model} />
      <Evidence result="results/modelado/metricas_regresion_logistica.json · results/modelado/coeficientes_logisticos.csv"
        method="Regresión logística y análisis de odds · scripts/entrenar_regresion_logistica.py"
        denominator={formatNumber(model.particion.test) + " viviendas de prueba con respuesta Sí/No"}
        limitation="Los coeficientes son asociaciones ajustadas. Las categorías se interpretan frente a su referencia y la partición no estima generalización territorial."
        date={model.generado_en} ids="H31-0.50-*" />
    </>}</AwaitData>
  </>;
}

export function TreeView() {
  const resource = useResource(api.arbolClasificacion);
  return <>
    <ViewTitle phase="Árbol de clasificación" title="Las reglas del árbol explican cómo cambia una predicción">
      Las divisiones combinan características censales para distinguir viviendas con y sin algún acceso.
    </ViewTitle>
    <AwaitData resource={resource}>{(model) => <>
      <DecisionTreeSection model={model} />
      <DataTable title="Importancia de las variables transformadas" filename="arbol-clasificacion-importancia"
        headers={["Término", "Variable", "Código de categoría", "Categoría", "Importancia"]}
        rows={model.importancia_variables.transformadas.map((row) => [row.feature ?? row.variable_original,
          row.variable_original, row.categoria_codigo ?? null, row.categoria ?? null, row.importancia])}
        formatted={(row, column) => column === 4 ? percentage(Number(row[column]) * 100) : row[column] ?? <abbr title="La variable numérica no tiene categoría codificada">No disponible</abbr>} />
      <Evidence result="results/modelado/metricas_arbol_clasificacion.json · results/graficos/arbol_clasificacion_niveles_0_3.png"
        method="Árbol, GridSearchCV y reglas · scripts/entrenar_arbol_clasificacion.py"
        denominator={formatNumber(model.particion.test) + " viviendas de prueba con respuesta Sí/No"}
        limitation="Las ramas pueden variar con la muestra. Una variable importante para predecir acceso no demuestra un efecto causal."
        date={model.generado_en} ids="H32-0.50-* · H32-Youden-*" />
    </>}</AwaitData>
  </>;
}

export function ComparisonView() {
  const logistic = useResource(api.regresionLogistica);
  const tree = useResource(api.arbolClasificacion);
  return <>
    <ViewTitle phase="Comparación de clasificadores" title="La elección depende del error que importa evitar">
      Curvas y métricas sobre la misma partición de prueba. Accuracy, Precision, Recall y F1 se comparan al umbral común publicado.
    </ViewTitle>
    <AwaitData resource={logistic}>{(left) => <AwaitData resource={tree}>{(right) => <ClassifierComparison logistic={left} tree={right} />}</AwaitData>}</AwaitData>
  </>;
}

function ClassifierComparison({ logistic, tree }: { logistic: LogisticRegressionResponse; tree: DecisionTreeResponse }) {
  const checks = Object.values(tree.verificacion_comparabilidad);
  if (!checks.length || checks.some((passed) => !passed) || logistic.umbral_principal !== tree.umbral_estandar) {
    return <div className="callout" role="alert"><strong>Los artefactos no confirman un protocolo comparable</strong><p>Consulta los resultados individuales y revisa las particiones y el umbral antes de comparar.</p></div>;
  }
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const points = (model: LogisticRegressionResponse | DecisionTreeResponse) =>
    model.roc.puntos.map((row) => ({ x: row.fpr, y: row.tpr }));
  return <>
    <article className="analysis-card">
      <div className="card-heading"><h2>Las curvas ROC muestran una discriminación similar</h2>
        <span className="context-chip">{formatNumber(tree.particion.test)} viviendas de prueba</span></div>
      <ChartTools title="Curvas ROC de ambos clasificadores" filename="comparacion-roc"
        source="INE · results/modelado/metricas_regresion_logistica.json y metricas_arbol_clasificacion.json">
        <XYPlot title="Curvas ROC de ambos clasificadores" xTicks={ticks} yTicks={ticks} xLabel="Tasa de falsos positivos" yLabel="Tasa de verdaderos positivos"
          series={[
            { name: "Regresión logística", points: points(logistic), color: "#08766d" },
            { name: "Árbol de decisión", points: points(tree), color: "#a84e23" },
            { name: "Referencia al azar", points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], color: "#52677d", kind: "reference" },
          ]} />
      </ChartTools>
      <p className="insight-line">ROC-AUC en prueba: {decimal(logistic.roc.auc_test, 3)} para logística y {decimal(tree.roc.auc_test, 3)} para el árbol. Una diferencia descriptiva no prueba superioridad general.</p>
      <Evidence result="results/modelado/comparacion_modelos_clasificacion.csv · métricas JSON H3.1 y H3.2"
        method="Mismos índices de prueba, objetivo y partición. Se usa el umbral estándar para las métricas por clase · scripts/entrenar_arbol_clasificacion.py"
        denominator="Viviendas de prueba con respuesta determinada. ROC-AUC recorre los umbrales."
        limitation="La comparación no incluye intervalos de incertidumbre ni una prueba en otro censo." ids="H31-0.50-* · H32-0.50-*" />
    </article>
    <DataTable title="Métricas y diferencias entre entrenamiento y prueba" filename="comparacion-clasificadores"
      headers={["Métrica", "Logística train", "Logística test", "Δ logística (pp)", "Árbol train", "Árbol test", "Δ árbol (pp)"]}
      rows={models.map(({ key, name }) => [name, logistic.metricas.train[key], logistic.metricas.test[key],
        (logistic.metricas.test[key] - logistic.metricas.train[key]) * 100, tree.metricas.train[key],
        tree.metricas.test[key], (tree.metricas.test[key] - tree.metricas.train[key]) * 100])}
      formatted={(row, column) => column === 0 ? row[0] :
        column === 3 || column === 6 ? decimal(Number(row[column])) + " pp" :
          row[0] === "ROC-AUC" ? decimal(Number(row[column]), 4) : percentage(Number(row[column]) * 100)} />
    <div className="analysis-split">
      <article className="analysis-card"><h2>Logística para leer asociaciones</h2><p>Los odds ratios permiten interpretar términos ajustados. La forma del modelo puede simplificar interacciones complejas.</p><a href="#logistica">Consultar regresión logística</a></article>
      <article className="analysis-card"><h2>Árbol para explicar rutas de decisión</h2><p>Las divisiones describen combinaciones de características. La complejidad puede disminuir la estabilidad de las reglas entre muestras.</p><a href="#clasificacion">Consultar árbol de clasificación</a></article>
    </div>
  </>;
}

export function RegressionView() {
  const resource = useResource(api.arbolRegresion);
  return <>
    <ViewTitle phase="Árbol de regresión municipal" title="El modelo reduce el error frente al promedio de entrenamiento">
      H3.3 estima el porcentaje de viviendas con algún Internet de cada municipio, con la variante oficial seleccionada por validación cruzada.
    </ViewTitle>
    <AwaitData resource={resource}>{(model) => {
      const reduction = model.baseline.metricas_test.mae > 0 ?
        (1 - model.metricas.test.mae / model.baseline.metricas_test.mae) * 100 : null;
      const maxResidual = Math.max(...model.real_vs_predicho.map((item) => Math.abs(item.error)));
      const bound = Math.max(5, Math.ceil(maxResidual / 5) * 5);
      return <>
        <div className="headline-kpis headline-kpis--three">
          <article><div className="kpi-label">MAE del árbol · variante {model.seleccion_features.variante}</div><strong>{decimal(model.metricas.test.mae, 3)} pp</strong><span>{model.particion.test} municipios de prueba</span></article>
          <article><div className="kpi-label">MAE del baseline</div><strong>{decimal(model.baseline.metricas_test.mae, 3)} pp</strong><span>Promedio de entrenamiento</span></article>
          <article><div className="kpi-label">Reducción del MAE</div><strong>{reduction === null ? "No disponible" : percentage(reduction, 1)}</strong><span>R² de prueba: {decimal(model.metricas.test.r2, 3)}</span></article>
        </div>
        <RegressionTreeSection model={model} />
        <DataTable title="Variantes comparadas con validación cruzada" filename="h33-variantes"
          headers={["Variante", "MSE CV (pp²)", "Desviación (pp²)", "Selección"]}
          rows={model.comparacion_features.map((variant) => [variant.variante, variant.best_mse_cv, variant.std_mse_cv, variant.seleccionada ? "Oficial" : "Evaluada"])}
          formatted={(row, col) => col === 1 || col === 2 ? decimal(Number(row[col]), 3) : row[col]} />
        <article className="analysis-card">
          <h2>Los residuos muestran dónde el modelo subestima el acceso</h2>
          <ChartTools title="Residuos por valor predicho" source="INE · results/modelado/predicciones_arbol_regresion_test.csv" filename="h33-residuos">
            <XYPlot title="Residuos por valor predicho" xLabel="Acceso predicho (%)" yLabel="Residuo (pp)"
              xTicks={[0, 25, 50, 75, 100]} yTicks={[-bound, -bound / 2, 0, bound / 2, bound]}
              series={[
                { name: "Municipios de test", kind: "dots", color: "#08766d", points: model.real_vs_predicho.map((row) => ({
                  x: row.valor_predicho, y: row.error, label: row.municipio + " · " + decimal(row.error) + " pp",
                })) },
                { name: "Residuo cero", kind: "reference", color: "#586c81", points: [{ x: 0, y: 0 }, { x: 100, y: 0 }] },
              ]} />
          </ChartTools>
          <p className="insight-line">El residuo es real menos predicho. Los puntos positivos identifican municipios para los que se estimó una tasa menor que la observada.</p>
        </article>
        <Evidence result="results/modelado/metricas_arbol_regresion.json · results/modelado/predicciones_arbol_regresion_test.csv"
          method="Árbol de regresión variante oficial y DummyRegressor · scripts/entrenar_arbol_regresion.py"
          denominator={formatNumber(model.registros.municipios) + " municipios; " + model.particion.test + " en prueba. El objetivo es una tasa del universo TIC municipal."}
          limitation="Una partición pequeña y datos agregados limitan la generalización a otros territorios o a viviendas individuales."
          date={model.generado_en} ids="H33-CV-* · H33-B-* · H33-base-*" />
      </>;
    }}</AwaitData>
  </>;
}

export function EvaluationView() {
  const tree = useResource(api.arbolClasificacion);
  const regression = useResource(api.arbolRegresion);
  const clusters = useResource(api.kmeans);
  return <>
    <ViewTitle phase="Evaluación integral" title="Cada técnica responde una pregunta diferente">
      Accuracy, R² y silueta tienen interpretaciones distintas. La elección comienza por la unidad de análisis y el objetivo.
    </ViewTitle>
    <div className="story-grid evaluation-grid">
      <article className="analysis-card"><p className="eyebrow">Una vivienda</p><h2>Clasificar el acceso</h2>
        <AwaitData resource={tree}>{(data) => <strong className="large-number">{decimal(data.metricas.test.roc_auc, 3)} <small>ROC-AUC del árbol</small></strong>}</AwaitData>
        <p>Objetivo binario Sí/No. ROC-AUC mide discriminación. Precision, Recall y F1 interpretan errores a un umbral.</p>
        <p>Sirve para estudiar perfiles de viviendas. La prueba aleatoria limita la evaluación de generalización territorial.</p><a href="#comparacion">Comparar clasificadores</a></article>
      <article className="analysis-card"><p className="eyebrow">Un municipio</p><h2>Estimar una tasa</h2>
        <AwaitData resource={regression}>{(data) => <strong className="large-number">{decimal(data.metricas.test.mae, 3)} <small>pp de MAE</small></strong>}</AwaitData>
        <p>Objetivo continuo. MAE y RMSE miden error en puntos porcentuales. R² compara el ajuste con la variación del objetivo.</p>
        <p>Sirve como referencia municipal y para analizar residuos. La prueba contiene pocos municipios.</p><a href="#regresion">Revisar errores territoriales</a></article>
      <article className="analysis-card"><p className="eyebrow">Un municipio</p><h2>Identificar perfiles</h2>
        <AwaitData resource={clusters}>{(data) => <strong className="large-number">{decimal(data.silueta_media, 3)} <small>de silueta</small></strong>}</AwaitData>
        <p>Sin objetivo etiquetado. La silueta evalúa la separación interna, mientras que la inercia describe la dispersión en cada grupo.</p>
        <p>Sirve para explorar municipios similares. Los perfiles dependen de las variables y la escala.</p><a href="#segmentacion">Revisar perfiles</a></article>
    </div>
    <Evidence result="results/modelado/metricas_arbol_clasificacion.json · metricas_arbol_regresion.json · kmeans_evaluacion.csv"
      method="Clasificación supervisada, regresión supervisada y segmentación no supervisada"
      denominator="Viviendas de prueba, municipios de prueba y municipios agrupados, respectivamente"
      limitation="Las métricas se interpretan con su escala y objetivo específicos." ids="H32-0.50-roc_auc · H33-B-mae · H41-silueta" />
  </>;
}
