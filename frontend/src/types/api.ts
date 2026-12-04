export interface Indicador {
  cantidad: number;
  porcentaje: number;
  porcentaje_determinados: number | null;
}

export interface Resumen {
  total_registros: number;
  registros_validos: number;
  registros_fuera_universo: number;
  internet_fijo: Indicador;
  internet_movil: Indicador;
  algun_internet: Indicador;
  sin_internet: Indicador;
  sin_especificar: Indicador;
}

export type AreaFilter = "todos" | "urbana" | "rural";
export type MetricFilter = "internet" | "fijo" | "movil";
export type OrderFilter = "mayor" | "menor";

export interface AreaConectividad {
  area: "Urbana" | "Rural";
  total: number;
  internet_fijo: Indicador;
  internet_movil: Indicador;
  algun_internet: Indicador;
  sin_internet: Indicador;
  sin_especificar: Indicador;
}

export interface AreaResponse {
  items: AreaConectividad[];
  brecha_urbano_rural_pp: number;
  v_cramer: number;
}

export interface TerritorioConectividad {
  codigo: string;
  nombre: string | null;
  provincia_codigo: string | null;
  total: number;
  internet_fijo: Indicador;
  internet_movil: Indicador;
  algun_internet: Indicador;
  sin_internet: Indicador;
  sin_especificar: Indicador;
}

export interface TerritoriosResponse {
  items: TerritorioConectividad[];
  total: number;
  limit: number;
  orden: OrderFilter;
  metrica: MetricFilter | "sin_internet";
  area: AreaFilter;
}

export interface Outlier {
  unidad_geografica: "Municipio";
  codigo: string;
  nombre: string;
  metrica: string;
  valor: number;
  metodo: string;
  q1: number;
  q3: number;
  iqr: number;
  limite_inferior: number;
  limite_superior: number;
}

export interface OutliersResponse {
  descripcion: string;
  items: Outlier[];
}

export interface DistribucionItem {
  codigo: string;
  nombre: string;
  valor: number;
}

export interface DistribucionResponse {
  metrica: MetricFilter;
  area: AreaFilter;
  items: DistribucionItem[];
  mediana: number;
}

export interface HallazgosResponse {
  hallazgo_principal: string;
  hipotesis: string;
  conclusiones_principales: string[];
}

export interface VariableMetadata {
  nombre: string;
  descripcion: string;
  codigos_o_rango: string;
  fuente: string;
}

export interface MetadataResponse {
  fuente: string;
  censo: string;
  departamento: string;
  unidad_analisis: string;
  variables_principales: string[];
  descripcion_variables: VariableMetadata[];
  generado_en: string;
  proceso: string;
}

export interface LogisticMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  roc_auc: number;
}

export interface LogisticVariable {
  variable: string;
  descripcion: string;
  tipo: string;
  motivo: string;
}

export interface LogisticCoefficient {
  feature: string;
  variable_original: string;
  categoria_codigo: string | null;
  categoria: string | null;
  descripcion: string;
  coeficiente: number;
  odds_ratio: number;
  impacto_absoluto: number;
  p_value: number | null;
}

export interface LogisticRegressionResponse {
  generado_en: string;
  objetivo: string;
  target: {
    nombre: string;
    variable_fuente: string;
    descripcion_fuente: string;
    codificacion: Record<string, string>;
    clase_positiva: number;
    nota_leakage: string;
  };
  variables_utilizadas: LogisticVariable[];
  registros: {
    registros_lapaz: number;
    universo_tic: number;
    registros_target_valido: number;
    registros_excluidos: number;
    motivos_exclusion: Record<string, number>;
  };
  distribucion_clases_total: {
    "0_sin_internet": number;
    "1_con_internet": number;
    porcentaje_clase_positiva: number;
  };
  particion: {
    train: number;
    test: number;
    test_size: number;
    random_state: number;
    estratificada: boolean;
    distribucion_train: Record<string, number>;
    distribucion_test: Record<string, number>;
  };
  metricas: { train: LogisticMetrics; test: LogisticMetrics };
  matriz_confusion_test: {
    tn: number;
    fp: number;
    fn: number;
    tp: number;
    matriz: number[][];
  };
  baseline: {
    descripcion: string;
    clase_mayoritaria: number;
    accuracy_test: number;
  };
  umbral_principal: number;
  roc: {
    auc_test: number;
    puntos: Array<{ fpr: number; tpr: number; threshold: number | null }>;
  };
  coeficientes_principales: LogisticCoefficient[];
  statsmodels: {
    convergio: boolean;
    pseudo_r2_mcfadden: number;
    variables_significativas_0_05: unknown[];
  };
  interpretacion_primera_iteracion: string;
}

