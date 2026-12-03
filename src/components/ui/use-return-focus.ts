import { useRef } from "react";

/**
 * Gives the focus back to whatever had it before a dialog opened. Radix does so
 * only for a dialog opened by its own trigger, and these are opened by a store.
 */
export function useReturnFocus() {
  const opener = useRef<Element | null>(null);
  return {
    /** For `onOpenAutoFocus`, which comes before the focus has moved. */
    remember: () => {
      opener.current = document.activeElement;
    },
    /** For `onCloseAutoFocus`. */
    restore: (e: Event) => {
      e.preventDefault();
      if (opener.current instanceof HTMLElement) opener.current.focus({ preventScroll: true });
      opener.current = null;
    },
  };
}
