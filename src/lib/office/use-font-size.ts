import { useOfficeStore } from "./settings";

/**
 * The reader font-size class. The rules are compound (`.office-prose.fs-lg`),
 * so the returned class only does anything on an element that is also
 * `.office-prose` — putting it anywhere else silently does nothing, which is
 * how the setting came to be a no-op in the Hymnal.
 */
export function useFontSizeClass(): string {
  const fontSize = useOfficeStore((s) => s.fontSize);
  return fontSize === "sm" ? "fs-sm" : fontSize === "lg" ? "fs-lg" : "";
}
