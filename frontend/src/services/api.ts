import type {
  AreaFilter,
  AreaResponse,
  DecisionTreeResponse,
  RegressionTreeResponse,
  DistribucionResponse,
  HallazgosResponse,
  LogisticRegressionResponse,
  MetadataResponse,
  MetricFilter,
  OrderFilter,
  OutliersResponse,
  ProvincialDetailResponse,
  ProvincialValidationResponse,
  Resumen,
  TerritoriosResponse,
  KMeansResponse,
  Preparation,
  Quality,
  Traceability,
  TreeNode,
} from "../types/api";
import type { Escenario, Impacto, MunicipioPrioritario, Preguntas, Prediccion, Vivienda } from "../types/solucion";
import type { Area, ComparacionEstrategias, EntradaEstrategias, ModeloMunicipal, Nivel, Panorama, ResiduoMunicipal } from "../types/inteligencia";


const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8000").replace(/\/$/, "");
export const graphUrl = (name: string) => API_URL + "/api/graficos/" + name;


async function request<T>(path: string, signal?: AbortSignal, data?: object): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: data ? { Accept: "application/json", "Content-Type": "application/json" } : { Accept: "application/json" },
    method: data ? "POST" : "GET",
    body: data ? JSON.stringify(data) : undefined,
    signal,
  });
  if (!response.ok) {
    const body: { detail?: unknown } | null = await response.json().catch(() => null);
    throw new Error(typeof body?.detail === "string" ? body.detail : "La API respondió con estado " + response.status + ".");
  }
  return (await response.json()) as T;
}


export const api = {
  inteligencia: (nivel: Nivel, area: Area, provincia?: string) => {
    const query = new URLSearchParams({ nivel, area });
    if (provincia) query.set("provincia", provincia);
    return request<Panorama>(`/api/inteligencia/panorama?${query}`);
  },
  municipioModelo: (codigo: string) => request<ModeloMunicipal>(`/api/inteligencia/municipio/${encodeURIComponent(codigo)}/modelo`),
  residuosMunicipales: () => request<{ municipios: ResiduoMunicipal[] }>("/api/inteligencia/residuos"),
  compararEstrategias: (data: EntradaEstrategias, signal?: AbortSignal) => request<ComparacionEstrategias>("/api/inteligencia/estrategias", signal, data),
  preguntas: (signal?: AbortSignal) => request<Preguntas>("/api/solucion/vivienda", signal),
  predecir: (data: Vivienda, signal?: AbortSignal) => request<Prediccion>("/api/solucion/vivienda", signal, data),
  prioridades: (signal?: AbortSignal) => request<{ municipios: MunicipioPrioritario[] }>("/api/solucion/territorio", signal),
  impacto: (data: Escenario, signal?: AbortSignal) => request<Impacto>("/api/solucion/impacto", signal, data),
  validacionProvincial: (signal?: AbortSignal) =>
    request<ProvincialValidationResponse>("/api/mineria/validacion-provincial", signal),
  detalleProvincial: (code: string, signal?: AbortSignal) =>
    request<ProvincialDetailResponse>(
      `/api/mineria/validacion-provincial/${encodeURIComponent(code)}`,
      signal,
    ),
  nivelesClasificacion: () => request<TreeNode>("/api/mineria/arbol-clasificacion/niveles"),
  kmeans: async () => {
    const result = await request<KMeansResponse>("/api/mineria/kmeans");
    if (!Array.isArray(result.perfiles) || !Array.isArray(result.evaluacion) ||
        !Array.isArray(result.municipios) || result.municipios.length !== result.municipios_analizados ||
        result.perfiles.length !== result.k_seleccionado || !Number.isFinite(result.silueta_media)) {
      throw new Error("La respuesta de K-Means tiene una estructura inesperada.");
    }
    return result;
  },
  preparacion: () => request<Preparation>("/api/preparacion"),
  calidad: () => request<Quality>("/api/calidad"),
  trazabilidad: () => request<Traceability>("/api/trazabilidad"),
  provincias: () => request<TerritoriosResponse>("/api/conectividad/provincias"),
  arbolRegresion: (signal?: AbortSignal) =>
    request<RegressionTreeResponse>("/api/mineria/arbol-regresion", signal),
  resumen: (signal?: AbortSignal) => request<Resumen>("/api/resumen", signal),
  areas: (signal?: AbortSignal) =>
    request<AreaResponse>("/api/conectividad/area", signal),
  municipios: (
    params: {
      limit: number;
      orden: OrderFilter;
      metrica: MetricFilter;
      area: AreaFilter;
    },
    signal?: AbortSignal,
  ) => {
    const query = new URLSearchParams({
      limit: String(params.limit),
      orden: params.orden,
      metrica: params.metrica,
      area: params.area,
    });
    return request<TerritoriosResponse>(`/api/conectividad/municipios?${query}`, signal);
  },
  distribucion: (
    metrica: MetricFilter,
    area: AreaFilter,
    signal?: AbortSignal,
  ) => {
    const query = new URLSearchParams({ metrica, area });
    return request<DistribucionResponse>(`/api/mineria/distribucion?${query}`, signal);
  },
  outliers: (signal?: AbortSignal) =>
    request<OutliersResponse>("/api/mineria/outliers", signal),
  hallazgos: (signal?: AbortSignal) =>
    request<HallazgosResponse>("/api/hallazgos", signal),
  metadata: (signal?: AbortSignal) =>
    request<MetadataResponse>("/api/metadata", signal),
  regresionLogistica: (signal?: AbortSignal) =>
    request<LogisticRegressionResponse>("/api/mineria/regresion-logistica", signal),
  arbolClasificacion: (signal?: AbortSignal) =>
    request<DecisionTreeResponse>("/api/mineria/arbol-clasificacion", signal),
};
