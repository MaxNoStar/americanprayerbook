import { useEffect, useRef } from "react";

/** How often the page looks at the clock while it is in front of the reader. */
const TICK = 60_000;

/**
 * Calls back when the reader comes back to the page after being away, with the
 * moment they left: from another tab or app, from a locked phone, or from a
 * computer that slept with the page open. Nothing is done while the page is in
 * front of them, so midnight passing during Evening Prayer changes nothing.
 *
 * This replaced a check every minute that moved the office to the new day at
 * midnight, and sent the reader back to the top of the page.
 */
export function useResume(onResume: (awaySince: Date, now: Date) => void) {
  const latest = useRef(onResume);
  latest.current = onResume;

  useEffect(() => {
    let hiddenAt: number | null = document.visibilityState === "hidden" ? Date.now() : null;
    let lastTick = Date.now();

    const hide = () => {
      if (hiddenAt === null) hiddenAt = Date.now();
    };
    const show = () => {
      if (document.visibilityState !== "visible") return;
      const since = hiddenAt;
      hiddenAt = null;
      lastTick = Date.now();
      if (since !== null) latest.current(new Date(since), new Date());
    };
    const onVisibility = () => (document.visibilityState === "hidden" ? hide() : show());

    // A computer that sleeps with the page open never hides it. The tick notices
    // the time that passed without it, and counts that time as time away.
    const tick = () => {
      const now = Date.now();
      const before = lastTick;
      lastTick = now;
      if (document.visibilityState === "visible" && now - before > TICK * 3) {
        latest.current(new Date(before), new Date(now));
      }
    };

    const id = window.setInterval(tick, TICK);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", show);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
    };
  }, []);
}
