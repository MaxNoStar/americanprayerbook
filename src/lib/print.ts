import type { PrintInk, PrintLayout } from "./office/print-plan.ts";

function nextAnimationFrame(): Promise<void> {
  return new Promise<void>((resolve) => {
    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(() => resolve());
    } else {
      resolve();
    }
  });
}

/**
 * Wait for an optional UI transition delay, webfont readiness, and two animation
 * frames so print DOM and styles have flushed before `window.print()`.
 */
export async function waitForPrintPaint(delayMs = 0): Promise<void> {
  if (delayMs > 0) {
    await new Promise<void>((resolve) => {
      globalThis.setTimeout(resolve, delayMs);
    });
  }
  if (typeof document !== "undefined" && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Do not block printing if font loading rejects.
    }
  }
  await nextAnimationFrame();
  await nextAnimationFrame();
}

/**
 * Print the current page cleanly, optionally swapping `document.title` for the
 * print dialog / Save as PDF filename and restoring it once printing ends.
 */
export async function triggerPagePrint(title?: string): Promise<void> {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const nextTitle = typeof title === "string" && title.length > 0 ? title : null;
  const previousTitle = document.title;
  const mql = typeof window.matchMedia === "function" ? window.matchMedia("print") : null;
  let restored = false;

  function restore(): void {
    if (restored) return;
    restored = true;
    window.removeEventListener("afterprint", onAfterPrint);
    if (mql && typeof mql.removeEventListener === "function") {
      mql.removeEventListener("change", onMediaChange);
    }
    if (nextTitle !== null) {
      document.title = previousTitle;
    }
  }

  function onAfterPrint(): void {
    restore();
  }

  function onMediaChange(event: MediaQueryListEvent): void {
    if (!event.matches) restore();
  }

  if (nextTitle !== null) {
    document.title = nextTitle;
  }

  await waitForPrintPaint(0);

  if (nextTitle !== null) {
    window.addEventListener("afterprint", onAfterPrint);
    if (mql && typeof mql.addEventListener === "function") {
      mql.addEventListener("change", onMediaChange);
    }
  }

  try {
    window.print();
  } catch {
    restore();
  }
}

export type CustomPrintJobArgs = {
  title: string;
  layout: PrintLayout;
  ink: PrintInk;
  delayMs?: number;
  onCleanup: () => void;
};

/**
 * Activate a dedicated print job on `<html>` (`data-print-job`, `data-print-layout`,
 * `data-print-ink`), set `document.title`, wait for paint, and invoke `window.print()`.
 * Returns an idempotent cleanup/cancel function suitable for React `useEffect` unmount.
 */
export function startCustomPrintJob(args: CustomPrintJobArgs): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    let cleaned = false;
    return () => {
      if (cleaned) return;
      cleaned = true;
      args.onCleanup();
    };
  }

  const root = document.documentElement;
  const hasTitle = args.title.length > 0;
  const previousTitle = document.title;
  const mql = typeof window.matchMedia === "function" ? window.matchMedia("print") : null;
  let cleaned = false;

  root.dataset.printJob = "active";
  root.dataset.printLayout = args.layout;
  root.dataset.printInk = args.ink;
  if (hasTitle) {
    document.title = args.title;
  }

  function cleanup(): void {
    if (cleaned) return;
    cleaned = true;
    window.removeEventListener("afterprint", onAfterPrint);
    if (mql && typeof mql.removeEventListener === "function") {
      mql.removeEventListener("change", onMediaChange);
    }
    delete root.dataset.printJob;
    delete root.dataset.printLayout;
    delete root.dataset.printInk;
    if (hasTitle) {
      document.title = previousTitle;
    }
    args.onCleanup();
  }

  function onAfterPrint(): void {
    cleanup();
  }

  function onMediaChange(event: MediaQueryListEvent): void {
    if (!event.matches) cleanup();
  }

  window.addEventListener("afterprint", onAfterPrint);
  if (mql && typeof mql.addEventListener === "function") {
    mql.addEventListener("change", onMediaChange);
  }

  void waitForPrintPaint(args.delayMs ?? 240).then(() => {
    if (cleaned) return;
    try {
      window.print();
    } catch {
      cleanup();
    }
  });

  return cleanup;
}
