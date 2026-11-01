import { useEffect } from "react";
import { useOfficeStore } from "./settings";

/**
 * Reflects the theme preference onto <html data-theme>, which the stylesheet
 * reads. "auto" removes the attribute so the system preference wins.
 */
export function useTheme() {
  const theme = useOfficeStore((s) => s.theme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "auto") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", theme);
  }, [theme]);
}
