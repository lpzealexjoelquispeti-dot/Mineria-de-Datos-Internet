import type { HallazgosResponse } from "../types/api";


export function FindingsSection({ findings }: { findings: HallazgosResponse }) {
  return (
    <section className="findings-section">
      <div className="finding-main">
        <h2>Hallazgo principal</h2>
        <p>{findings.hallazgo_principal}</p>
      </div>
      <div className="finding-side">
        <div className="hypothesis-card">
          <div>
            <h3>Hipótesis</h3>
            <p>{findings.hipotesis}</p>
          </div>
        </div>
        <div className="conclusions-card">
          <details className="evidence"><summary>Conclusiones del análisis exploratorio</summary>
          <ol>
            {findings.conclusiones_principales.map((conclusion) => (
              <li key={conclusion}>
                <span>{conclusion}</span>
              </li>
            ))}
          </ol>
          </details>
        </div>
      </div>
    </section>
  );
}
