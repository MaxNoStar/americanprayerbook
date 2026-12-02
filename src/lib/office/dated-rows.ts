import type { LiturgicalDay } from "./types";

/**
 * From Christmas until the First Sunday after the Epiphany the table is not weekly
 * but dated: its rows are "December 29" and "January 7", whatever day of the week
 * those fall on. They are stored under the keys below because that is how they
 * were transcribed; the rows' own titles say which date each one is.
 */
const DATED_ROWS: Record<string, [week: string, row: string]> = {
  "12-25": ["christmas-week", "sun"],
  "12-26": ["christmas-week", "mon"],
  "12-27": ["christmas-week", "tue"],
  "12-28": ["christmas-week", "wed"],
  "12-29": ["christmas-1", "mon"],
  "12-30": ["christmas-1", "tue"],
  "12-31": ["christmas-1", "wed"],
  "01-01": ["christmas-1", "thu"],
  "01-02": ["christmas-2", "mon"],
  "01-03": ["christmas-2", "tue"],
  "01-04": ["christmas-2", "wed"],
  "01-05": ["christmas-2", "thu"],
  "01-06": ["christmas-2", "fri"],
  "01-07": ["christmas-2", "sat"],
  "01-08": ["christmas-2", "d7"],
  "01-09": ["christmas-2", "d8"],
  "01-10": ["christmas-2", "d9"],
  "01-11": ["christmas-2", "d10"],
  "01-12": ["christmas-2", "d11"],
};

export function mmdd(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${m}-${d}`;
}

/**
 * Which row of the table this day reads, as [week, row]. A Sunday between Christmas
 * and the Epiphany has its own row, and a Holy Day overlays whatever is here.
 *
 * 1945 table: "The Psalms and Lessons for the dated days after the Epiphany are to
 * be used only until the following Sunday", when the weeks begin again.
 */
export function tableRow(date: Date, cal: LiturgicalDay): [week: string, row: string] {
  const key = mmdd(date);
  // The Fourth Week in Advent runs Monday to Friday and then "Christmas Eve", which is
  // stored as its Saturday: 24 December reads it whatever day it falls on. When it is
  // the Sunday, the Sunday keeps its row, and its evening is the Eve (see eves.ts).
  if (key === "12-24" && !cal.isSunday) return ["advent-4", "sat"];
  const dated = DATED_ROWS[key];
  if (dated && (cal.season === "christmas" || cal.collectId === "epiphany")) {
    if (cal.isSunday && key !== "12-25" && key !== "01-06") {
      const firstSunday = date.getMonth() === 11 || key === "01-01";
      return [firstSunday ? "christmas-1" : "christmas-2", "sun"];
    }
    return dated;
  }
  return [cal.weekKey, cal.weekdayKey];
}

/**
 * 1945 table, against the First Sunday after the Epiphany: "On January 13, read Isa.
 * 60:10." That is the year the Epiphany was itself the Sunday, and Isa. 60:1-9 was
 * read on it.
 */
export const JANUARY_13_FIRST_LESSON = "Isaiah 60:10-22";

export function isJanuary13Sunday(date: Date, cal: LiturgicalDay): boolean {
  return cal.isSunday && mmdd(date) === "01-13";
}
