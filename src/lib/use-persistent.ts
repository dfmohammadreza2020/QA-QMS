"use client";

// React 19 idiomatic external-store hook: syncs a value with localStorage
// via useSyncExternalStore — no setState-in-effect, no hydration mismatch.
import { useCallback, useSyncExternalStore } from "react";

const EVENT = "qms-persist-change";

export function usePersistentValue(key: string, fallback: string): [string, (v: string) => void] {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const handler = (e: Event) => {
        if (e.type === EVENT || e.type === "storage") onChange();
      };
      window.addEventListener(EVENT, handler);
      window.addEventListener("storage", handler);
      return () => {
        window.removeEventListener(EVENT, handler);
        window.removeEventListener("storage", handler);
      };
    },
    [],
  );

  const getSnapshot = useCallback(() => localStorage.getItem(key) ?? fallback, [key, fallback]);
  const getServerSnapshot = useCallback(() => fallback, [fallback]);

  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const set = useCallback(
    (v: string) => {
      localStorage.setItem(key, v);
      window.dispatchEvent(new CustomEvent(EVENT, { detail: { key } }));
    },
    [key],
  );

  return [value, set];
}
