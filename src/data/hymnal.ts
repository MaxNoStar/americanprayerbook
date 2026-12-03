import raw from "./hymnal1916.json" with { type: "json" };
import { eveOf } from "../lib/office/calendar.ts";
import { appointedHymn, type Hymn } from "../lib/office/hymns.ts";
import type { LiturgicalDay, OfficeId } from "@/lib/office/types";

const file = raw as { sections: string[]; hymns: Hymn[] };

/** The Hymnal of 1916, words only, as authorized by the General Convention. */
export const HYMNAL_SECTIONS: string[] = file.sections;
export const HYMNS: Hymn[] = file.hymns;

export function hymnFor(
  date: Date,
  office: OfficeId,
  day: LiturgicalDay,
  devotion: { name: string; memorial: string } | null,
): Hymn | null {
  return appointedHymn(HYMNS, date, office, day, devotion, office === "ep" ? eveOf(date) : null);
}
