import { create } from "zustand";
import { persist } from "zustand/middleware";
import { THEME_IDS } from "./themes.ts";
import type { PrayerBookId, PsalterId, Settings } from "./types";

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

/** One preference: what it is until it is changed, and how a stored value is read. */
type Field<T> = {
  fallback: T;
  /** Anything unrecognised gives the fallback. */
  read: (stored: unknown) => T;
};

function field<T>(fallback: T, recognise: (stored: unknown) => T | undefined): Field<T> {
  return { fallback, read: (stored) => recognise(stored) ?? fallback };
}

function oneOf<T extends string>(fallback: T, allowed: readonly T[]): Field<T> {
  return field<T>(fallback, (stored) => allowed.find((v) => v === stored));
}

function bool(fallback: boolean): Field<boolean> {
  return field(fallback, (stored) => (typeof stored === "boolean" ? stored : undefined));
}

/** A whole number, brought within its bounds. */
function int(fallback: number, min: number, max: number): Field<number> {
  return field(fallback, (stored) =>
    typeof stored === "number" && Number.isFinite(stored)
      ? Math.min(max, Math.max(min, Math.round(stored)))
      : undefined,
  );
}

const list: Field<string[]> = field([], sanitizeList);

/**
 * Every preference, declared once. The defaults, the keys that are saved and
 * the reading of what was saved all come from this table, and a preference
 * left out of it does not compile.
 *
 * Values used to be cast blind out of localStorage, so a stale
 * `lectionary: "1979"` fell through resolveOffice's if/else chain to the 1662
 * tables, and an invalid `fontSize` produced a broken class string.
 */
const SPEC = {
  prayerBook: oneOf("1928", ["1928", "1662"]),
  translation: oneOf("kjv", ["kjv", "web"]),
  lectionary: oneOf("1928", ["1662", "1871", "1928"]),
  psalter: oneOf("30day", ["30day", "1928"]),
  psalmText: oneOf("bcp1928", ["bcp1928", "bible"]),
  propers: oneOf("1928", ["1662", "1928"]),
  useProperPsalms: bool(true),
  devotionalKalendar: bool(true),
  showRubrics: bool(true),
  extraPrayers: bool(true),
  statePrayers: oneOf("us", ["us", "royal"]),
  marianAnthems: bool(false),
  hymns: bool(true),
  officeReading: oneOf("off", ["off", "mp", "ep", "both"]),
  readingTradition: oneOf("traditional", ["traditional", "anglo-catholic"]),
  layReader: bool(false),
  intercessions: list,
  thanksgivings: list,
  creed: oneOf("apostles", ["apostles", "nicene"]),
  afterCollects: oneOf("prayers", ["prayers", "litany", "penitential", "both"]),
  theme: oneOf("auto", THEME_IDS),
  fontSize: oneOf("md", ["sm", "md", "lg"]),
  rsvpWpm: int(300, 100, 500),
  rsvpTheme: oneOf("parchment", ["parchment", "night", "lamp"]),
  rosaryView: oneOf("beads", ["beads", "classic"]),
  rosaryColor: oneOf("blue", ["blue", "ivory", "garnet", "violet", "forest", "walnut", "obsidian", "rose"]),
  rosaryFinish: oneOf("marble", ["marble", "solid", "wood", "pearl"]),
  rosaryMetal: oneOf("silver", ["silver", "brass"]),
} satisfies { [K in keyof Settings]: Field<Settings[K]> };

const KEYS = Object.keys(SPEC) as (keyof Settings)[];

/** Coerce an untrusted blob into valid Settings, field by field. */
export function sanitizeSettings(raw: unknown): Settings {
  const input = (raw ?? {}) as Record<string, unknown>;
  const out = {} as Record<string, unknown>;
  for (const k of KEYS) out[k] = SPEC[k].read(input[k]);
  return out as Settings;
}

/**
 * Morning and Evening Prayer with the 1928 tables and all optional additions
 * turned off. Leaves 1928-permitted choices (Creed, Litany, exhortation),
 * display settings (rubrics, appearance, text size, RSVP), Bible translation,
 * lay-reader setting, and prayer lists untouched.
 */
const RUBRIC_1928_BASE = {
  prayerBook: "1928",
  lectionary: "1928",
  psalmText: "bcp1928",
  propers: "1928",
  useProperPsalms: true,
  devotionalKalendar: false,
  officeReading: "off",
  marianAnthems: false,
  hymns: false,
} as const satisfies Partial<Settings>;

export type Rubric1928Patch = typeof RUBRIC_1928_BASE & { psalter: PsalterId };

/** The settings patch for strict 1928 rubrics with the chosen psalter cycle. */
export function rubric1928Preset(psalter: PsalterId): Rubric1928Patch {
  return { ...RUBRIC_1928_BASE, psalter };
}

/** Whether `settings` currently matches the 1928 rubric preset for `psalter`. */
export function matchesRubric1928(settings: Settings, psalter: PsalterId): boolean {
  const preset = rubric1928Preset(psalter);
  return (Object.keys(preset) as (keyof Rubric1928Patch)[]).every((k) => settings[k] === preset[k]);
}