export interface TreeImportance {
  feature?: string;
  variable_original: string;
  categoria_codigo?: string | null;
  categoria?: string | null;
  importancia: number;
}

export interface ModelComparison extends LogisticMetrics {
  modelo: string;
}

export interface DecisionTreeResponse {
  generado_en: string;
  objetivo: string;
  target: LogisticRegressionResponse["target"];
  variables_utilizadas: LogisticVariable[];
  registros: LogisticRegressionResponse["registros"];
  distribucion_clases_total: LogisticRegressionResponse["distribucion_clases_total"];
  particion: LogisticRegressionResponse["particion"];
  gridsearch: {
    cv: number;
    scoring: string;
    n_jobs: number;
    mejores_parametros: {
      max_depth: number;
      min_samples_split: number;
      min_samples_leaf: number;
    };
    mejor_roc_auc_cv: number;
    combinaciones_evaluadas: number;
    ajustes_cv: number;
    estrategia: string;
    motivo_reduccion: string;
  };
  umbral_estandar: number;
  metricas: { train: LogisticMetrics; test: LogisticMetrics };
  matriz_confusion_test: LogisticRegressionResponse["matriz_confusion_test"];
  classification_report_test: Record<string, unknown>;
  roc: LogisticRegressionResponse["roc"];
  seleccion_umbral_roc: {
    umbral: number;
    criterio: string;
    origen: string;
    indice_youden: number;
    metricas_train: LogisticMetrics;
    metricas_test: LogisticMetrics;
    matriz_confusion_test: LogisticRegressionResponse["matriz_confusion_test"];
  };
  importancia_variables: {
    transformadas: TreeImportance[];
    agregadas: TreeImportance[];
    suma_agregada: number;
  };
  estructura_arbol: {
    profundidad: number;
    nodos: number;
    hojas: number;
    visualizacion_max_depth: number;
    nota_visualizacion: string;
  };
  comparacion_modelos: ModelComparison[];
  verificacion_comparabilidad: Record<string, boolean>;
  interpretacion: string;
  artefactos: Record<string, string>;
}


export interface RegressionMetrics {
  mse: number;
  rmse: number;
  mae: number;
  r2: number;
}

export interface ProvincialError {
  provincia_codigo: string;
  provincia: string;
  municipios: number;
  mae_arbol_pp: number;
  mae_base_pp: number;
  sesgo_arbol_pp: number;
  sesgo_base_pp: number;
  mejora_arbol_pp: number;
  menor_error: "arbol" | "base" | "empate";
}

export interface ProvincialValidationResponse {
  resumen: {
    municipios: number;
    provincias: number;
    provincias_con_menor_mae_del_arbol: number;
    provincias_con_menor_mae_de_la_base: number;
    provincias_con_empate: number;
    arbol: RegressionMetrics;
    base: RegressionMetrics;
    mae_promedio_por_provincia: { arbol: number; base: number };
  };
  provincias: ProvincialError[];
}

export interface ProvincialDetailResponse {
  provincia: ProvincialError;
  predicciones: Array<{
    municipio_codigo: string;
    municipio: string;
    observado_pp: number;
    pred_arbol_pp: number;
    pred_base_pp: number;
    residuo_arbol_pp: number;
  }>;
}

