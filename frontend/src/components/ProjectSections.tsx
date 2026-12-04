import { useState } from "react";
import { BookOpen } from "lucide-react";

import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import type { EvidenceRow, HallazgosResponse } from "../types/api";
import { formatDate, formatNumber } from "../utils/format";
import { AwaitData, DataTable, decimal, Evidence, ViewTitle } from "./AnalysisUI";
import { FindingsSection } from "./FindingsSection";

export function BusinessSection() {
  return <>
    <ViewTitle phase="Comprensión del negocio" title="Qué pregunta responde la demostración">
      ¿Cómo varía el acceso a Internet en La Paz entre áreas y municipios?
    </ViewTitle>
    <div className="analysis-split">
      <article className="analysis-card"><h2>Comparación territorial</h2><p>Identifica qué modalidad y qué área concentran la menor cobertura declarada.</p><a href="#exploratorio">Abrir el análisis exploratorio</a></article>
      <article className="analysis-card"><h2>Unidades de análisis</h2><p>Usa las predicciones de viviendas para clasificación y las tasas municipales para regresión y segmentación.</p><a href="#evaluacion">Contrastar las tres técnicas</a></article>
    </div>
    <details className="evidence"><summary>Alcance de la evidencia</summary><p>El INE registra acceso declarado en 2024. Para explicar causas se requieren mediciones de infraestructura, costos, continuidad y calidad del servicio.</p></details>
  </>;
}

export function DataSection({ preparation = false }: { preparation?: boolean }) {
  const inputs = useResource(api.preparacion);
  const metadata = useResource(api.metadata, !preparation);
  const quality = useResource(api.calidad, preparation);
  return <>
    <ViewTitle phase={preparation ? "Preparación y calidad" : "Comprensión de los datos"}
      title={preparation ? "Del archivo censal a cuatro bases comparables" : "Una vivienda censada es el punto de partida"}>
      {preparation ? "El universo y el denominador cambian según la pregunta. La preparación conserva esa diferencia desde la fuente." : "La base de Vivienda y el diccionario oficial del INE documentan qué se midió y cómo se codificó el acceso a Internet en 2024."}
    </ViewTitle>
    <AwaitData resource={inputs}>{(data) => <>
      <ol className="pipeline" aria-label="Flujo de preparación">
      {[
          { label: "Original nacional", count: data.registros_nacionales, text: data.columnas_originales + " columnas de Vivienda" },
          { label: "Selección de La Paz", count: data.registros_lapaz, text: data.variables_seleccionadas.length + " variables seleccionadas" },
          { label: "Universo TIC", count: data.universo_tic, text: formatNumber(data.fuera_universo) + " filas fuera del universo" },
          { label: "Clasificación / agregación", count: data.clasificacion_validos, text: "Viviendas Sí/No · " + formatNumber(data.municipios) + " municipios para H3.3 y H4.1" },
        ].map(({ label, count, text }) => <li key={label}>
          <h2>{label}</h2><strong>{formatNumber(count)}</strong><p>{text}</p>
        </li>)}
      </ol>
      <p className="insight-line">El EDA usa todo el universo TIC. Los clasificadores excluyen <strong>{formatNumber(data.exclusiones_clasificacion.target_sin_especificar_codigo_9 ?? 0)}</strong> respuestas sin especificar y cualquier clase inválida. La regresión y K-Means usan una fila por municipio.</p>
      {preparation && <article className="analysis-card">
        <h2>La integridad se verifica antes de procesar</h2>
        <p>El manifiesto de reproducibilidad comprueba los seis originales por SHA-256. El resumen EDA documenta las huellas de sus insumos y la referencia censal.</p>
        <details className="evidence"><summary>Huellas de los insumos registrados en el EDA</summary>
          <dl>{Object.entries(data.fuentes_sha256).map(([name, hash]) => <div key={name}><dt>{name}</dt><dd><code>{hash}</code></dd></div>)}</dl>
        </details>
        <Evidence result="data/manifiestos/integridad_originales.json · results/resumen_eda.json" method="Verificación de originales · scripts/descargar_datos_censo.py"
          denominator="Archivos fuente oficiales" limitation="La huella certifica identidad binaria. La validación de categorías se realiza por separado." ids="EDA-universo · EDA-no_respuesta" />
      </article>}
    </>}</AwaitData>
    {preparation ? <AwaitData resource={quality}>{(data) => <>
      <div className="story-grid">
        <article className="analysis-card"><h2>Identificadores repetidos</h2><strong className="large-number">{formatNumber(data.duplicados.i00_repeticiones_adicionales)}</strong><p>Repeticiones adicionales del identificador censal dentro del filtro departamental.</p></article>
        <article className="analysis-card"><h2>Viviendas fuera del universo TIC</h2><p>Tipos de vivienda u ocupaciones fuera del criterio metodológico. Se excluyen antes del cálculo de tasas.</p></article>
        <article className="analysis-card"><h2>Respuesta sin especificar</h2><strong className="large-number">{formatNumber(data.codigos_sin_especificar.algun_internet)}</strong><p>Observaciones reportadas en una categoría propia; no equivalen a una respuesta «No».</p></article>
      </div>
      <DataTable title="Controles de calidad por variable" filename="calidad-censo"
        headers={["Variable", "Nulos", "Vacíos CSV", "Solo espacios", "Marcador nulo", "Sin especificar", "No aplica"]}
        rows={data.valores_faltantes.map((item) => [item.variable, item.nulos_pandas, item.vacios_csv, item.solo_espacios,
          item.marcadores_nan_null_na, item.sin_especificar, item.no_aplica_codificado])} />
      <details className="evidence"><summary>Comprobaciones de coherencia del censo</summary>
        <dl>{Object.entries(data.inconsistencias).map(([name, count]) => <div key={name}><dt>{name.replaceAll("_", " ")}</dt><dd>{formatNumber(count)}</dd></div>)}</dl>
      </details>
      <Evidence result="results/tablas/faltantes.csv · results/resumen_eda.json" method="Controles de calidad y clasificación de respuestas · src/pipeline.py"
        denominator="Registros departamentales para controles de base y viviendas TIC para respuestas" limitation="Un valor sin especificar se conserva como categoría en el EDA." ids="EDA-no_respuesta" />
    </>}</AwaitData> : <AwaitData resource={metadata}>{(data) => <>
      <details className="evidence"><summary>Fuente oficial · {data.censo}</summary><p>{data.proceso}</p>
        <a href="https://cpv2024.ine.gob.bo/index.php/principal/descargas/" rel="noreferrer">Portal de descargas del INE</a></details>
      <DataTable title="Diccionario de variables seleccionadas" filename="diccionario-variables-censo"
        headers={["Variable", "Descripción", "Códigos o rango", "Fuente documental"]}
        rows={data.descripcion_variables.map((row) => [row.nombre, row.descripcion, row.codigos_o_rango, row.fuente])} />
      <Evidence result="results/tablas/diccionario_utilizado.csv" method="Selección, lectura del diccionario y contraste geográfico · src/pipeline.py"
        denominator="Variables seleccionadas del censo" limitation="Los campos de correspondencia geográfica están identificados en el diccionario utilizado."
        date={data.generado_en} ids="EDA-municipios · EDA-provincias" />
    </>}</AwaitData>}
  </>;
}

