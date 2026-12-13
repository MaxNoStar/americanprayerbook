import { useCallback, useLayoutEffect, type RefObject } from "react";
import { create } from "zustand";
import {
  readHeaderRollup,
  setHeaderRolledUp,
  type HeaderRollupState,
  type HeaderSection,
} from "./header-rollup";

type HeaderRollupStore = {
  sections: HeaderRollupState;
  setRolledUp: (section: HeaderSection, rolledUp: boolean) => void;
  toggle: (section: HeaderSection) => void;
};

const useHeaderRollupStore = create<HeaderRollupStore>()((set, get) => ({
  sections: readHeaderRollup(),
  setRolledUp: (section, rolledUp) => {
    setHeaderRolledUp(section, rolledUp);
    set((s) => ({ sections: { ...s.sections, [section]: rolledUp } }));
  },
  toggle: (section) => {
    const next = !get().sections[section];
    setHeaderRolledUp(section, next);
    set((s) => ({ sections: { ...s.sections, [section]: next } }));
  },
}));

/** Whether a section’s top-bar options are rolled up on this device. */
export function useHeaderRollup(
  section: HeaderSection,
): readonly [rolledUp: boolean, toggle: () => void, setRolledUp: (rolledUp: boolean) => void] {
  const rolledUp = useHeaderRollupStore((s) => s.sections[section]);
  const toggleStore = useHeaderRollupStore((s) => s.toggle);
  const setStore = useHeaderRollupStore((s) => s.setRolledUp);

  const toggle = useCallback(() => toggleStore(section), [toggleStore, section]);
  const setRolledUp = useCallback(
    (next: boolean) => setStore(section, next),
    [setStore, section],
  );

  return [rolledUp, toggle, setRolledUp] as const;
}

/**
 * Keeps `--page-header-h` on the page wrapper equal to a sticky header’s current height,
 * so sticky sub-bars and anchor scroll margins stay flush whether options are open or rolled up.
 */
export function useHeaderHeightVar(ref: RefObject<HTMLElement | null>, enabled: boolean): void {
  useLayoutEffect(() => {
    if (!enabled) return;
    const header = ref.current;
    const parent = header?.parentElement;
    if (!header || !parent) return;

    const sync = () => {
      const h = Math.ceil(header.getBoundingClientRect().height);
      if (h > 0) parent.style.setProperty("--page-header-h", `${h}px`);
    };
    sync();

    if (typeof ResizeObserver === "undefined") {
      return () => parent.style.removeProperty("--page-header-h");
    }
    const observer = new ResizeObserver(sync);
    observer.observe(header);
    return () => {
      observer.disconnect();
      parent.style.removeProperty("--page-header-h");
    };
  }, [ref, enabled]);
}
