import { useEffect, useState } from "react";
import { api } from "../services/api";
import type { ProvincialDetailResponse, ProvincialError } from "../types/api";
import { LoadingState } from "./States";

const number = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 2 }).format;
const signed = new Intl.NumberFormat("es-BO", {
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
}).format;
const result = {
  arbol: "El árbol tuvo menor error",
  base: "La referencia tuvo menor error",
  empate: "Ambos modelos tuvieron el mismo error",
};

export function ProvincialDetail({ provinces }: { provinces: ProvincialError[] }) {
  const [selection, setSelection] = useState<string | null>(null);
  const selected = selection ?? provinces[0]?.provincia_codigo;
  const options = [...provinces].sort((a, b) => a.provincia.localeCompare(b.provincia, "es-BO"));
  if (!selected) return null;

  return (
    <article className="model-card model-card--comparison">
      <div className="model-card__heading">
        <h3>Predicciones por municipio</h3>
        <div className="filter-bar">
          <label>
            <span id="provincial-detail-label">Provincia</span>
            <select aria-labelledby="provincial-detail-label" value={selected}
              onChange={(event) => setSelection(event.target.value)}>
              {options.map((province) => (
                <option value={province.provincia_codigo} key={province.provincia_codigo}>
                  {province.provincia} ({province.municipios})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <Predictions key={selected} code={selected} />
    </article>
  );
}

function Predictions({ code }: { code: string }) {
  const [detail, setDetail] = useState<ProvincialDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.detalleProvincial(code, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setDetail(data); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "No se pudieron cargar las predicciones.");
        }
      });
    return () => controller.abort();
  }, [code, version]);

  if (error) {
    return <div className="state-card state-card--error" role="alert">
      <p>{error}</p>
      <button type="button" onClick={() => { setError(null); setVersion((n) => n + 1); }}>Reintentar</button>
    </div>;
  }
  if (!detail) return <LoadingState />;
  const { provincia, predicciones } = detail;

  return <>
    <p className="model-disclaimer" aria-live="polite">
      {result[provincia.menor_error]} en {provincia.provincia}. MAE del árbol: {number(provincia.mae_arbol_pp)} pp.
      {" "}MAE de la referencia: {number(provincia.mae_base_pp)} pp.
    </p>
    <div className="regression-table-wrap">
      <table className="regression-table">
        <caption>Ordenado por error absoluto del árbol. Un residuo positivo indica sobreestimación.</caption>
        <thead><tr>
          <th scope="col">Municipio</th>
          <th scope="col">Observado (%)</th>
          <th scope="col">Árbol (%)</th>
          <th scope="col">Referencia (%)</th>
          <th scope="col">Residuo del árbol (pp)</th>
        </tr></thead>
        <tbody>
          {predicciones.map((row) => <tr key={row.municipio_codigo}>
            <th scope="row">{row.municipio}</th>
            <td>{number(row.observado_pp)}</td>
            <td>{number(row.pred_arbol_pp)}</td>
            <td>{number(row.pred_base_pp)}</td>
            <td>{signed(row.residuo_arbol_pp)}</td>
          </tr>)}
        </tbody>
      </table>
    </div>
  </>;
}