/**
 * Morning and Evening Prayer with the 1662 office, 30-day Coverdale Psalter,
 * and 1662 propers, with all optional additions turned off. Leaves state
 * prayers, in-office choices, display settings, Bible translation, lay-reader
 * setting, and prayer lists untouched.
 */
const RUBRIC_1662_BASE = {
  prayerBook: "1662",
  psalter: "30day",
  psalmText: "bcp1928",
  propers: "1662",
  useProperPsalms: true,
  devotionalKalendar: false,
  officeReading: "off",
  marianAnthems: false,
  hymns: false,
} as const satisfies Partial<Settings>;

export type Rubric1662Lectionary = "1662" | "1871";
export type Rubric1662Patch = typeof RUBRIC_1662_BASE & { lectionary: Rubric1662Lectionary };

/** The settings patch for strict 1662 rubrics with the chosen lectionary. */
export function rubric1662Preset(lectionary: Rubric1662Lectionary): Rubric1662Patch {
  return { ...RUBRIC_1662_BASE, lectionary };
}

/** Whether `settings` currently matches the 1662 rubric preset for `lectionary`. */
export function matchesRubric1662(settings: Settings, lectionary: Rubric1662Lectionary): boolean {
  const preset = rubric1662Preset(lectionary);
  return (Object.keys(preset) as (keyof Rubric1662Patch)[]).every((k) => settings[k] === preset[k]);
}

/**
 * Switch between the 1928 and 1662 Books of Common Prayer, pairing the rite with
 * its matching tables without clearing personal or optional choices.
 */
export function prayerBookPatch(book: PrayerBookId): Partial<Settings> {
  if (book === "1662") {
    return {
      prayerBook: "1662",
      lectionary: "1662",
      psalter: "30day",
      propers: "1662",
      useProperPsalms: true,
    };
  }
  return {
    prayerBook: "1928",
    lectionary: "1928",
    propers: "1928",
    useProperPsalms: true,
  };
}

/**
 * Whether the active lectionary, psalter, or propers depart from the chosen
 * Prayer Book’s own tables.
 */
export function isCustomTables(settings: Settings): boolean {
  if (settings.prayerBook === "1662") {
    return (
      settings.lectionary === "1928" ||
      settings.psalter !== "30day" ||
      settings.propers !== "1662" ||
      !settings.useProperPsalms
    );
  }
  return (
    settings.lectionary !== "1928" ||
    settings.propers !== "1928" ||
    (settings.psalter === "30day" && !settings.useProperPsalms)
  );
}

/**
 * Settings patch restoring the chosen Prayer Book’s own tables without
 * altering unrelated preferences.
 */
export function restoreTablesPatch(settings: Settings): Partial<Settings> {
  if (settings.prayerBook === "1662") {
    return {
      lectionary: settings.lectionary === "1871" ? "1871" : "1662",
      psalter: "30day",
      propers: "1662",
      useProperPsalms: true,
    };
  }
  return {
    lectionary: "1928",
    propers: "1928",
    useProperPsalms: true,
  };
}

/**
 * Preferences only. Where you are in the app — the office, the date, the book
 * and chapter, which homily is open — lives in the URL, so it can be linked,
 * bookmarked and walked back through with the browser's own Back button.
 * What is laid over the page is in `lib/ui-store.ts`, and is not saved.
 */
type Store = Settings & {
  seenGuide: boolean;
  markGuideSeen: () => void;
  patch: (p: Partial<Settings>) => void;
};

/**
 * The settings slice on its own. Pair with zustand's `useShallow` so a view
 * re-renders when a preference changes and not when unrelated state does.
 */
export function selectSettings(s: Store): Settings {
  const out = {} as Record<string, unknown>;
  for (const k of KEYS) out[k] = s[k];
  return out as Settings;
}

export const useOfficeStore = create<Store>()(
  persist(
    (set) => ({
      ...sanitizeSettings({}),
      seenGuide: false,
      markGuideSeen: () => set({ seenGuide: true }),
      patch: (p) => set(p),
    }),
    {
      name: "daily-office-1928",
      skipHydration: true,
      version: 4,
      // v3 moved navigation into the URL; v4 predated the removal of the shorter
      // office. `sanitizeSettings(old)` reads only recognised keys in `SPEC`, so
      // removed keys such as `compactOffice` and `compactClose` (or stale values
      // from a newer build) are dropped seamlessly on both `migrate` and `merge`.
      migrate: (persisted) => {
        const old = (persisted ?? {}) as Record<string, unknown>;
        const next = sanitizeSettings(old);
        return { ...next, seenGuide: old.seenGuide === true } as Store;
      },
      merge: (persisted, current) => {
        const old = (persisted ?? {}) as Record<string, unknown>;
        return { ...current, ...sanitizeSettings(old), seenGuide: old.seenGuide === true };
      },
      partialize: (s) => ({ ...selectSettings(s), seenGuide: s.seenGuide }) as Store,
    },
  ),
);
