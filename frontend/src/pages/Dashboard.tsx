import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from "react";
import { Maximize, Menu, Minimize, Presentation, X } from "lucide-react";

import { AwaitData, Evidence } from "../components/AnalysisUI";
import { Executive } from "../components/Executive";
import { BusinessSection, DataSection, FindingsView, MethodSection } from "../components/ProjectSections";
import { LoadingState } from "../components/States";
import { useResource } from "../hooks/useResource";
import { api } from "../services/api";

const Explorer = lazy(() => import("../components/Exploratory"));
const Logistic = lazy(() => import("../components/ModelViews").then(({ LogisticView }) => ({ default: LogisticView })));
const Classifier = lazy(() => import("../components/ModelViews").then(({ TreeView }) => ({ default: TreeView })));
const Comparison = lazy(() => import("../components/ModelViews").then(({ ComparisonView }) => ({ default: ComparisonView })));
const Regression = lazy(() => import("../components/ModelViews").then(({ RegressionView }) => ({ default: RegressionView })));
const Provincial = lazy(() => import("../components/ProvincialValidationSection").then(({ ProvincialValidationSection }) => ({ default: ProvincialValidationSection })));
const Evaluation = lazy(() => import("../components/ModelViews").then(({ EvaluationView }) => ({ default: EvaluationView })));
const Clusters = lazy(() => import("../components/KMeansSection").then(({ KMeansSection }) => ({ default: KMeansSection })));
const Simulator = lazy(() => import("../components/ConnectivitySimulator").then(({ ConnectivitySimulator }) => ({ default: ConnectivitySimulator })));
const Priorities = lazy(() => import("../components/TerritorialSolution").then(({ TerritorialPriorities }) => ({ default: TerritorialPriorities })));
const Impact = lazy(() => import("../components/TerritorialSolution").then(({ ImpactSimulator }) => ({ default: ImpactSimulator })));
const Solution = lazy(() => import("../components/TerritorialSolution").then(({ SolutionPath }) => ({ default: SolutionPath })));

const NAVIGATION = [
  { name: "Territorio", links: [
    { id: "resumen", label: "Resumen ejecutivo" },
    { id: "exploratorio", label: "Análisis exploratorio" },
  ] },
  { name: "Aplicación práctica", links: [
    { id: "simulador-conectividad", label: "Simulador de conectividad" },
    { id: "priorizacion-intervenciones", label: "Priorización de intervenciones" },
    { id: "simulacion-impacto", label: "Simulación de impacto" },
    { id: "solucion", label: "Conclusiones y recorrido" },
  ] },
  { name: "Modelos y resultados", links: [
    { id: "logistica", label: "Regresión logística" },
    { id: "clasificacion", label: "Árbol de clasificación" },
    { id: "comparacion", label: "Comparación de clasificadores" },
    { id: "regresion", label: "Árbol de regresión municipal" },
    { id: "validacion-provincial", label: "Validación por provincias" },
    { id: "segmentacion", label: "Segmentación K-Means" },
    { id: "evaluacion", label: "Evaluación integral" },
    { id: "hallazgos", label: "Hallazgos y recomendaciones" },
  ] },
  { name: "Fuentes y método", links: [
    { id: "datos", label: "Comprensión de los datos" },
    { id: "preparacion", label: "Preparación y calidad" },
    { id: "negocio", label: "Comprensión del negocio" },
    { id: "metodologia", label: "Reproducibilidad y metodología" },
  ] },
] as const;

const links = NAVIGATION.flatMap(({ links }) => [...links]);
type Page = (typeof links)[number]["id"];
const municipalityCount = () => api.municipios({ limit: 1, orden: "mayor", metrica: "internet", area: "todos" });

function activePage(): Page {
  return links.find((link) => "#" + link.id === window.location.hash.split("?")[0])?.id ?? "resumen";
}

function ExecutiveView() {
  const summary = useResource(api.resumen);
  const areas = useResource(api.areas);
  const municipalities = useResource(municipalityCount);
  const metadata = useResource(api.metadata);
  return <AwaitData resource={summary}>{(data) => <AwaitData resource={areas}>{(territorial) =>
    <AwaitData resource={municipalities}>{(count) =>
      <Executive summary={data} areas={territorial} municipalities={count.total} date={metadata.data?.generado_en} />
    }</AwaitData>
  }</AwaitData>}</AwaitData>;
}

function ExplorerView() {
  const summary = useResource(api.resumen);
  const areas = useResource(api.areas);
  return <AwaitData resource={summary}>{(data) =>
    <AwaitData resource={areas}>{(territorial) => <Explorer summary={data} areas={territorial} />}</AwaitData>
  }</AwaitData>;
}

