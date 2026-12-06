import { isoDate } from "../utils.ts";
import type { OfficeId } from "./types";

/**
 * Until this hour the book still opens on the evening's office, so that Evening
 * Prayer said late is not taken for the next day's Morning Prayer at midnight.
 */
export const LATE_EVENING_UNTIL = 3;

/** Evening Prayer from four in the afternoon. */
export const EVENING_FROM = 16;

/** How long the reader must have been away before an open office moves on. */
export const AWAY_LONG_ENOUGH = 60 * 60 * 1000;

export type OfficeTime = { date: string; office: OfficeId };

/**
 * The office of the hour: Morning Prayer from three in the morning, Evening Prayer
 * from four in the afternoon, and, until three the next morning, still that
 * evening's.
 */
export function officeNow(now: Date = new Date()): OfficeTime {
  const hour = now.getHours();
  if (hour < LATE_EVENING_UNTIL) {
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    return { date: isoDate(yesterday), office: "ep" };
  }
  return { date: isoDate(now), office: hour >= EVENING_FROM ? "ep" : "mp" };
}

/** The day of the office of the hour, as YYYY-MM-DD: yesterday until three in the morning. */
export function todayIso(now: Date = new Date()): string {
  return officeNow(now).date;
}

/**
 * Which office to open on.
 *
 * The office used to be persisted, so praying Evening Prayer left the app
 * opening on Evening Prayer the next morning.
 */
export function suggestOffice(now: Date = new Date()): OfficeId {
  return officeNow(now).office;
}

/**
 * The office for a date given without one: the office of the hour when the date is
 * its day, and otherwise Morning or Evening Prayer by the hour alone.
 */
export function officeFor(dateIso: string, now: Date = new Date()): OfficeId {
  const current = officeNow(now);
  if (current.date === dateIso) return current.office;
  return now.getHours() >= EVENING_FROM ? "ep" : "mp";
}

/**
 * Where an open office goes when the reader comes back to it, or null to stay.
 *
 * An office being read never changes underneath the reader. It moves on only when
 * the reader has been away an hour or more, the page was following the clock (it
 * showed the office of the hour when it was opened, or when the reader left), and
 * the hour now has another office. A day chosen on purpose stays where it is.
 */
export function resumeTarget(
  shown: OfficeTime,
  times: { shownAt: Date; awaySince: Date },
  now: Date = new Date(),
): OfficeTime | null {
  if (now.getTime() - times.awaySince.getTime() < AWAY_LONG_ENOUGH) return null;
  const same = (a: OfficeTime, b: OfficeTime) => a.date === b.date && a.office === b.office;
  const following = same(officeNow(times.shownAt), shown) || same(officeNow(times.awaySince), shown);
  if (!following) return null;
  const current = officeNow(now);
  return same(current, shown) ? null : current;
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