export function FindingsView() {
  const findings = useResource(api.hallazgos);
  return <>
    <ViewTitle phase="Hallazgos y recomendaciones" title="El diagnóstico debe comenzar donde el acceso es menor">
      La brecha por área orienta una primera revisión. Los modelos y la segmentación añaden perspectivas sobre viviendas y municipios.
    </ViewTitle>
    <AwaitData<HallazgosResponse> resource={findings}>{(data) => <FindingsSection findings={data} />}</AwaitData>
    <div className="story-grid">
      <article className="analysis-card"><h2>Priorizar el diagnóstico rural</h2><p>Identificar los municipios con menores tasas por área y revisar cobertura y accesibilidad. En estos lugares también conviene recopilar evidencia de terreno.</p><a href="#exploratorio">Consultar la comparación por área</a></article>
      <article className="analysis-card"><h2>Distinguir modalidad y escala</h2><p>Comparar acceso fijo y móvil dentro del mismo denominador. Revisar el número de viviendas además de la tasa antes de proponer prioridades.</p><a href="#segmentacion">Consultar perfiles municipales</a></article>
      <article className="analysis-card"><h2>Validar antes de extrapolar</h2><p>Usar errores de prueba y límites de cada técnica para planificar encuestas o verificaciones, evitando convertir asociaciones en afirmaciones causales.</p><a href="#evaluacion">Consultar límites de la evaluación</a></article>
    </div>
  </>;
}

