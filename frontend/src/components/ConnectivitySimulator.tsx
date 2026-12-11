import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, House } from "lucide-react";

import { useResource } from "../hooks/useResource";
import { api } from "../services/api";
import type { Prediccion, Preguntas, Vivienda } from "../types/solucion";
import { formatNumber } from "../utils/format";
import { AwaitData, Evidence, ViewTitle, decimal, percentage } from "./AnalysisUI";

const ejemplos = [
  { nombre: "Rural · sin dispositivos", datos: { urbrur: 2, v01_tipoviv: 1, v09_energia: 3, v19c_compu: 2, v19d_celular: 2, v13_habitac: 2, tot_pers: 4 } },
  { nombre: "Rural · con celular", datos: { urbrur: 2, v01_tipoviv: 1, v09_energia: 1, v19c_compu: 2, v19d_celular: 1, v13_habitac: 2, tot_pers: 4 } },
  { nombre: "Urbana · con dispositivos", datos: { urbrur: 1, v01_tipoviv: 3, v09_energia: 1, v19c_compu: 1, v19d_celular: 1, v13_habitac: 4, tot_pers: 4 } },
] satisfies { nombre: string; datos: Vivienda }[];

const etiquetas: Record<keyof Vivienda, string> = {
  urbrur: "Área", v01_tipoviv: "Tipo de vivienda", v09_energia: "Fuente de energía",
  v19c_compu: "Computadora, laptop o tablet", v19d_celular: "Teléfono celular", v13_habitac: "Habitaciones", tot_pers: "Personas",
};

export function ConnectivitySimulator() {
  const preguntas = useResource(api.preguntas);
  return <>
    <ViewTitle icon={House} title="Simulador de conectividad" phase="Clasificación de viviendas">
      Completa los datos de una vivienda habitada o carga un ejemplo para comparar las estimaciones de los dos modelos.
    </ViewTitle>
    <AwaitData resource={preguntas}>{(datos) => <Formulario preguntas={datos} />}</AwaitData>
    <Evidence result="results/modelos · results/solucion/calibracion.json"
      method="Pipelines originales, predict_proba y ruta del árbol sobre la entrada transformada."
      denominator="Una vivienda hipotética. Calibración descriptiva sobre el conjunto de prueba censal común."
      limitation="Estimaciones para orientar verificación voluntaria. No deben determinar la elegibilidad ni sustituir una visita de campo."
      ids="H31-0.50-* · H32-Youden-*" />
  </>;
}

function Formulario({ preguntas }: { preguntas: Preguntas }) {
  const [datos, setDatos] = useState<Partial<Vivienda>>({});
  const [resultado, setResultado] = useState<Prediccion>();
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function estimar(event: FormEvent) {
    event.preventDefault();
    setCargando(true);
    setError("");
    setResultado(undefined);
    try {
      setResultado(await api.predecir(datos as Vivienda));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo estimar el acceso.");
    } finally {
      setCargando(false);
    }
  }

  return <>
    <form className="analysis-card solution-form" onSubmit={estimar}>
      <fieldset disabled={cargando}>
        <legend>Características de la vivienda</legend>
        <div className="solution-actions" aria-label="Ejemplos hipotéticos">
          <span>Cargar un ejemplo</span>
          {ejemplos.map(({ nombre, datos: caso }) => <button type="button" className="button" key={nombre} onClick={() => {
            setDatos(caso); setResultado(undefined); setError("");
          }}>{nombre}</button>)}
        </div>
        <div className="solution-fields">
          {(Object.keys(etiquetas) as (keyof Vivienda)[]).map((clave) => {
            const { pregunta, opciones } = preguntas[clave];
            const id = "vivienda-" + clave;
            const editar = (value: string) => {
              setDatos({ ...datos, [clave]: value === "" ? undefined : Number(value) });
              setResultado(undefined); setError("");
            };
            return <label htmlFor={id} key={clave}>{pregunta}
              {opciones.length ? <select id={id} value={datos[clave] ?? ""} required onChange={(e) => editar(e.target.value)}>
                <option value="">Selecciona una respuesta</option>
                {opciones.map((opcion) => <option value={opcion.codigo} key={opcion.codigo}>{opcion.etiqueta}</option>)}
              </select> : <input id={id} type="number" min={1} max={9999} step={1} required value={datos[clave] ?? ""}
                onChange={(e) => editar(e.target.value)} />}
            </label>;
          })}
        </div>
        <button className="button solution-primary" type="submit">{cargando ? "Calculando…" : "Estimar conectividad"}<ArrowRight size={17} aria-hidden="true" /></button>
      </fieldset>
      {error && <p className="solution-error" role="alert">{error}</p>}
    </form>
    <div aria-live="polite" aria-atomic="true" className="sr-only">
      {cargando ? "Calculando estimaciones." : resultado ? (resultado.discrepan ? "Resultados disponibles. Los modelos discrepan." : "Resultados disponibles. Los modelos coinciden.") : ""}
    </div>
    {resultado && <Resultado prediccion={resultado} />}
  </>;
}

