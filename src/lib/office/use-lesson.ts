import { useCallback } from "react";
import { useLoaded, type Loaded } from "@/lib/use-loaded";
import { loadLesson, type LoadedVerse } from "./bible";
import type { Translation } from "./types";

/** The verses of a lesson. Still "loading" while none is appointed. */
export function useLesson(reference: string, translation: Translation): Loaded<LoadedVerse[]> {
  const load = useCallback(() => loadLesson(reference, translation), [reference, translation]);
  return useLoaded(reference ? load : null);
}
