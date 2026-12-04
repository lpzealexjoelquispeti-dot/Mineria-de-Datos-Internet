import { useEffect, useState } from "react";
import { api } from "../services/api";
import type { ProvincialValidationResponse } from "../types/api";

export function useProvincialValidation() {
  const [data, setData] = useState<ProvincialValidationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.validacionProvincial(controller.signal)
      .then((result) => { if (!controller.signal.aborted) setData(result); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : "No se pudo cargar la validación.");
        }
      });
    return () => controller.abort();
  }, [version]);

  function retry() {
    setData(null);
    setError(null);
    setVersion((previous) => previous + 1);
  }

  return { data, error, retry };
}
