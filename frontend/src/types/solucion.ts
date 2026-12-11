export interface Vivienda {
  urbrur: number;
  v01_tipoviv: number;
  v09_energia: number;
  v19c_compu: number;
  v19d_celular: number;
  v13_habitac: number;
  tot_pers: number;
}

export type Preguntas = Record<keyof Vivienda, { pregunta: string; opciones: { codigo: number; etiqueta: string }[] }>;

interface Clasificacion {
  acceso: number;
  sin_acceso: number;
  umbral: number;
  clasificacion: "acceso" | "sin_acceso";
}

interface Paso {
  nodo: number;
  variable: keyof Vivienda;
  categoria: string | null;
  valor: number;
  umbral: number;
  operador: string;
  rama: "izquierda" | "derecha";
  siguiente: number;
  imputado: boolean;
}

interface Calibracion { n: number; brier: number; ece_10: number }

export interface Prediccion {
  logistica: Clasificacion & { intercepto: number; logit: number; contribuciones: {
    variable: keyof Vivienda; logit: number; coeficiente: number | null; valor_modelo: string | number;
    referencia: string | null; imputado: boolean;
  }[] };
  arbol: Clasificacion & { umbral_estandar: number; ruta: Paso[]; hoja: { nodo: number; viviendas_entrenamiento: number } };
  discrepan: boolean;
  importancia_global: { variable: keyof Vivienda; importancia: number }[];
  calibracion: { logistica: Calibracion; arbol: Calibracion };
}

export interface MunicipioPrioritario {
  codigo: string;
  nombre: string;
  universo: number;
  pct_algun: number;
  pct_fijo: number;
  pct_movil: number;
  algun_no: number;
  algun_sin_especificar: number;
  pct_sin_internet: number;
  pct_sin_especificar: number;
  puesto_por_tasa: number;
  puesto_por_cantidad: number;
  puesto_entre_determinadas: number;
  pct_urbano: number;
  pct_con_energia: number;
  pct_computadora: number;
  pct_celular: number;
  cluster: number;
  perfil: { municipios: number; pct_fijo: number; pct_movil: number; pct_algun: number; municipio_representativo: string };
  grupo_interior: number | null;
  estimacion_prueba: number | null;
}

export type AreaImpacto = "urbana" | "rural";
export type Ambito = AreaImpacto | "departamento" | "seleccion";
export interface Escenario {
  municipios: string[];
  area: AreaImpacto | "ambas";
  nuevas_urbanas: number;
  nuevas_rurales: number;
  objetivo?: { ambito: Ambito; incremento_pp: number };
}

export interface TasaImpacto {
  universo: number;
  acceso_inicial: number;
  acceso_propuesto: number;
  sin_acceso_inicial: number;
  pendientes: number;
  sin_especificar: number;
  tasa_inicial: number | null;
  tasa_propuesta: number | null;
  variacion_pp: number | null;
}

export interface Impacto {
  tasas: Record<Ambito, TasaImpacto>;
  brecha: { inicial: number; propuesta: number; variacion_pp: number };
  objetivo: { ambito: Ambito; incremento_pp: number; necesarias: number; faltan: number; factible: boolean; disponibles: number; tasa_objetivo: number } | null;
  disponibles: Record<AreaImpacto, number>;
}
