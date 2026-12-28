import type { ThemeId } from "./types.ts";

export const THEME_IDS = [
  "auto",
  "light",
  "paper",
  "mint",
  "dark",
  "midnight",
] as const satisfies readonly ThemeId[];

export const DARK_THEME_IDS: readonly ThemeId[] = ["dark", "midnight"];

export type ThemeSwatch = {
  id: ThemeId;
  label: string;
  dark: boolean;
  themeColor: string;
  paper: string;
  ink: string;
  rubric: string;
  rule: string;
  split?: { paper: string; ink: string; rubric: string; rule: string };
};

export const THEME_SWATCHES: readonly ThemeSwatch[] = [
  {
    id: "auto",
    label: "Auto",
    dark: false,
    themeColor: "#f3ead8",
    paper: "#f3ead8",
    ink: "#1c1612",
    rubric: "#8f2d3a",
    rule: "#c4b79a",
    split: {
      paper: "#16120f",
      ink: "#ece0cb",
      rubric: "#d98a86",
      rule: "#3a322a",
    },
  },
  {
    id: "light",
    label: "Parchment",
    dark: false,
    themeColor: "#f3ead8",
    paper: "#f3ead8",
    ink: "#1c1612",
    rubric: "#8f2d3a",
    rule: "#c4b79a",
  },
  {
    id: "paper",
    label: "Paper",
    dark: false,
    themeColor: "#f9f8f4",
    paper: "#f9f8f4",
    ink: "#181715",
    rubric: "#942132",
    rule: "#cecac0",
  },
  {
    id: "mint",
    label: "Mint",
    dark: false,
    themeColor: "#dcece0",
    paper: "#dcece0",
    ink: "#142119",
    rubric: "#8a2636",
    rule: "#9fb9a6",
  },
  {
    id: "dark",
    label: "Candlelight",
    dark: true,
    themeColor: "#16120f",
    paper: "#16120f",
    ink: "#ece0cb",
    rubric: "#d98a86",
    rule: "#3a322a",
  },
  {
    id: "midnight",
    label: "Midnight",
    dark: true,
    themeColor: "#121720",
    paper: "#121720",
    ink: "#e6ebf3",
    rubric: "#e48c95",
    rule: "#323d50",
  },
];

const DARK_THEME_SET: ReadonlySet<string> = new Set(DARK_THEME_IDS);
const SWATCH_BY_ID = new Map<ThemeId, ThemeSwatch>();
for (const swatch of THEME_SWATCHES) SWATCH_BY_ID.set(swatch.id, swatch);

/**
 * Whether the active `data-theme` attribute resolves to a dark palette,
 * falling back to `prefersDark` when unset or `"auto"`.
 */
export function isDarkTheme(themeAttr: string | null | undefined, prefersDark: boolean): boolean {
  if (!themeAttr || themeAttr === "auto") return prefersDark;
  return DARK_THEME_SET.has(themeAttr);
}

/**
 * Browser chrome `<meta name="theme-color">` values for the light and dark
 * media queries. `"auto"` follows Parchment and Candlelight; an explicit theme
 * applies its own color to both queries so it holds regardless of OS appearance.
 */
export function themeColorFor(theme: ThemeId): { light: string; dark: string } {
  if (theme === "auto") return { light: "#f3ead8", dark: "#16120f" };
  const swatch = SWATCH_BY_ID.get(theme);
  if (!swatch) return { light: "#f3ead8", dark: "#16120f" };
  return { light: swatch.themeColor, dark: swatch.themeColor };
}
