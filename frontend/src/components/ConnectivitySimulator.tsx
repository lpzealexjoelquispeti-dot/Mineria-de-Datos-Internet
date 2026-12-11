import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Building2, Check, GitBranch, House, Phone, RotateCcw, UsersRound, Wifi } from "lucide-react";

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
const pasos: { titulo: string; campos: (keyof Vivienda)[]; icono: typeof House }[] = [
  { titulo: "Vivienda y ubicación", campos: ["urbrur", "v01_tipoviv", "v09_energia"], icono: Building2 },
  { titulo: "Dispositivos", campos: ["v19c_compu", "v19d_celular"], icono: Phone },
  { titulo: "Habitantes y espacio", campos: ["v13_habitac", "tot_pers"], icono: UsersRound },
];

export function ConnectivitySimulator() {
  const preguntas = useResource(api.preguntas);
  return <>
    <ViewTitle icon={House} title="Simulador de conectividad" phase="Clasificación de viviendas">
      Responde siete preguntas sobre una vivienda habitada o carga un ejemplo para ver cómo estiman su acceso los dos modelos.
    </ViewTitle>
    <AwaitData resource={preguntas}>{(datos) => <Formulario preguntas={datos} />}</AwaitData>
    <Evidence result="results/modelos · results/solucion/calibracion.json" model="Regresión logística y árbol de clasificación"
      method="Inferencia con los pipelines entrenados y explicación local del logit y de la ruta del árbol."
      variables="urbrur, v01_tipoviv, v09_energia, v19c_compu, v19d_celular, v13_habitac y tot_pers."
      notebook="notebooks/Regresion_Logistica_Internet_LaPaz.ipynb · notebooks/H3_2_Arbol_Clasificacion_Internet_LaPaz.ipynb"
      script="src/logistic_regression.py · src/decision_tree_classification.py" metric="Probabilidad de acceso, umbral y clase"
      denominator="Una vivienda hipotética. La calibración descriptiva usa el conjunto común de prueba censal."
      limitation="Las asociaciones sirven para orientar una verificación voluntaria. No prueban que modificar una característica vaya a cambiar el acceso."
      ids="H31-0.50-* · H32-Youden-*" />
  </>;
}

type Caso = { nombre: string; prediccion: Prediccion };

