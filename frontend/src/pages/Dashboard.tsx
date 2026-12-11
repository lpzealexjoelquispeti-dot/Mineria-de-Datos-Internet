import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from "react";
import {
  ArrowLeft, ArrowRight, BookOpen, ChartColumn, ChevronDown, ChevronRight, CircleCheck, Database,
  FlaskConical, GitBranch, House, Layers3, LayoutDashboard, Lightbulb, Map, MapPin, Maximize,
  Menu, Minimize, Moon, Network, Presentation, RadioTower, ScanSearch, SlidersHorizontal, Smartphone, Sun, Target, TrendingUp, X,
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
const Provincial = lazy(() => import("../components/ProvincialValidationSection").then(({ ProvincialValidationSection }) => ({ default: ProvincialValidationSection })));
const Evaluation = lazy(() => import("../components/ModelViews").then(({ EvaluationView }) => ({ default: EvaluationView })));
const Clusters = lazy(() => import("../components/KMeansSection").then(({ KMeansSection }) => ({ default: KMeansSection })));
const Simulator = lazy(() => import("../components/ConnectivitySimulator").then(({ ConnectivitySimulator }) => ({ default: ConnectivitySimulator })));
const Intelligence = lazy(() => import("../components/TerritorialIntelligence").then(({ TerritorialIntelligence }) => ({ default: TerritorialIntelligence })));
const Inclusion = lazy(() => import("../components/TerritorialIntelligence").then(({ TerritorialIntelligence }) => ({ default: () => <TerritorialIntelligence modo="demanda" /> })));
const Planning = lazy(() => import("../components/TerritorialIntelligence").then(({ TerritorialIntelligence }) => ({ default: () => <TerritorialIntelligence modo="planificacion" /> })));
const Impact = lazy(() => import("../components/StrategyPlanner").then(({ StrategyPlanner }) => ({ default: StrategyPlanner })));
const Solution = lazy(() => import("../components/TerritorialSolution").then(({ SolutionPath }) => ({ default: SolutionPath })));

const NAVIGATION = [
  { name: "Panorama", collapse: false, links: [
    { id: "resumen", label: "Resumen", icon: LayoutDashboard },
    { id: "exploratorio", label: "Explorar municipios", icon: Map },
  ] },
  { name: "Diagnóstico territorial", collapse: false, links: [
    { id: "inteligencia-territorial", label: "Inteligencia territorial", icon: ScanSearch },
    { id: "potencial-inclusion", label: "Potencial de inclusión", icon: Smartphone },
  ] },
  { name: "Solución propuesta", collapse: false, links: [
    { id: "simulador-conectividad", label: "Simulador de vivienda", icon: House },
    { id: "priorizacion-intervenciones", label: "Planificar conectividad", icon: MapPin },
    { id: "simulacion-impacto", label: "Simular impacto", icon: TrendingUp },
    { id: "solucion", label: "Conclusiones", icon: Lightbulb },
  ] },
  { name: "Modelos y resultados", collapse: true, links: [
    { id: "logistica", label: "Regresión logística", icon: ChartColumn },
    { id: "clasificacion", label: "Árbol de clasificación", icon: GitBranch },
    { id: "comparacion", label: "Comparar clasificadores", icon: Layers3 },
    { id: "regresion", label: "Regresión municipal", icon: TrendingUp },
    { id: "validacion-provincial", label: "Validación por provincias", icon: CircleCheck },
    { id: "segmentacion", label: "Segmentación K-Means", icon: Network },
    { id: "evaluacion", label: "Evaluación integral", icon: FlaskConical },
    { id: "hallazgos", label: "Hallazgos y recomendaciones", icon: ScanSearch },
  ] },
  { name: "Evidencia", collapse: true, links: [
    { id: "datos", label: "Datos del censo", icon: Database },
    { id: "preparacion", label: "Preparación y calidad", icon: SlidersHorizontal },
    { id: "negocio", label: "Objetivos del estudio", icon: Target },
    { id: "metodologia", label: "Método y reproducibilidad", icon: BookOpen },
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
  "inteligencia-territorial": Intelligence,
  "potencial-inclusion": Inclusion,
  "simulador-conectividad": Simulator,
  "priorizacion-intervenciones": Planning,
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
  const [presentando, setPresentando] = useState(false);
  const [tema, setTema] = useState<"light" | "dark">(() => {
    try { return localStorage.getItem("rocky-tema") === "dark" ? "dark" : "light"; }
    catch { return "light"; }
  });
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [fullError, setFullError] = useState("");
  const content = useRef<HTMLElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const previousPage = useRef(page);
  const index = links.findIndex((link) => link.id === page);
  const current = links[index] ?? NAVIGATION[0].links[0];
  const currentGroup = NAVIGATION.find(({ links: items }) => items.some(({ id }) => id === page));
  const previous = links[index - 1], next = links[index + 1];
  const Section = views[page];

  useEffect(() => {
    document.documentElement.dataset.theme = tema;
    try { localStorage.setItem("rocky-tema", tema); } catch { /* La sesión puede restringir el almacenamiento. */ }
  }, [tema]);

  useEffect(() => {
    const handleHash = () => { setPage(activePage()); setMenu(false); };
    const handleFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    const desktop = window.matchMedia("(min-width: 981px)");
    const closeMobileMenu = (event: MediaQueryListEvent) => { if (event.matches) setMenu(false); };
    window.addEventListener("hashchange", handleHash);
    document.addEventListener("fullscreenchange", handleFullscreen);
    desktop.addEventListener("change", closeMobileMenu);
    return () => {
      window.removeEventListener("hashchange", handleHash);
      document.removeEventListener("fullscreenchange", handleFullscreen);
      desktop.removeEventListener("change", closeMobileMenu);
    };
  }, []);

  useEffect(() => {
    if (!menu) return;
    sidebar.current?.querySelector<HTMLElement>('nav [aria-current="page"]')?.focus();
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
      setFullError("El navegador no permitió abrir la pantalla completa.");
    }
  }

  return <div className="workspace" data-presentation={presentando || undefined}>
    <a href="#contenido" className="skip-link" onClick={(event) => { event.preventDefault(); content.current?.focus(); }}>Ir al contenido</a>
    {menu && <button className="sidebar-backdrop" type="button" tabIndex={-1} aria-label="Cerrar navegación" onClick={() => {
      setMenu(false); menuButton.current?.focus();
    }} />}
    <aside id="navegacion" ref={sidebar} className={"sidebar" + (menu ? " sidebar--open" : "")}>
      <a href="#resumen" className="identity" onClick={() => { setMenu(false); if (page === "resumen") content.current?.focus(); }}>
        <span className="identity-mark"><RadioTower size={23} aria-hidden="true" /></span>
        <span><strong>Conectividad</strong><small>La Paz, Bolivia</small></span>
      </a>
      <nav aria-label="Módulos del dashboard">
        {NAVIGATION.map((group) => {
          const currentInGroup = group === currentGroup;
          const items = group.links.map(({ id, label, icon: Icon }) => <a href={"#" + id} key={id}
            aria-current={page === id ? "page" : undefined} onClick={() => { setMenu(false); if (page === id) content.current?.focus(); }}>
            <Icon size={17} aria-hidden="true" /><span>{label}</span>
          </a>);
          return group.collapse ? <details className="nav-group nav-group--details" key={group.name + currentInGroup}
            open={currentInGroup || undefined}>
            <summary>{group.name}<ChevronDown size={15} aria-hidden="true" /></summary>{items}
          </details> : <div className="nav-group" key={group.name}><p>{group.name}</p>{items}</div>;
        })}
      </nav>
      <div className="sidebar-footer">
        <span className="team-icon"><Layers3 size={17} aria-hidden="true" /></span>
        <div><strong>Team Rocky</strong><span>UNIFRANZ · Minería de Datos</span></div>
      </div>
    </aside>
    <div className="work-area">
      <header className="topbar">
        <div className="topbar-title">
          <button ref={menuButton} type="button" className="button button--subtle menu-toggle"
            aria-controls="navegacion" aria-expanded={menu} aria-label={menu ? "Cerrar menú" : "Abrir menú"} onClick={() => setMenu(!menu)}>
            {menu ? <X size={21} /> : <Menu size={21} />}
          </button>
          {presentando ? <select className="presentation-jump" aria-label="Saltar a un módulo" value={page}
            onChange={(e) => { window.location.hash = e.target.value; }}>
            {NAVIGATION.map((group) => <optgroup key={group.name} label={group.name}>{group.links.map((link) => <option key={link.id} value={link.id}>{link.label}</option>)}</optgroup>)}
          </select> : <><span className="breadcrumb-group">{currentGroup?.name}</span>
            <ChevronRight className="breadcrumb-mark" size={16} aria-hidden="true" /><strong>{current.label}</strong></>}
        </div>
        <div className="topbar-actions">
          <span className="topbar-source"><Database size={16} aria-hidden="true" /> Censo 2024</span>
          <button className="button icon-button" type="button" aria-label="Modo presentación" aria-pressed={presentando} title="Modo presentación"
            onClick={() => { setPresentando(!presentando); setMenu(false); }}><Presentation size={19} aria-hidden="true" /></button>
          <button className="button icon-button" type="button" aria-label={tema === "light" ? "Activar tema oscuro" : "Activar tema claro"}
            title={tema === "light" ? "Tema oscuro" : "Tema claro"} onClick={() => setTema((t) => t === "light" ? "dark" : "light")}>
            {tema === "light" ? <Moon size={19} aria-hidden="true" /> : <Sun size={19} aria-hidden="true" />}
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
          {previous ? <a className="button button--subtle" href={"#" + previous.id}><ArrowLeft size={17} aria-hidden="true" /><div><span>Anterior</span><strong>{previous.label}</strong></div></a> : <span />}
          {next && <a className="button button--subtle" href={"#" + next.id}><div><span>Siguiente</span><strong>{next.label}</strong></div><ArrowRight size={17} aria-hidden="true" /></a>}
        </nav>
        <footer className="workspace-footer"><strong>Team Rocky · UNIFRANZ</strong><span>Fuente oficial: INE, Censo de Población y Vivienda 2024</span></footer>
      </main>
    </div>
  </div>;
}
