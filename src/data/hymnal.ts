import raw from "./hymnal1916.json" with { type: "json" };
import { eveOf } from "../lib/office/calendar.ts";
import {
  appointedHymn,
  hymnalSectionItems,
  type Hymn,
  type HymnalSectionItem,
} from "../lib/office/hymns.ts";
import { saintForHymns } from "../lib/office/proper-saint.ts";
import type { LiturgicalDay, OfficeId, PrayerBookId } from "../lib/office/types.ts";
import type { KalendarDay } from "./sanctorale.ts";

const file = raw as { sections: string[]; hymns: Hymn[] };

/** The Hymnal of 1916, words only, as authorized by the General Convention. */
export const HYMNAL_SECTIONS: string[] = file.sections;
export const HYMNS: Hymn[] = file.hymns;
export const HYMNAL_SECTION_ITEMS: HymnalSectionItem[] = hymnalSectionItems(HYMNAL_SECTIONS, HYMNS);

/** The hymn of the office, with the saint of the devotional kalendar when it is kept. */
export function hymnFor(
  date: Date,
  office: OfficeId,
  day: LiturgicalDay,
  devotion: KalendarDay | null,
  prayerBook: PrayerBookId = "1928",
): Hymn | null {
  const saint = devotion ? saintForHymns(day, devotion) : null;
  return appointedHymn(
    HYMNS,
    date,
    office,
    day,
    saint,
    office === "ep" ? eveOf(date, prayerBook) : null,
  );
}
