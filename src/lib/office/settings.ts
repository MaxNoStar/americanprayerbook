import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Settings } from "./types";

const DEFAULTS: Settings = {
  translation: "kjv",
  lectionary: "1928",
  psalter: "30day",
  psalmText: "bcp1928",
  propers: "1928",
  useProperPsalms: true,
  devotionalKalendar: true,
  showRubrics: true,
  extraPrayers: true,
  marianAnthems: false,
  hymns: true,
  layReader: false,
  compactOffice: false,
  compactClose: "prayers",
  intercessions: [],
  thanksgivings: [],
  creed: "apostles",
  afterCollects: "prayers",
  theme: "auto",
  fontSize: "md",
  rsvpWpm: 300,
  rsvpTheme: "parchment",
};

/**
 * Preferences only. Where you are in the app — the office, the date, the book
 * and chapter, which homily is open — lives in the URL, so it can be linked,
 * bookmarked and walked back through with the browser's own Back button.
 *
 * `rsvpOpen` is transient UI state and is deliberately not persisted.
 */
type Store = Settings & {
  seenGuide: boolean;
  rsvpOpen: boolean;
  setRsvpOpen: (rsvpOpen: boolean) => void;
  markGuideSeen: () => void;
  patch: (p: Partial<Settings>) => void;
};

const SETTINGS_KEYS = [
  "translation", "lectionary", "psalter", "psalmText", "propers", "useProperPsalms",
  "devotionalKalendar", "showRubrics", "extraPrayers", "marianAnthems", "hymns",
  "layReader", "compactOffice", "compactClose", "intercessions", "thanksgivings",
  "creed", "afterCollects", "theme", "fontSize", "rsvpWpm", "rsvpTheme",
] as const satisfies readonly (keyof Settings)[];

/**
 * Allowed values for every persisted preference. Values used to be cast blind
 * out of localStorage, so a stale `lectionary: "1979"` fell through
 * resolveOffice's if/else chain to the 1662 tables, and an invalid `fontSize`
 * produced a broken class string. Anything unrecognised falls back here.
 */
const ALLOWED = {
  translation: ["kjv", "web"],
  lectionary: ["1662", "1871", "1928"],
  psalter: ["30day", "1928"],
  psalmText: ["bcp1928", "bible"],
  propers: ["1662", "1928"],
  creed: ["apostles", "nicene"],
  compactClose: ["grace", "reflect", "prayers"],
  afterCollects: ["prayers", "litany", "penitential", "both"],
  theme: ["auto", "light", "dark"],
  fontSize: ["sm", "md", "lg"],
  rsvpTheme: ["parchment", "night", "lamp"],
} as const satisfies Partial<Record<keyof Settings, readonly string[]>>;

const BOOLEANS = [
  "useProperPsalms", "devotionalKalendar", "showRubrics",
  "extraPrayers", "marianAnthems", "hymns", "layReader", "compactOffice",
] as const satisfies readonly (keyof Settings)[];

const LISTS = ["intercessions", "thanksgivings"] as const satisfies readonly (keyof Settings)[];

/** The most names a prayer list keeps, and the longest any one may be. */
export const LIST_MAX_ITEMS = 50;
export const LIST_MAX_LENGTH = 200;

/**
 * A prayer list from storage: strings only, trimmed, no blanks or repeats,
 * each cut to LIST_MAX_LENGTH and the list to LIST_MAX_ITEMS.
 */
export function sanitizeList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v !== "string") continue;
    const item = v.replace(/\s+/g, " ").trim().slice(0, LIST_MAX_LENGTH).trim();
    if (item && !out.includes(item)) out.push(item);
    if (out.length === LIST_MAX_ITEMS) break;
  }
  return out;
}

/** Coerce an untrusted blob into valid Settings, field by field. */
export function sanitizeSettings(raw: unknown): Settings {
  const input = (raw ?? {}) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...DEFAULTS };

  for (const [key, allowed] of Object.entries(ALLOWED)) {
    const v = input[key];
    if (typeof v === "string" && (allowed as readonly string[]).includes(v)) out[key] = v;
  }
  for (const key of BOOLEANS) {
    if (typeof input[key] === "boolean") out[key] = input[key];
  }
  for (const key of LISTS) out[key] = sanitizeList(input[key]);
  const wpm = input.rsvpWpm;
  if (typeof wpm === "number" && Number.isFinite(wpm)) {
    out.rsvpWpm = Math.min(500, Math.max(100, Math.round(wpm)));
  }
  return out as Settings;
}

/**
 * The settings slice on its own. Pair with zustand's `useShallow` so a view
 * re-renders when a preference changes and not when unrelated state does.
 */
export function selectSettings(s: Store): Settings {
  const out = {} as Record<string, unknown>;
  for (const k of SETTINGS_KEYS) out[k] = s[k];
  return out as Settings;
}

export const useOfficeStore = create<Store>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      seenGuide: false,
      rsvpOpen: false,
      setRsvpOpen: (rsvpOpen) => set({ rsvpOpen }),
      markGuideSeen: () => set({ seenGuide: true }),
      patch: (p) => set(p),
    }),
    {
      name: "daily-office-1928",
      skipHydration: true,
      version: 3,
      // v3 moved navigation into the URL; anything that is not a recognised
      // preference is dropped rather than carried forward. A `version` newer
      // than this one means the user has been on a later build, so the stored
      // blob is sanitised rather than trusted.
      migrate: (persisted) => {
        const old = (persisted ?? {}) as Record<string, unknown>;
        return { ...sanitizeSettings(old), seenGuide: old.seenGuide === true } as Store;
      },
      merge: (persisted, current) => {
        const old = (persisted ?? {}) as Record<string, unknown>;
        return { ...current, ...sanitizeSettings(old), seenGuide: old.seenGuide === true };
      },
      partialize: (s) => ({ ...selectSettings(s), seenGuide: s.seenGuide }) as Store,
    },
  ),
);
