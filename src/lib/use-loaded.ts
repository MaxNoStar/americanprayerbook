import { useEffect, useState } from "react";

export type Loaded<T> =
  | { state: "loading" }
  | { state: "ready"; value: T }
  | { state: "failed" };

const LOADING: Loaded<never> = { state: "loading" };

/**
 * Run a loader and say how it stands. The loader's identity is what it loads:
 * wrap it in `useCallback` with the things it depends on, and a change of any
 * of them is "loading" at once, never one more frame of the old content under
 * the new heading. `null` while there is nothing to load yet.
 */
export function useLoaded<T>(load: (() => Promise<T>) | null): Loaded<T> {
  const [settled, setSettled] = useState<{ load: () => Promise<T>; result: Loaded<T> } | null>(null);

  useEffect(() => {
    if (!load) return;
    let live = true;
    const settle = (result: Loaded<T>) => {
      if (live) setSettled({ load, result });
    };
    load().then(
      (value) => settle({ state: "ready", value }),
      () => settle({ state: "failed" }),
    );
    return () => {
      live = false;
    };
  }, [load]);

  return settled && settled.load === load ? settled.result : LOADING;
}
