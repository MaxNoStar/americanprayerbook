import { useCallback } from "react";
import { useOfficeStore } from "./settings";
import type { Settings } from "./types";

/** One preference, and how to change it. */
export function useSetting<K extends keyof Settings>(
  key: K,
): [Settings[K], (value: Settings[K]) => void] {
  const value = useOfficeStore((s) => s[key]);
  const patch = useOfficeStore((s) => s.patch);
  const set = useCallback(
    (next: Settings[K]) => patch({ [key]: next } as Pick<Settings, K>),
    [key, patch],
  );
  return [value, set];
}
