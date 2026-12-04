import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

import { useProvincialValidation } from "../hooks/useProvincialValidation";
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
    <section className="model-section regression-section" aria-labelledby="provincial-title">
      <div className="model-hero model-hero--regression">
        <div>
          <h2 id="provincial-title">Validación por provincias</h2>
          <p>En cada prueba se reserva una provincia completa. El árbol se ajusta con los municipios de las demás provincias.</p>
        </div>
      </div>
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
            <h3>Provincias con mayor error del árbol</h3>
          </div>
          <div className="provincial-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={biggestErrors} layout="vertical" margin={{ top: 10, right: 24, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" unit=" pp" />
                <YAxis type="category" dataKey="provincia" width={128} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value: number) => `${formatError(value)} pp`} />
                <Legend />
                <Bar dataKey="mae_arbol_pp" name="Árbol municipal" fill="#167f87" />
                <Bar dataKey="mae_base_pp" name="Media de entrenamiento" fill="#a25737" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="model-disclaimer">El MAE es el error absoluto medio. Se mide en puntos porcentuales de acceso a Internet.</p>
        </article>
        {data && data.provincias.length > 0 && <ProvincialDetail provinces={data.provincias} />}
      </>}
    </section>
  );
}
