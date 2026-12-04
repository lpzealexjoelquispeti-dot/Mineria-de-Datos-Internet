import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from "react";
import {
  Activity, BarChart3, BookOpen, Building2, ChartNoAxesCombined, Database,
  GitBranch, Globe2, House, LayoutDashboard, Maximize, Menu, Minimize, Network,
  Presentation, RadioTower, ScanSearch, ShieldCheck, X,
} from "lucide-react";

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
const Evaluation = lazy(() => import("../components/ModelViews").then(({ EvaluationView }) => ({ default: EvaluationView })));
const Clusters = lazy(() => import("../components/KMeansSection").then(({ KMeansSection }) => ({ default: KMeansSection })));

const NAVIGATION = [
  { name: "Contexto del estudio", links: [
    { id: "resumen", label: "Resumen ejecutivo", icon: LayoutDashboard },
    { id: "negocio", label: "Comprensión del negocio", icon: Building2 },
    { id: "datos", label: "Comprensión de los datos", icon: Database },
    { id: "preparacion", label: "Preparación y calidad", icon: ShieldCheck },
  ] },
  { name: "Análisis y modelos", links: [
    { id: "exploratorio", label: "Análisis exploratorio", icon: BarChart3 },
    { id: "logistica", label: "Regresión logística", icon: Activity },
    { id: "clasificacion", label: "Árbol de clasificación", icon: GitBranch },
    { id: "comparacion", label: "Comparación de clasificadores", icon: ChartNoAxesCombined },
    { id: "regresion", label: "Árbol de regresión municipal", icon: House },
    { id: "segmentacion", label: "Segmentación K-Means", icon: Network },
  ] },
  { name: "Resultados y método", links: [
    { id: "evaluacion", label: "Evaluación integral", icon: ScanSearch },
    { id: "hallazgos", label: "Hallazgos y recomendaciones", icon: Globe2 },
    { id: "metodologia", label: "Reproducibilidad y metodología", icon: BookOpen },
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
  logistica: Logistic,
  clasificacion: Classifier,
  comparacion: Comparison,
  regresion: Regression,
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
        <span className="identity-icon"><RadioTower size={22} aria-hidden="true" /></span>
        <span><strong>Team Rocky</strong><small>UNIFRANZ · Minería de Datos</small></span>
      </a>
      <nav aria-label="Módulos del dashboard">
        {NAVIGATION.map((group) => <div className="nav-group" key={group.name}>
          <p>{group.name}</p>
          {group.links.map(({ id, label, icon: Icon }) => <a href={"#" + id} key={id}
            aria-current={page === id ? "page" : undefined} onClick={() => setMenu(false)}>
            <Icon size={17} strokeWidth={1.8} aria-hidden="true" /><span>{label}</span>
          </a>)}
        </div>)}
      </nav>
      <div className="sidebar-footer">
        <Database size={17} aria-hidden="true" /><div><strong>INE · Censo 2024</strong><span>Departamento de La Paz</span></div>
      </div>
    </aside>}
    <div className="work-area">
      <header className="topbar">
        <div className="topbar-title">
          {!presenting && <button type="button" className="button button--subtle menu-toggle"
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
