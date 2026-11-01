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
  creed: "apostles",
  afterCollects: "prayers",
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
  "creed", "afterCollects", "fontSize", "rsvpWpm", "rsvpTheme",
] as const satisfies readonly (keyof Settings)[];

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
      migrate: (persisted) => {
        // v3 moved navigation into the URL; anything not a known preference is
        // dropped rather than carried forward.
        const old = (persisted ?? {}) as Record<string, unknown>;
        const next: Record<string, unknown> = { seenGuide: old.seenGuide === true };
        for (const k of SETTINGS_KEYS) if (k in old) next[k] = old[k];
        return next as Store;
      },
      partialize: (s) => ({ ...selectSettings(s), seenGuide: s.seenGuide }) as Store,
    },
  ),
);
