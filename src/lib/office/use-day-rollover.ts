import { useEffect, useRef } from "react";
import { todayIso } from "./today";

/**
 * Fires when the calendar day changes while the app is open, passing the new
 * and previous dates. An installed office left open overnight otherwise sits
 * on yesterday indefinitely with nothing to say so.
 *
 * Checks on focus and on tab visibility, plus a slow interval for a device
 * that simply stays awake on the page.
 */
export function useDayRollover(onRollover: (today: string, previous: string) => void) {
  const seen = useRef(todayIso());
  const latest = useRef(onRollover);
  latest.current = onRollover;

  useEffect(() => {
    const check = () => {
      const now = todayIso();
      const previous = seen.current;
      if (now === previous) return;
      seen.current = now;
      latest.current(now, previous);
    };
    const id = window.setInterval(check, 60_000);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
}
