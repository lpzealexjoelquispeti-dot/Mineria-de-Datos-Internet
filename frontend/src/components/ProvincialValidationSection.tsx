import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

import { useProvincialValidation } from "../hooks/useProvincialValidation";
import { ChartTools, Evidence, ViewTitle } from "./AnalysisUI";
import { ProvincialDetail } from "./ProvincialDetail";
import { LoadingState } from "./States";

const formatError = new Intl.NumberFormat("es-BO", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format;

export function ProvincialValidationSection() {
  const { data, error, retry } = useProvincialValidation();
  const summary = data?.resumen;
  const biggestErrors = data?.provincias.slice(0, 6);

  return (
    <section className="model-section regression-section" aria-label="Validación provincial complementaria">
      <ViewTitle phase="Evaluación" title="Validación por provincias">
        El árbol predice el acceso a Internet de los municipios de una provincia tras entrenar con las demás.
      </ViewTitle>
      {!data && !error && <LoadingState />}
      {error && <div className="state-card state-card--error" role="alert">
        <div><strong>No se pudo cargar la validación provincial</strong><p>{error}</p></div>
        <button type="button" onClick={retry}>Reintentar</button>
      </div>}
      {summary && biggestErrors && <>
        <div className="model-metrics regression-metrics" aria-label="Resultados de la validación provincial">
          <article><span>Error medio del árbol</span><strong>{formatError(summary.arbol.mae)} pp</strong><small>{summary.municipios} municipios</small></article>
          <article><span>Error medio de la referencia</span><strong>{formatError(summary.base.mae)} pp</strong><small>Media del entrenamiento</small></article>
          <article><span>Provincias con menor error del árbol</span><strong>{summary.provincias_con_menor_mae_del_arbol} de {summary.provincias}</strong></article>
          <article><span>Provincias con menor error de la referencia</span><strong>{summary.provincias_con_menor_mae_de_la_base} de {summary.provincias}</strong></article>
        </div>
        <article className="model-card">
          <div className="model-card__heading">
            <h2>Provincias con mayor error del árbol</h2>
          </div>
          <ChartTools title="Provincias con mayor error del árbol" filename="errores-por-provincia"
            source="Censo 2024 · results/validacion_provincial/errores_por_provincia.csv"
            legend={["Árbol municipal", "Media de entrenamiento"]}>
          <div className="provincial-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={biggestErrors} layout="vertical" margin={{ top: 10, right: 24, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" unit=" pp" />
                <YAxis type="category" dataKey="provincia" width={132} tick={{ fontSize: 13 }} />
                <Tooltip formatter={(value: number) => `${formatError(value)} pp`} />
                <Legend />
                <Bar dataKey="mae_arbol_pp" name="Árbol municipal" fill="#167f87" />
                <Bar dataKey="mae_base_pp" name="Media de entrenamiento" fill="#a25737" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          </ChartTools>
          <p className="model-disclaimer">El MAE es el error absoluto medio. Se mide en puntos porcentuales de acceso a Internet.</p>
        </article>
        {data && data.provincias.length > 0 && <ProvincialDetail provinces={data.provincias} />}
        <Evidence result="results/validacion_provincial/errores_por_provincia.csv"
          method="LeaveOneGroupOut por provincia y GroupKFold interno para elegir A/B · src/validacion_provincial.py"
          denominator="87 municipios de 20 provincias"
          limitation="Evaluación territorial complementaria a la partición oficial de 18 municipios." />
      </>}
    </section>
  );
}
