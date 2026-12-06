import type { Version } from "./offline";

/**
 * How often the book looks for a new version by itself. The browser also looks
 * each time the book is opened afresh, but a Home Screen app is mostly resumed,
 * not opened, and could go weeks without it.
 */
export const CHECK_EVERY = 24 * 60 * 60 * 1000;

const CHECKED = "daily-office-update-checked";
const LATER = "daily-office-update-later";

/** True when a day has passed since the last look, or there was none, or the clock was put back. */
export function checkDue(last: number | null, now: number): boolean {
  if (last === null || !Number.isFinite(last)) return true;
  return now < last || now - last >= CHECK_EVERY;
}

/** True unless the reader has already put this very build off. */
export function shouldOffer(build: string | null | undefined, putOff: string | null): boolean {
  return !!build && build !== putOff;
}

/** "2026-12-05" → "December 5, 2026", read as a local date. */
export function madeOn(date: string | null | undefined): string | null {
  const m = date?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** The sentence that says which version is waiting. */
export function readyWords(version: Pick<Version, "release" | "date"> | null): string {
  const date = madeOn(version?.date);
  if (version?.release && date) return `Version ${version.release}, of ${date}, can be loaded now.`;
  if (version?.release) return `Version ${version.release} can be loaded now.`;
  if (date) return `The version of ${date} can be loaded now.`;
  return "The new version can be loaded now.";
}

// Private browsing, or a full disk, may refuse these. Nothing is lost if so:
// the book looks again, or asks again, a little sooner than it would have.

function read(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    globalThis.localStorage?.setItem(key, value);
  } catch {
    // See above.
  }
}

export function lastChecked(): number | null {
  const value = read(CHECKED);
  return value === null ? null : Number(value);
}

export function markChecked(now: number) {
  write(CHECKED, String(now));
}

export function putOffBuild(): string | null {
  return read(LATER);
}

export function putOff(build: string) {
  write(LATER, build);
}