const views: Record<Page, ComponentType> = {
  resumen: ExecutiveView,
  negocio: BusinessSection,
  datos: () => <DataSection />,
  preparacion: () => <DataSection preparation />,
  exploratorio: ExplorerView,
  "simulador-conectividad": Simulator,
  "priorizacion-intervenciones": Priorities,
  "simulacion-impacto": Impact,
  solucion: Solution,
  logistica: Logistic,
  clasificacion: Classifier,
  comparacion: Comparison,
  regresion: Regression,
  "validacion-provincial": Provincial,
  segmentacion: Clusters,
  evaluacion: Evaluation,
  hallazgos: () => <><FindingsView /><Evidence result="results/resumen_eda.json · results/tablas/areas.csv"
    method="Interpretación del EDA y síntesis de resultados · src/pipeline.py"
    denominator="Viviendas del universo TIC y tasas por área" limitation="Las recomendaciones orientan contrastes de diagnóstico y requieren comprobación territorial."
    ids="EDA-general · EDA-brecha · H41-k" /></>,
  metodologia: MethodSection,
};

export default function Dashboard() {
  const [page, setPage] = useState(activePage);
  const [menu, setMenu] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [fullError, setFullError] = useState("");
  const content = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const previousPage = useRef(page);
  const index = links.findIndex((link) => link.id === page);
  const current = links[index] ?? NAVIGATION[0].links[0];
  const previous = links[index - 1], next = links[index + 1];
  const Section = views[page];

  useEffect(() => {
    const handleHash = () => { setPage(activePage()); setMenu(false); };
    const handleFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener("hashchange", handleHash);
    document.addEventListener("fullscreenchange", handleFullscreen);
    return () => {
      window.removeEventListener("hashchange", handleHash);
      document.removeEventListener("fullscreenchange", handleFullscreen);
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenu(false); menuButton.current?.focus(); }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [menu]);

  useEffect(() => {
    if (previousPage.current !== page) {
      window.scrollTo(0, 0);
      content.current?.focus({ preventScroll: true });
      previousPage.current = page;
    }
    document.title = current.label + " · Conectividad Digital en La Paz";
  }, [page, current.label]);

  async function toggleFullscreen() {
    setFullError("");
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setFullError("Este navegador no permite pantalla completa. Puedes usar el modo presentación.");
    }
  }

  return <div className={"workspace" + (presenting ? " workspace--presenting" : "")}>
    <a href="#contenido" className="skip-link" onClick={(event) => { event.preventDefault(); content.current?.focus(); }}>Ir al contenido</a>
    {!presenting && <aside id="navegacion" className={"sidebar" + (menu ? " sidebar--open" : "")}>
      <a href="#resumen" className="identity" onClick={() => setMenu(false)}>
        <strong>Team Rocky</strong><small>UNIFRANZ · Minería de Datos</small>
      </a>
      <nav aria-label="Módulos del dashboard">
        {NAVIGATION.map((group) => <div className="nav-group" key={group.name}>
          <p>{group.name}</p>
          {group.links.map(({ id, label }) => <a href={"#" + id} key={id}
            aria-current={page === id ? "page" : undefined} onClick={() => setMenu(false)}>
            {label}
          </a>)}
        </div>)}
      </nav>
      <div className="sidebar-footer">
        <strong>INE · Censo 2024</strong><span>Departamento de La Paz</span>
      </div>
    </aside>}
    <div className="work-area">
      <header className="topbar">
        <div className="topbar-title">
          {!presenting && <button ref={menuButton} type="button" className="button button--subtle menu-toggle"
            aria-controls="navegacion" aria-expanded={menu} aria-label={menu ? "Cerrar menú" : "Abrir menú"} onClick={() => setMenu(!menu)}>
            {menu ? <X size={21} /> : <Menu size={21} />}
          </button>}
          {presenting ? <select className="present-jump" aria-label="Saltar a un módulo" value={page}
            onChange={(event) => { window.location.hash = event.target.value; }}>
            {links.map((link) => <option value={link.id} key={link.id}>{link.label}</option>)}
          </select> : <><span>Conectividad digital</span><span aria-hidden="true" className="breadcrumb-mark">/</span><strong>{current.label}</strong></>}
        </div>
        <div className="topbar-actions">
          <button type="button" className="button button--subtle" aria-pressed={presenting} onClick={() => { setPresenting(!presenting); setMenu(false); }}>
            <Presentation size={18} aria-hidden="true" /><span>{presenting ? "Salir de presentación" : "Presentación"}</span>
          </button>
          <button type="button" className="button icon-button" title={fullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
            aria-label={fullscreen ? "Salir de pantalla completa" : "Pantalla completa"} onClick={toggleFullscreen}>
            {fullscreen ? <Minimize size={19} aria-hidden="true" /> : <Maximize size={19} aria-hidden="true" />}
          </button>
        </div>
      </header>
      {fullError && <p className="fullscreen-status" role="status">{fullError}</p>}
      <main id="contenido" ref={content} tabIndex={-1}>
        <div key={page} className="module-content">
          <Suspense fallback={<LoadingState />}><Section /></Suspense>
        </div>
        <nav className="module-pager" aria-label="Navegación secuencial">
          {previous ? <a className="button button--subtle" href={"#" + previous.id}><span>Anterior</span><strong>{previous.label}</strong></a> : <span />}
          {next && <a className="button button--subtle" href={"#" + next.id}><span>Siguiente</span><strong>{next.label}</strong></a>}
        </nav>
        <footer className="workspace-footer"><strong>Team Rocky · UNIFRANZ</strong><span>Fuente oficial: INE, Censo de Población y Vivienda 2024</span></footer>
      </main>
    </div>
  </div>;
}
