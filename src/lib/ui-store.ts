import { create } from "zustand";
import type { LoadedVerse } from "@/lib/office/bible";
import type { RsvpWord } from "@/lib/office/rsvp";

/** What the RSVP reader has been asked to read. */
export type RsvpTarget = {
  title: string;
  subtitle: string;
  verses: LoadedVerse[];
  /** Where a word stands. A verse number, unless the text is divided some other way. */
  placeLabel?: (word: RsvpWord) => string;
};

type UiStore = {
  settingsOpen: boolean;
  rsvpTarget: RsvpTarget | null;
  occasionalBySlot: Record<string, readonly string[]>;
  openSettings: () => void;
  closeSettings: () => void;
  openRsvp: (target: RsvpTarget) => void;
  closeRsvp: () => void;
  toggleOccasional: (slotKey: string, id: string) => void;
  clearOccasional: (slotKey: string, ids?: readonly string[]) => void;
};

/**
 * Ephemeral session state shared across views: the root-mounted overlays
 * (Settings and the RSVP reader) and per-office occasional prayer selections.
 * Nothing in this store is saved: preferences live in `office/settings.ts`, and
 * where you are in the app is in the URL.
 */
export const useUiStore = create<UiStore>()((set) => ({
  settingsOpen: false,
  rsvpTarget: null,
  occasionalBySlot: {},
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
  openRsvp: (rsvpTarget) => set({ rsvpTarget }),
  closeRsvp: () => set({ rsvpTarget: null }),
  toggleOccasional: (slotKey, id) =>
    set((state) => {
      const current = state.occasionalBySlot[slotKey] ?? [];
      const nextList = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      const nextMap = { ...state.occasionalBySlot };
      if (nextList.length === 0) delete nextMap[slotKey];
      else nextMap[slotKey] = nextList;
      return { occasionalBySlot: nextMap };
    }),
  clearOccasional: (slotKey, ids) =>
    set((state) => {
      const current = state.occasionalBySlot[slotKey];
      if (!current) return state;
      if (!ids) {
        const nextMap = { ...state.occasionalBySlot };
        delete nextMap[slotKey];
        return { occasionalBySlot: nextMap };
      }
      if (ids.length === 0) return state;
      const remove = new Set(ids);
      const nextList = current.filter((item) => !remove.has(item));
      if (nextList.length === current.length) return state;
      const nextMap = { ...state.occasionalBySlot };
      if (nextList.length === 0) delete nextMap[slotKey];
      else nextMap[slotKey] = nextList;
      return { occasionalBySlot: nextMap };
    }),
}));

/** True while Settings or the reader is open: a view's own keys are then not for it. */
export function overlayOpen(): boolean {
  const s = useUiStore.getState();
  return s.settingsOpen || s.rsvpTarget !== null;
}