const phases = [
  ["Comprensión del negocio", "Pregunta territorial y alcance"],
  ["Comprensión de los datos", "Inventario y diccionario"],
  ["Preparación", "Universo TIC y controles"],
  ["Modelado", "Clasificación, regresión y clustering"],
  ["Evaluación", "Prueba, baseline y silueta"],
  ["Despliegue", "API local de artefactos y React"],
];

export function MethodSection() {
  const matrix = useResource(api.trazabilidad);
  const [term, setTerm] = useState(() => new URLSearchParams(window.location.hash.split("?")[1]).get("hallazgo") ?? "");
  const [selectedId, setSelectedId] = useState("");
  return <>
    <ViewTitle phase="Reproducibilidad y metodología" title="De cada cifra a su archivo de origen">
      La matriz vincula los resultados con la fuente censal, el proceso responsable, la unidad de análisis y sus límites.
    </ViewTitle>
    <AwaitData resource={matrix}>{({ origen, items }) => {
      const filter = term.toLocaleLowerCase("es-BO");
      const visible = items.filter((row) => (row.id + " " + row.hallazgo + " " + row.tecnica).toLocaleLowerCase("es-BO").includes(filter));
      const active = visible.find((row) => row.id === selectedId) ?? visible[0];
      return <>
        <div className="filter-bar">
          <label>Buscar en la matriz<input type="search" value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Ej. brecha, H33, silueta" /></label>
          <label>Consultar un hallazgo<select value={active?.id ?? ""} onChange={(event) => setSelectedId(event.target.value)}>
            {!active && <option value="">Sin resultados</option>}
            {visible.map(({ id, hallazgo }) => <option key={id} value={id}>{id} · {hallazgo}</option>)}
          </select></label>
          <span className="filter-status" role="status">{visible.length} de {items.length} · {origen}</span>
        </div>
        {active && <TraceDetail row={active} />}
        <DataTable title="Matriz de resultados verificados" filename="matriz-resultados"
          headers={["ID", "Hallazgo", "Valor", "Unidad", "Técnica"]}
          rows={visible.map((row) => [row.id, row.hallazgo, row.valor, row.unidad, row.tecnica])}
          formatted={(row, col) => col === 0 ? <button type="button" className="trace-row"
            aria-pressed={row[0] === active?.id} onClick={() => {
              setSelectedId(String(row[0]));
              document.getElementById("traza-activa")?.focus();
            }}>{row[0]}</button> : col === 2 ? Number(row[col]).toLocaleString("es-BO", { maximumFractionDigits: 4 }) : row[col]}
          exportData={{
            headers: ["ID", "Hallazgo", "Valor", "Unidad", "Técnica", "Fuente", "Proceso", "Artefacto", "Gráfico", "Interpretación", "Limitaciones", "Generación"],
            rows: visible.map((row) => [row.id, row.hallazgo, row.valor, row.unidad, row.tecnica, row.fuente,
              row.responsable, row.resultado, row.grafico, row.interpretacion, row.limitaciones, row.generado_en]),
          }} />
      </>;
    }}</AwaitData>
    <details className="evidence"><summary><BookOpen size={17} aria-hidden="true" /> CRISP-DM y reproducción</summary>
      <ol className="crisp-steps">{phases.map(([phase, description]) => <li key={phase}><strong>{phase}</strong><span>{description}</span></li>)}</ol>
      <p>Ejecuta <code>python -m scripts.reproducir_proyecto --id entrega</code> para regenerar los resultados.</p>
    </details>
  </>;
}

function TraceDetail({ row }: { row: EvidenceRow }) {
  return <article className="analysis-card trace-detail" id="traza-activa" tabIndex={-1}>
    <h2>{row.hallazgo}</h2>
    <strong className="large-number">{Number.isInteger(row.valor) ? formatNumber(row.valor) : decimal(row.valor, 4)} <small>{row.unidad}</small></strong>
    <dl><dt>Identificador</dt><dd>{row.id} · {row.fase}</dd><dt>Técnica</dt><dd>{row.tecnica}</dd><dt>Fuente</dt><dd>{row.fuente}</dd><dt>Proceso</dt><dd>{row.responsable}</dd>
      <dt>Resultado</dt><dd><code>{row.resultado}</code></dd><dt>Gráfico</dt><dd>{row.grafico}</dd><dt>Unidad y lectura</dt><dd>{row.interpretacion}</dd>
      <dt>Limitaciones</dt><dd>{row.limitaciones}</dd><dt>Generación</dt><dd>{row.generado_en ? formatDate(row.generado_en) : "Sin fecha registrada en el artefacto"}</dd></dl>
  </article>;
}