export interface MunicipalPrediction {
  municipio_codigo: string;
  municipio: string;
  valor_real: number;
  valor_predicho: number;
  error: number;
  error_absoluto: number;
}

export interface RegressionTreeResponse {
  generado_en: string;
  objetivo: string;
  unidad_analisis: "Municipio";
  target: { nombre: string; indicador_eda: string; definicion: string; nota_leakage: string };
  variables_utilizadas: Array<{ variable: string; descripcion: string }>;
  seleccion_features: { variante: "A" | "B" | "C"; variables: string[]; motivo: string };
  comparacion_features: Array<{ variante: "A" | "B" | "C"; best_mse_cv: number; std_mse_cv: number; seleccionada: boolean }>;
  registros: {
    municipios: number;
    estadisticos_target: { minimo: number; maximo: number; promedio: number; mediana: number };
  };
  particion: { train: number; test: number; random_state: number; test_size: number; nota: string };
  gridsearch: {
    mejores_parametros: { max_depth: number; min_samples_split: number; min_samples_leaf: number };
    mejor_mse_cv: number;
    std_mse_cv: number;
    combinaciones_evaluadas: number;
    ajustes_cv: number;
    cv: number;
    configuracion_cv: { tipo: "KFold"; n_splits: number; shuffle: boolean; random_state: number };
    ajustes_cv_totales: number;
  };
  metricas: { train: RegressionMetrics; test: RegressionMetrics };
  baseline: { media_train: number; metricas_test: RegressionMetrics };
  importancia_variables: Array<{ variable: string; importancia: number }>;
  estructura_arbol: { profundidad: number; nodos: number; hojas: number };
  real_vs_predicho: MunicipalPrediction[];
  municipios_mayor_error: MunicipalPrediction[];
  residuos: { promedio: number; minimo: number; maximo: number; mae: number };
  interpretacion: string;
  limitaciones: string[];
}

export interface Preparation {
  registros_nacionales: number;
  columnas_originales: number;
  registros_lapaz: number;
  variables_seleccionadas: string[];
  universo_tic: number;
  fuera_universo: number;
  clasificacion_validos: number;
  exclusiones_clasificacion: Record<string, number>;
  municipios: number;
  fuentes_sha256: Record<string, string>;
}

export interface Quality {
  duplicados: { i00_repeticiones_adicionales: number } & Record<string, number>;
  inconsistencias: Record<string, number>;
  codigos_sin_especificar: { algun_internet: number } & Record<string, number>;
  valores_faltantes: Array<{
    variable: string; nulos_pandas: number; vacios_csv: number; solo_espacios: number;
    marcadores_nan_null_na: number; sin_especificar: number; no_aplica_codificado: number;
  }>;
}

interface MunicipalRates { pct_fijo: number; pct_movil: number; pct_algun: number }
export interface ClusterMunicipality extends MunicipalRates {
  municipio_codigo: string; municipio: string; universo: number; perfil: number;
  distancia_centroide: number; silueta: number;
}
export interface ClusterProfile extends MunicipalRates {
  perfil: number; municipios: number; municipio_representativo: string;
}
export interface ClusterEvaluation { k: number; inercia: number; silueta: number; menor_grupo: number }
export interface KMeansResponse {
  variables: string[]; unidad: string; estandarizacion: string; criterio_seleccion: string;
  municipios_analizados: number; k_seleccionado: number; k_codo: number | null; silueta_media: number;
  evaluacion: ClusterEvaluation[]; perfiles: ClusterProfile[]; municipios: ClusterMunicipality[];
}
export interface EvidenceRow {
  id: string; tecnica: string; fase: string; hallazgo: string; valor: number; unidad: string;
  fuente: string; responsable: string; resultado: string; grafico: string;
  interpretacion: string; limitaciones: string; generado_en: string | null;
}
export interface Traceability { origen: string; items: EvidenceRow[] }
export interface TreeNode {
  id: number; nivel: number; variable: string | null; umbral: number | null;
  casos_train: number; clase_mayoritaria: number; truncado: boolean; hijos: TreeNode[];
}
