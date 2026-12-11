import { suggestedSet } from "../../data/rosary.ts";
import type { RosaryKind, RosarySet } from "./types.ts";

export const ROSARY_PROGRESS_KEY = "daily-office-rosary-progress";

const VALID_KINDS: readonly RosaryKind[] = ["anglican", "five-decade", "trent"];
const VALID_SETS: readonly RosarySet[] = ["joyful", "sorrowful", "glorious", "luminous"];

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

export type RosaryProgressState = {
  lastKind?: RosaryKind;
  lastSet?: RosarySet;
  lastSetDate?: string;
  steps: Record<string, number>;
};

function defaultStorage(): StorageLike | null {
  try {
    return typeof globalThis !== "undefined" && globalThis.localStorage
      ? globalThis.localStorage
      : null;
  } catch {
    return null;
  }
}

export function localIsoDate(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function rosaryProgressSlot(kind: RosaryKind, set: RosarySet): string {
  return kind === "anglican" ? "anglican" : `${kind}:${set}`;
}

export function readRosaryProgress(storage: StorageLike | null = defaultStorage()): RosaryProgressState {
  if (!storage) return { steps: {} };
  try {
    const raw = storage.getItem(ROSARY_PROGRESS_KEY);
    if (!raw) return { steps: {} };
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return { steps: {} };
    const rec = parsed as Record<string, unknown>;

    const state: RosaryProgressState = { steps: {} };
    if (typeof rec.lastKind === "string" && VALID_KINDS.includes(rec.lastKind as RosaryKind)) {
      state.lastKind = rec.lastKind as RosaryKind;
    }
    if (typeof rec.lastSet === "string" && VALID_SETS.includes(rec.lastSet as RosarySet)) {
      state.lastSet = rec.lastSet as RosarySet;
    }
    if (typeof rec.lastSetDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rec.lastSetDate)) {
      state.lastSetDate = rec.lastSetDate;
    }
    if (rec.steps && typeof rec.steps === "object") {
      for (const [k, v] of Object.entries(rec.steps as Record<string, unknown>)) {
        if (typeof v === "number" && Number.isInteger(v) && v > 0) {
          state.steps[k] = v;
        }
      }
    }
    return state;
  } catch {
    return { steps: {} };
  }
}

function writeRosaryProgress(
  state: RosaryProgressState,
  storage: StorageLike | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(ROSARY_PROGRESS_KEY, JSON.stringify(state));
  } catch {
    // Private browsing or quota errors degrade quietly to session-only state.
  }
}

/**
 * Returns the saved in-progress step for `(kind, set)`, or 0 when none is saved or
 * the rosary had already reached its final closing prayer.
 */
export function loadSavedRosaryStep(
  kind: RosaryKind,
  set: RosarySet,
  totalSteps: number,
  storage: StorageLike | null = defaultStorage(),
): number {
  if (totalSteps <= 1) return 0;
  const saved = readRosaryProgress(storage).steps[rosaryProgressSlot(kind, set)];
  if (typeof saved !== "number" || !Number.isInteger(saved)) return 0;
  if (saved <= 0 || saved >= totalSteps - 1) return 0;
  return saved;
}

/**
 * Persists the reader's place in `(kind, set)` on this device. Reaching step 0 (Start over)
 * or the final step clears the saved slot so the next visit opens at the beginning.
 */
export function saveRosaryStep(
  kind: RosaryKind,
  set: RosarySet,
  step: number,
  totalSteps: number,
  storage: StorageLike | null = defaultStorage(),
  todayIso: string = localIsoDate(),
): void {
  const state = readRosaryProgress(storage);
  state.lastKind = kind;
  const slot = rosaryProgressSlot(kind, set);
  if (step <= 0 || step >= totalSteps - 1) {
    delete state.steps[slot];
  } else {
    state.steps[slot] = Math.trunc(step);
    if (kind !== "anglican") {
      state.lastSet = set;
      state.lastSetDate = todayIso;
    }
  }
  writeRosaryProgress(state, storage);
}

/**
 * Records the reader's chosen form (always) and chosen mystery set (pinned for today so
 * breaking up a rosary across the day stays on the same mysteries, while tomorrow follows
 * tomorrow's weekday).
 */
export function saveRosarySelection(
  kind: RosaryKind,
  chosenSet: RosarySet | undefined,
  todayIso: string = localIsoDate(),
  storage: StorageLike | null = defaultStorage(),
): void {
  const state = readRosaryProgress(storage);
  state.lastKind = kind;
  if (chosenSet) {
    state.lastSet = chosenSet;
    state.lastSetDate = todayIso;
  }
  writeRosaryProgress(state, storage);
}

/**
 * Resolves the initial rosary form and mystery set when opening `/rosary`:
 * explicit URL parameters always win; otherwise restore the last form and same-day mystery set,
 * falling back to the Anglican rosary and the weekday's suggested mysteries.
 */
export function resolveInitialRosaryRoute(
  search: { form?: RosaryKind; set?: RosarySet },
  weekday: number,
  todayIso: string = localIsoDate(),
  storage: StorageLike | null = defaultStorage(),
): { kind: RosaryKind; set: RosarySet } {
  const saved = readRosaryProgress(storage);
  const kind = search.form ?? saved.lastKind ?? "anglican";
  const set =
    search.set ??
    (saved.lastSetDate === todayIso && saved.lastSet ? saved.lastSet : suggestedSet(weekday));
  return { kind, set };
}
