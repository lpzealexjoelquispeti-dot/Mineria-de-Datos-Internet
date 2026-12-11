import type { Ambito, AreaImpacto, TasaImpacto } from "./solucion";

export type Nivel = "municipio" | "provincia" | "area" | "departamento";
export type Area = "ambas" | AreaImpacto;
export type Estrategia = "cantidad" | "tasa" | "equipamiento" | "rural" | "personas" | "movil";
export type Poblacion = "todas" | "equipadas";
export type Indicadores = Record<string, number | null>;

export interface FilaTerritorial {
  codigo: string;
  nombre: string;
  provincia: string | null;
  indicadores: Indicadores;
  areas: Partial<Record<AreaImpacto, Indicadores>>;
  brecha_urbano_rural: number | null;
  puestos: Record<string, number | null>;
  cluster: { perfil: number; distancia_centroide: number; silueta: number } | null;
  perfil: Perfil | null;
  grupo_interior: number | null;
}

export interface Perfil {
  perfil: number;
  municipios: number;
  pct_fijo: number;
  pct_movil: number;
  pct_algun: number;
  municipio_representativo: string;
}

export interface Panorama {
  filas: FilaTerritorial[];
  resumen: Indicadores;
  departamento: Indicadores;
  provincias: { codigo: string; nombre: string }[];
  metadatos: { geografia: string; catalogo: string; celdas_municipio_area: number; tot_pers: string; calidad: Record<string, number> };
  kmeans: { n: number; variables: string[]; silueta: number; perfiles: Perfil[];
    estabilidad: { ari_minimo_entre_semillas: number; ari_sin_la_paz_y_el_alto_mismo_k: number; interior: { silueta: number } } };
}

export interface ResiduoMunicipal {
  codigo: string;
  nombre: string;
  observado: number;
  estimado: number;
  residuo: number;
  particion: "prueba" | "entrenamiento";
}

export interface ModeloMunicipal extends Omit<ResiduoMunicipal, "codigo" | "nombre"> {
  variante: string;
  variables: Indicadores;
  ruta: { nodo: number; variable: string; valor: number; umbral: number; rama: string }[];
  hoja: number;
}

export interface EntradaEstrategias {
  provincia?: string;
  municipios: string[];
  area: Area;
  poblacion: Poblacion;
  conexiones: number;
  estrategias: Estrategia[];
  objetivo?: { ambito: Ambito; incremento_pp: number };
}

export interface EscenarioEstrategia {
  id: Estrategia;
  nombre: string;
  elegibles: number;
  personas_elegibles: number | null;
  personas_estimadas: number | null;
  cobertura: number | null;
  nuevas: number;
  tasas: Record<Ambito, TasaImpacto>;
  brecha: { inicial: number; propuesta: number };
  asignaciones: { codigo: string; area: AreaImpacto; nuevas: number; elegibles: number }[];
  municipios: (TasaImpacto & { codigo: string; nombre: string; nuevas: number })[];
  areas: Partial<Record<AreaImpacto, number>>;
  objetivo: { ambito: Ambito; necesarias: number; incremento_pp: number; faltan: number; factible: boolean } | null;
}

export interface ComparacionEstrategias {
  escenarios: EscenarioEstrategia[];
  limite_comun: number;
  capacidades: Partial<Record<Estrategia, number>>;
  regla: string;
  universo_elegido: number;
}