function Resultado({ prediccion }: { prediccion: Prediccion }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);
  const { logistica, arbol, discrepan, importancia_global: importancia, calibracion } = prediccion;
  const hayRiesgo = logistica.clasificacion === "sin_acceso" || arbol.clasificacion === "sin_acceso";
  return <section className="analysis-card solution-results" aria-labelledby="estimaciones">
    <h2 id="estimaciones" ref={heading} tabIndex={-1}>Estimaciones de los modelos</h2>
    <div className="solution-probabilities">
      {([ ["Regresión logística", logistica, "umbral publicado"], ["Árbol de clasificación", arbol, "umbral de Youden"] ] as const).map(([nombre, modelo, criterio]) =>
        <section key={nombre}>
          <h3>{nombre}</h3>
          <div className="solution-prob-labels"><span><strong>{percentage(modelo.acceso * 100)}</strong> Algún acceso</span>
            <span><strong>{percentage(modelo.sin_acceso * 100)}</strong> Sin acceso</span></div>
          <meter min={0} max={1} value={modelo.acceso} aria-label={nombre + ": probabilidad estimada de algún acceso"} />
          <p><strong>{modelo.clasificacion === "acceso" ? "Clasifica con acceso" : "Clasifica sin acceso"}</strong> · {criterio} {percentage(modelo.umbral * 100, 0)}
            {modelo === arbol && <> · estándar de comparación {percentage(arbol.umbral_estandar * 100, 0)}</>}</p>
        </section>)}
    </div>
    <div className={discrepan ? "solution-note solution-note--attention" : "solution-note"}>
      <strong>{discrepan ? "Los modelos discrepan" : "Los modelos coinciden"}</strong>
      <p>{hayRiesgo ? "Verificar acceso declarado, disponibilidad del servicio, costo y dispositivos. Si se confirma una barrera, evaluar opciones con el hogar y el municipio." : "Si se incluye la vivienda en el diagnóstico, confirmar disponibilidad y uso del servicio. La estimación no mide su calidad."}</p>
    </div>
    <details open className="solution-details">
      <summary>Ruta de decisión · {arbol.ruta.length} divisiones</summary>
      <ol className="solution-route">
        {arbol.ruta.map((paso) => <li key={paso.nodo}><strong>{etiquetas[paso.variable]}</strong>
          {paso.categoria ? <> · categoría evaluada «{paso.categoria}» · {paso.valor ? "presente" : "ausente"}</> : <> · {decimal(paso.valor, 0)} {paso.operador} {decimal(paso.umbral, 2)}</>}
          {paso.imputado && <> · valor imputado con el criterio original</>}
        </li>)}
      </ol>
      <p>Hoja {arbol.hoja.nodo} · {formatNumber(arbol.hoja.viviendas_entrenamiento)} viviendas de entrenamiento.</p>
    </details>
    <details className="solution-details">
      <summary>Importancia global y calibración</summary>
      <p>La importancia global mide reducción de impureza al entrenar. La ruta anterior describe las divisiones recorridas por esta vivienda.</p>
      <ul>{importancia.map(({ variable, importancia: peso }) => <li key={variable}>{etiquetas[variable]} · {percentage(peso * 100)}</li>)}</ul>
      <p>En {formatNumber(calibracion.logistica.n)} casos de prueba, el Brier fue {decimal(calibracion.logistica.brier, 4)} en logística y {decimal(calibracion.arbol.brier, 4)} en árbol. La diferencia ponderada entre probabilidades medias y frecuencias observadas en diez intervalos fue {percentage(calibracion.logistica.ece_10 * 100)} y {percentage(calibracion.arbol.ece_10 * 100)}, respectivamente.</p>
      <p>Son probabilidades estimadas. La calibración depende del tamaño de los intervalos y solo se evaluó en el mismo censo. <a href="#logistica">Consultar coeficientes y referencias</a>.</p>
    </details>
  </section>;
}
