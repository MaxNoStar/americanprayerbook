import { daysFromEaster, eveOf } from "./calendar.ts";
import type { DayOffice, LiturgicalDay, OfficeLessons, PrayerBookId } from "./types";

/**
 * One of the 1945 table's footnotes to a Fixed Holy Day: in a stated part of the year,
 * read another lesson. `from` and `to` are days from Easter Day, both inclusive, so
 * Septuagesima is -63, Trinity Sunday 56, Trinity I 63 and Trinity III 77.
 */
export type LessonNote = {
  office: "mp" | "ep" | "eve";
  lesson: "first" | "second";
  read: string;
  from?: number;
  to?: number;
  /** The footnote as the table prints it. */
  rubric: string;
};

export type HolyDayRow = {
  month: number;
  day: number | null;
  name: string;
  mp: OfficeLessons;
  ep: OfficeLessons;
  /** The table's Eve row: Evening Prayer on the day before. */
  eve?: OfficeLessons & { title: string };
  notes?: LessonNote[];
};

type Weeks = Record<string, Record<string, DayOffice>>;

/** A Holy Day's Psalms and Lessons at one service, with the footnotes for `date` followed. */
export function holyDayLessons(row: HolyDayRow, part: "mp" | "ep" | "eve", date: Date): OfficeLessons {
  const base = row[part] ?? { psalms: [], first: "", second: "" };
  const lessons: OfficeLessons = { psalms: base.psalms, first: base.first, second: base.second };
  const n = daysFromEaster(date);
  for (const note of row.notes ?? []) {
    if (note.office !== part) continue;
    if (note.from !== undefined && n < note.from) continue;
    if (note.to !== undefined && n > note.to) continue;
    lessons[note.lesson] = note.read;
  }
  return lessons;
}

export type Eve = {
  /** "Christmas Eve", "Eve of St. Andrew". */
  title: string;
  feast: LiturgicalDay;
  lessons: OfficeLessons;
};

/**
 * The Psalms and Lessons of the Eve, when Evening Prayer on `date` belongs to the
 * morrow and the 1945 table prints an Eve for it.
 *
 *   On the following days, and their eves, if any, the Proper Psalms appointed in
 *   the Tables shall be used: Christmas, Epiphany, Purification, ...
 *
 * The table prints Christmas Eve and Epiphany Eve among the days of the Christian
 * Year, and an Eve row above each of the Fixed Holy Days from St. Andrew to All
 * Saints. Whose evening it is, is the Collect's rule (`eveOf`): the morrow's when it
 * is a Feast of greater dignity than the day. So Advent Sunday keeps its own evening
 * on the eve of St. Andrew, and an ordinary Sunday gives its evening to a Holy Day.
 *
 * Ascension, Whitsun and Trinity Eve need nothing here: they always fall on the
 * weekday that the table prints them as.
 */
export function eveOffice(
  date: Date,
  holyDays: HolyDayRow[],
  weeks: Weeks,
  prayerBook: PrayerBookId = "1928",
): Eve | null {
  const feast = eveOf(date, prayerBook);
  const holy = feast?.holyDay;
  if (!feast || !holy) return null;
  if (holy.id === "christmas") {
    const row = weeks["advent-4"]?.sat;
    return row ? { title: "Christmas Eve", feast, lessons: row.ep } : null;
  }
  if (holy.id === "epiphany") {
    const row = weeks["christmas-2"]?.thu;
    return row ? { title: "Epiphany Eve", feast, lessons: row.ep } : null;
  }
  const row = holyDays.find((h) => h.month === holy.month && h.day === holy.day && h.eve);
  return row?.eve ? { title: row.eve.title, feast, lessons: holyDayLessons(row, "eve", date) } : null;
}
