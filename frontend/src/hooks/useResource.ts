import { useEffect, useState } from "react";

type Result<T> = { data: T; error?: never } | { data?: never; error: string };
type Resource<T> = Result<T> | { data?: undefined; error?: undefined };
const pending = new WeakMap<() => Promise<unknown>, Promise<unknown>>();

function fetchOnce<T>(load: () => Promise<T>): Promise<T> {
  const existing = pending.get(load);
  if (existing) return existing as Promise<T>;
  const request = load().catch((cause: unknown) => {
    pending.delete(load);
    throw cause;
  });
  pending.set(load, request);
  return request;
}

export function useResource<T>(load: () => Promise<T>, enabled = true) {
  const [result, setResult] = useState<{ loader: typeof load; value: Result<T> }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    fetchOnce(load).then(
      (data) => { if (active) setResult({ loader: load, value: { data } }); },
      (cause: unknown) => {
        if (active) setResult({
          loader: load, value: { error: cause instanceof Error ? cause.message : "No se pudieron consultar los resultados." },
        });
      },
    );
    return () => { active = false; };
  }, [load, attempt, enabled]);
  const value: Resource<T> = result?.loader === load ? result.value : {};
  return {
    ...value,
    reload: () => {
      pending.delete(load);
      setResult(undefined);
      setAttempt((previous) => previous + 1);
    },
  };
}
