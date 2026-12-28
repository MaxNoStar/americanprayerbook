import { useLayoutEffect } from "react";
import { useOfficeStore } from "./settings.ts";
import { themeColorFor } from "./themes.ts";
import type { ThemeId } from "./types.ts";

/**
 * Reflects the theme preference onto `<html data-theme>` and the two
 * `<meta name="theme-color">` tags. `"auto"` removes `data-theme` so the
 * system appearance wins and restores Parchment / Candlelight browser colors.
 */
export function applyTheme(theme: ThemeId): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "auto") root.removeAttribute("data-theme");
  else root.dataset.theme = theme;

  const colors = themeColorFor(theme);
  const lightMeta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"][media="(prefers-color-scheme: light)"]',
  );
  const darkMeta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"][media="(prefers-color-scheme: dark)"]',
  );
  if (lightMeta) lightMeta.content = colors.light;
  if (darkMeta) darkMeta.content = colors.dark;
}

/**
 * Keeps `<html data-theme>` and browser chrome colors in sync with the saved
 * theme preference.
 */
export function useTheme(): void {
  const theme = useOfficeStore((s) => s.theme);

  useLayoutEffect(() => {
    applyTheme(theme);
  }, [theme]);
}