function Formulario({ preguntas }: { preguntas: Preguntas }) {
  const [datos, setDatos] = useState<Partial<Vivienda>>({});
  const [paso, setPaso] = useState(0);
  const [nombre, setNombre] = useState("Caso personalizado");
  const [resultado, setResultado] = useState<Caso>();
  const [referencia, setReferencia] = useState<Caso>();
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const identificador = useRef<HTMLLegendElement>(null);
  const pasoActual = pasos[paso] ?? pasos[0]!;
  const respondidas = Object.values(datos).filter((v) => v !== undefined).length;
  const valido = (p: number) => pasos[p]?.campos.every((c) => Number.isInteger(datos[c]) && (datos[c] ?? 0) >= 1) ?? false;

  function mover(destino: number) {
    setPaso(destino);
    window.requestAnimationFrame(() => identificador.current?.focus({ preventScroll: true }));
  }

  function cargar(ejemplo: (typeof ejemplos)[number]) {
    setDatos(ejemplo.datos); setNombre(ejemplo.nombre); setResultado(undefined); setError(""); mover(pasos.length - 1);
  }

  function reiniciar() {
    setDatos({}); setNombre("Caso personalizado"); setResultado(undefined); setError(""); mover(0);
  }

  async function estimar(event: FormEvent) {
    event.preventDefault();
    if (paso < pasos.length - 1) { mover(paso + 1); return; }
    const primero = pasos.findIndex((_, i) => !valido(i));
    if (primero >= 0) { mover(primero); return; }
    setCargando(true); setError(""); setResultado(undefined);
    try { setResultado({ nombre, prediccion: await api.predecir(datos as Vivienda) }); }
    catch (err) { setError(err instanceof Error ? err.message : "No se pudo estimar el acceso."); }
    finally { setCargando(false); }
  }

  return <>
    <form className="analysis-card dwelling-form" onSubmit={estimar}>
      <div className="dwelling-progress">
        <div><h2>Perfil de vivienda</h2><span>{respondidas} de 7 respuestas · paso {paso + 1} de {pasos.length}</span></div>
        <button className="button" type="button" onClick={reiniciar} disabled={cargando || !respondidas}><RotateCcw size={16} aria-hidden="true" /> Reiniciar</button>
        <progress aria-label="Preguntas respondidas" value={respondidas} max={7} />
      </div>
      <div className="dwelling-steps" role="group" aria-label="Pasos del formulario">
        {pasos.map(({ titulo, icono: Icon }, i) => <button className="button" key={titulo} type="button" aria-current={paso === i ? "step" : undefined}
          disabled={cargando || i > paso && !pasos.slice(0,i).every((_, index) => valido(index))} onClick={() => mover(i)}>
          {valido(i) ? <Check size={17} aria-hidden="true" /> : <Icon size={17} aria-hidden="true" />}{titulo}
        </button>)}
      </div>
      <div className="solution-actions dwelling-examples" aria-label="Ejemplos hipotéticos">
        <span>Cargar un ejemplo</span>{ejemplos.map((e) => <button className="button" type="button" key={e.nombre} disabled={cargando}
          aria-pressed={nombre === e.nombre} onClick={() => cargar(e)}>{e.nombre}</button>)}
      </div>
      <fieldset className="dwelling-stage" disabled={cargando} key={paso}>
        <legend ref={identificador} tabIndex={-1}>{pasoActual.titulo}</legend>
        <div className="solution-fields">
          {pasoActual.campos.map((clave) => {
            const { pregunta, opciones } = preguntas[clave];
            const id = "vivienda-" + clave;
            const editar = (value: string) => { setDatos({ ...datos, [clave]: value === "" ? undefined : Number(value) }); setNombre("Caso personalizado"); setResultado(undefined); setError(""); };
            return opciones.length > 0 && opciones.length <= 3 ? <fieldset className="choice-group" key={clave}>
              <legend>{pregunta}</legend><div>{opciones.map((opcion) => <label className="choice" key={opcion.codigo}>
                <input type="radio" name={id} required checked={datos[clave] === opcion.codigo} onChange={() => editar(String(opcion.codigo))} />
                <span>{opcion.etiqueta}</span>
              </label>)}</div>
            </fieldset> : <label htmlFor={id} key={clave}>{pregunta}
              {opciones.length ? <select id={id} value={datos[clave] ?? ""} required onChange={(e) => editar(e.target.value)}>
                <option value="">Selecciona una respuesta</option>{opciones.map((opcion) => <option value={opcion.codigo} key={opcion.codigo}>{opcion.etiqueta}</option>)}
              </select> : <input id={id} type="number" min={1} max={9999} step={1} required value={datos[clave] ?? ""} onChange={(e) => editar(e.target.value)} />}
            </label>;
          })}
        </div>
      </fieldset>
      <div className="solution-actions dwelling-controls">
        {paso > 0 && <button className="button" type="button" onClick={() => mover(paso - 1)} disabled={cargando}><ArrowLeft size={17} aria-hidden="true" /> Anterior</button>}
        <button className="button solution-primary" type="submit" disabled={cargando}>
          {cargando ? "Calculando…" : paso < pasos.length - 1 ? "Siguiente" : "Estimar conectividad"}<ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
      {error && <p className="solution-error" role="alert">{error}</p>}
    </form>
    {referencia && <div className="solution-note dwelling-saved"><strong>Referencia guardada · {referencia.nombre}</strong>
      <button className="button" type="button" onClick={() => setReferencia(undefined)}>Quitar referencia</button></div>}
    {resultado && <Resultado caso={resultado} referencia={referencia} guardar={() => setReferencia(resultado)} />}
  </>;
}

