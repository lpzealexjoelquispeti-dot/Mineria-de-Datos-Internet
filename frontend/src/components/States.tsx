import { Activity, DatabaseZap } from "lucide-react";


export function LoadingState() {
  return (
    <div className="state-card state-card--loading" aria-live="polite">
      <div className="loading-mark" aria-hidden="true" />
      <div>
        <strong>Consultando resultados procesados</strong>
        <p>Cargando los artefactos publicados.</p>
      </div>
    </div>
  );
}


export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="state-card state-card--error" role="alert">
      <Activity aria-hidden="true" />
      <div>
        <strong>No se pudo cargar este análisis</strong>
        <p>{message} Comprueba la API y los resultados publicados.</p>
      </div>
      <button type="button" onClick={onRetry}>Reintentar</button>
    </div>
  );
}


export function EmptyState({ message = "No hay datos para esta selección." }: { message?: string }) {
  return (
    <div className="empty-state">
      <DatabaseZap aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}
