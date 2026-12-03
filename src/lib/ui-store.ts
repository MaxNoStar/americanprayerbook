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
  openSettings: () => void;
  closeSettings: () => void;
  openRsvp: (target: RsvpTarget) => void;
  closeRsvp: () => void;
};

/**
 * What is laid over the page. Settings and the RSVP reader are each mounted
 * once, at the root, and any view may open them from here. Nothing in this
 * store is saved: the preferences are in `office/settings.ts`, and where you
 * are in the app is in the URL.
 */
export const useUiStore = create<UiStore>()((set) => ({
  settingsOpen: false,
  rsvpTarget: null,
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
  openRsvp: (rsvpTarget) => set({ rsvpTarget }),
  closeRsvp: () => set({ rsvpTarget: null }),
}));

/** True while Settings or the reader is open: a view's own keys are then not for it. */
export function overlayOpen(): boolean {
  const s = useUiStore.getState();
  return s.settingsOpen || s.rsvpTarget !== null;
}
