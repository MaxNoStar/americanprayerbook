import { isoDate } from "@/lib/utils";
import type { OfficeId } from "./types";

/** Today in the viewer's own timezone, as YYYY-MM-DD. */
export function todayIso(): string {
  return isoDate(new Date());
}

/**
 * Which office to open on. Evening Prayer from four in the afternoon.
 *
 * The office used to be persisted, so praying Evening Prayer left the app
 * opening on Evening Prayer the next morning.
 */
export function suggestOffice(now: Date = new Date()): OfficeId {
  return now.getHours() >= 16 ? "ep" : "mp";
}

/** YYYY-MM-DD, rejecting anything that is not a real calendar date. */
export function isValidIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  if (!y || !m || !d) return false;
  const probe = new Date(y, m - 1, d);
  return (
    probe.getFullYear() === y && probe.getMonth() === m - 1 && probe.getDate() === d
  );
}
