export const HEADER_ROLLUP_KEY = "daily-office-header-rollup";

export type HeaderSection = "office" | "bible" | "rosary" | "articles";

export const HEADER_SECTIONS: readonly HeaderSection[] = [
  "office",
  "bible",
  "rosary",
  "articles",
];

export type HeaderRollupState = Record<HeaderSection, boolean>;

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

function defaultState(): HeaderRollupState {
  return {
    office: false,
    bible: false,
    rosary: false,
    articles: false,
  };
}

function defaultStorage(): StorageLike | null {
  try {
    return typeof globalThis !== "undefined" && globalThis.localStorage
      ? globalThis.localStorage
      : null;
  } catch {
    return null;
  }
}

/** Reads the per-section rolled-up state from storage, falling back to expanded. */
export function readHeaderRollup(
  storage: StorageLike | null = defaultStorage(),
): HeaderRollupState {
  const state = defaultState();
  if (!storage) return state;
  try {
    const raw = storage.getItem(HEADER_ROLLUP_KEY);
    if (!raw) return state;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return state;
    const rec = parsed as Record<string, unknown>;
    for (const section of HEADER_SECTIONS) {
      if (typeof rec[section] === "boolean") {
        state[section] = rec[section];
      }
    }
    return state;
  } catch {
    return state;
  }
}

function writeHeaderRollup(
  state: HeaderRollupState,
  storage: StorageLike | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(HEADER_ROLLUP_KEY, JSON.stringify(state));
  } catch {
    // Private browsing or quota errors degrade quietly to session-only state.
  }
}

export function isHeaderRolledUp(
  section: HeaderSection,
  storage: StorageLike | null = defaultStorage(),
): boolean {
  return readHeaderRollup(storage)[section];
}

export function setHeaderRolledUp(
  section: HeaderSection,
  rolledUp: boolean,
  storage: StorageLike | null = defaultStorage(),
): HeaderRollupState {
  const next: HeaderRollupState = { ...readHeaderRollup(storage), [section]: rolledUp };
  writeHeaderRollup(next, storage);
  return next;
}

export function toggleHeaderRolledUp(
  section: HeaderSection,
  storage: StorageLike | null = defaultStorage(),
): boolean {
  const next = !isHeaderRolledUp(section, storage);
  setHeaderRolledUp(section, next, storage);
  return next;
}