function Resultado({ caso, referencia, guardar }: { caso: Caso; referencia?: Caso; guardar: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [comun, setComun] = useState(false);
  useEffect(() => { heading.current?.focus(); }, []);
  const { logistica, arbol, importancia_global: importancia, calibracion } = caso.prediccion;
  const corteLog = comun ? arbol.umbral_estandar : logistica.umbral, corteArbol = comun ? arbol.umbral_estandar : arbol.umbral;
  const clases = [logistica.acceso >= corteLog, arbol.acceso >= corteArbol];
  const diferentes = clases[0] !== clases[1];
  const distintosComun = (logistica.acceso >= arbol.umbral_estandar) !== (arbol.acceso >= arbol.umbral_estandar);

  return <section className="analysis-card dwelling-result" aria-labelledby="estimaciones">
    <div className="card-heading"><div><h2 id="estimaciones" tabIndex={-1} ref={heading}>Estimaciones de los modelos</h2><p>{caso.nombre}</p></div>
      <button className="button" type="button" onClick={guardar} disabled={referencia === caso}>Guardar para comparar</button></div>
    <div className="segment-controls" role="group" aria-label="Umbral de clasificación">
      <button className="button" type="button" aria-pressed={!comun} onClick={() => setComun(false)}>Umbrales oficiales</button>
      <button className="button" type="button" aria-pressed={comun} onClick={() => setComun(true)}>Común · {percentage(arbol.umbral_estandar * 100, 0)}</button>
    </div>
    <div className="dwelling-probabilities">
      {([ ["Regresión logística", logistica, corteLog], ["Árbol de clasificación", arbol, corteArbol] ] as const).map(([titulo, modelo, corte], i) =>
        <section className="dwelling-probability" key={titulo}>
          <h3><Wifi size={18} aria-hidden="true" /> {titulo}</h3>
          <div className="solution-prob-labels"><span><strong>{percentage(modelo.acceso * 100)}</strong> Con acceso</span><span><strong>{percentage(modelo.sin_acceso * 100)}</strong> Sin acceso</span></div>
          <div className="prob-track" role="img" aria-label={`${titulo}: ${percentage(modelo.acceso * 100)} de probabilidad de acceso, con umbral de ${percentage(corte * 100)}`}>
            <i className="prob-fill" style={{ width: `${modelo.acceso * 100}%` }} /><i className="prob-threshold" style={{ left: `${corte * 100}%` }} />
          </div>
          <div className="prob-reading"><strong>{clases[i] ? "Clasifica con acceso" : "Clasifica sin acceso"}</strong><span>Umbral {percentage(corte * 100, 0)}</span></div>
        </section>)}
    </div>
    <div className={diferentes ? "solution-note solution-note--attention" : "solution-note"}>
      <strong>{diferentes ? "Los modelos discrepan" : "Los modelos coinciden"}</strong>
      <p>Diferencia entre probabilidades de acceso: {decimal(Math.abs(arbol.acceso - logistica.acceso) * 100)} pp. {distintosComun
        ? "Las probabilidades quedan en lados distintos del corte común."
        : caso.prediccion.discrepan ? "El corte común produce la misma clase. La discrepancia oficial surge al aplicar los umbrales propios." : "Aplicar un mismo corte mantiene la coincidencia en este caso."}</p>
      <p>{clases.includes(false) ? "Verifica con la vivienda el acceso real, los servicios disponibles, el costo y los dispositivos antes de valorar una intervención." : "Si el caso se incluye en un diagnóstico, confirma el acceso y la calidad del servicio con la vivienda."}</p>
    </div>
    {referencia && referencia !== caso && <div className="data-table" role="region" aria-label="Comparación de casos" tabIndex={0}><table><thead>
      <tr><th>Caso</th><th>Logística, acceso</th><th>Árbol, acceso</th></tr></thead><tbody>
      {[referencia, caso].map((c, i) => <tr key={i}><th>{c.nombre} {i === 0 ? "(referencia)" : "(actual)"}</th>
        <td>{percentage(c.prediccion.logistica.acceso * 100)}</td><td>{percentage(c.prediccion.arbol.acceso * 100)}</td></tr>)}
    </tbody></table></div>}
    <div className="dwelling-explanations">
      <section>
        <h3><GitBranch size={18} aria-hidden="true" /> Ruta real del árbol</h3>
        <ol className="dwelling-route">{arbol.ruta.map((p, i) => <li key={p.nodo} style={{ "--route-step": i } as CSSProperties}>
          <details><summary><span>Nodo {p.nodo}</span> {etiquetas[p.variable]} <strong>{p.rama}</strong></summary>
            <p>{p.categoria ? <>Indicador de la categoría «{p.categoria}» = {decimal(p.valor, 0)}.</> : <>Valor procesado {decimal(p.valor, 1)}.</>}
              {" "}Condición que sigue el caso: {decimal(p.valor, 1)} {p.operador} {decimal(p.umbral, 2)}. Siguiente nodo {p.siguiente}.{p.imputado && " Se utilizó el valor imputado del pipeline."}</p>
          </details>
        </li>)}</ol>
        <p className="route-leaf">Hoja {arbol.hoja.nodo} · {formatNumber(arbol.hoja.viviendas_entrenamiento)} viviendas de entrenamiento.</p>
      </section>
      <section>
        <h3>Cómo se forma el logit</h3>
        <p>Intercepto {decimal(logistica.intercepto, 3)} + contribuciones = <strong>{decimal(logistica.logit, 3)}</strong>. La función logística transforma la suma en {percentage(logistica.acceso * 100)}.</p>
        <dl className="logit-contributions">{[...logistica.contribuciones].sort((a, b) => Math.abs(b.logit) - Math.abs(a.logit)).map((fila) =>
          <div key={fila.variable}><dt>{etiquetas[fila.variable]}<small>{fila.valor_modelo}{fila.referencia && ` · ref. ${fila.referencia}`}{fila.imputado && " · imputado"}</small></dt>
            <dd data-negative={fila.logit < 0 || undefined}>{fila.logit > 0 ? "+" : ""}{decimal(fila.logit, 3)}</dd></div>)}</dl>
        <details className="solution-details"><summary>Coeficientes y odds ratios</summary>
          {logistica.contribuciones.filter((i) => i.coeficiente != null).map((i) => <p key={i.variable}>{etiquetas[i.variable]} · coeficiente {decimal(i.coeficiente ?? 0, 3)} · OR {decimal(Math.exp(i.coeficiente ?? 0), 3)}</p>)}
          <p>Para las categorías se compara con la referencia. En variables numéricas el OR corresponde a una unidad adicional. Las contribuciones describen el cálculo del caso.</p>
        </details>
      </section>
    </div>
    <details className="solution-details"><summary>Importancia global y calibración</summary>
      <p>La importancia global del árbol mide reducción de impureza en los datos de entrenamiento. Celular, computadora y área son motivos para investigar diferencias territoriales y de equipamiento.</p>
      <dl className="global-tree-importance">{importancia.map((v) => <div key={v.variable}><dt>{etiquetas[v.variable]}</dt><dd><meter min={0} max={1} value={v.importancia} />{percentage(v.importancia * 100)}</dd></div>)}</dl>
      <p>Brier en {formatNumber(calibracion.logistica.n)} casos de prueba: logística {decimal(calibracion.logistica.brier, 4)} y árbol {decimal(calibracion.arbol.brier, 4)}. Consulta el <a href="#comparacion">rendimiento validado</a> y la <a href="#logistica">lectura de asociaciones globales</a>.</p>
    </details>
  </section>;
}
