import { READING_FOR_GOSPEL, READING_FOR_SLOT, READINGS_FOR_PSALM } from "../../data/readings-schedule.ts";
import { fetchJson, requireJson } from "../content.ts";
import { isFeast } from "./calendar.ts";
import type { DocumentPart } from "./homilies";
import type {
  LiturgicalDay,
  OfficeId,
  PsalmRef,
  ReadingFilter,
  ReadingTraditionId,
  ReadingTraditionScope,
  Settings,
} from "./types";

/** What a Reading is chosen by: the Gospel of the day, or a psalm of the office. */
export type ReadingWhy = "gospel" | "psalm";

export type ReadingChoice = { id: string; why: ReadingWhy };

/** Which Reading is kept for what: made by scripts/ingest-readings.py. */
export type ReadingSchedule = {
  gospel: Record<string, string>;
  psalms: Record<string, string[]>;
  slots: Record<string, string>;
};

const SCHEDULES: Record<ReadingTraditionId, ReadingSchedule> = {
  traditional: {
    gospel: READING_FOR_GOSPEL.traditional,
    psalms: READINGS_FOR_PSALM.traditional,
    slots: READING_FOR_SLOT.traditional,
  },
  "anglo-catholic": {
    gospel: READING_FOR_GOSPEL["anglo-catholic"],
    psalms: READINGS_FOR_PSALM["anglo-catholic"],
    slots: READING_FOR_SLOT["anglo-catholic"],
  },
};

export function scheduleFor(tradition: ReadingTraditionId): ReadingSchedule {
  return SCHEDULES[tradition];
}

/** A Reading as it is listed, without its text. */
export type ReadingMeta = {
  id: string;
  author: string;
  authorNote: string;
  work: string;
  /** Where in the work: "Sermon XIV", "On Psalm 23". */
  locator: string;
  /** A phrase from the text, as the Office of Readings heads its readings. */
  title: string;
  /** The Gospel or the psalm it is read on. */
  scripture: string;
  /** "gospel:advent-1", "psalm:23", "slot:04-mp". */
  uses: string[];
  /** Whether this Reading belongs to one tradition or to both. */
  tradition: ReadingTraditionScope;
  year: number;
  words: number;
};

export type Reading = Omit<ReadingMeta, "words"> & {
  translator: string;
  edition: string;
  sourceUrl: string;
  source: string;
  parts: DocumentPart[];
};

/**
 * Weekdays with an Epistle and Gospel of their own that the Table of Feasts
 * does not name, by the key of their Collect.
 */
const PROPER_WEEKDAYS = new Set([
  "ash-wednesday",
  "holy-monday",
  "holy-tuesday",
  "holy-wednesday",
  "maundy-thursday",
  "good-friday",
  "easter-even",
  "thanksgiving",
]);

/**
 * The key of the day's Collect, Epistle and Gospel, if it has its own; null on
 * a weekday that has the Sunday's. Independence Day on a weekday has its own;
 * on a Sunday the Sunday's are said first, and its Gospel is the Sunday's.
 */
export function gospelKey(day: LiturgicalDay): string | null {
  if (day.holyDay) return day.holyDay.id;
  if (day.collects[0] === "independence") return "independence";
  return isFeast(day) || PROPER_WEEKDAYS.has(day.collectId) ? day.collectId : null;
}

/** The key a psalm reading is filed under that holds this psalm, or a portion of it, if any. */
function psalmKey(ref: PsalmRef, psalms: ReadingSchedule["psalms"]): string | null {
  if (psalms[String(ref.psalm)]) return String(ref.psalm);
  const verse = ref.from ?? 1;
  for (const key of Object.keys(psalms)) {
    const m = /^(\d+):(\d+)-(\d+)$/.exec(key);
    if (m && Number(m[1]) === ref.psalm && Number(m[2]) <= verse && verse <= Number(m[3])) return key;
  }
  return null;
}

/** The day of the thirty-day psalter: the thirty-first reads the thirtieth's. */
function slotKey(date: Date, office: OfficeId): string {
  return `${String(Math.min(date.getDate(), 30)).padStart(2, "0")}-${office}`;
}

/**
 * The Reading after the Creed, if this office has one. On a day with its own
 * Epistle and Gospel, a homily on the Gospel at Morning Prayer, or at Evening
 * Prayer when only that office has the Reading. Otherwise a reading on the
 * first of the appointed psalms that has one, taking turns by the month when a
 * psalm has more than one; and failing that, the reading kept for this office
 * of the thirty-day psalter.
 *
 * `appointed` is every psalm appointed, not the shorter office's portion of
 * them, so the shorter office reads what the full office reads.
 */
export function officeReading(
  office: OfficeId,
  date: Date,
  day: LiturgicalDay,
  settings: Pick<Settings, "officeReading" | "readingTradition">,
  appointed: readonly PsalmRef[],
  schedule: ReadingSchedule = scheduleFor(settings.readingTradition),
): ReadingChoice | null {
  const setting = settings.officeReading;
  if (setting === "off" || (setting !== "both" && setting !== office)) return null;

  const key = gospelKey(day);
  const gospelOffice = setting === "ep" ? "ep" : "mp";
  const gospel = key ? schedule.gospel[key] : undefined;
  if (gospel && office === gospelOffice) return { id: gospel, why: "gospel" };

  for (const ref of appointed) {
    const found = psalmKey(ref, schedule.psalms);
    if (!found) continue;
    const ids = schedule.psalms[found]!;
    return { id: ids[date.getMonth() % ids.length]!, why: "psalm" };
  }
  const slot = schedule.slots[slotKey(date, office)];
  return slot ? { id: slot, why: "psalm" } : null;
}

/** Whether a Reading is shown under the chosen filter in the Readings library. */
export function matchesReadingFilter(tradition: ReadingTraditionScope, filter: ReadingFilter): boolean {
  return filter === "all" || tradition === "both" || tradition === filter;
}

/** The short tradition label shown in the "All" view for readings that belong to one tradition. */
export function readingTraditionLabel(tradition: ReadingTraditionScope): string | null {
  if (tradition === "traditional") return "Traditional";
  if (tradition === "anglo-catholic") return "Anglo-Catholic";
  return null;
}

export function loadReadingCatalog(): Promise<ReadingMeta[]> {
  return requireJson<ReadingMeta[]>("readings/manifest.json");
}

/** Null when there is no such reading; rejects when it could not be loaded. */
export async function loadReading(id: string): Promise<Reading | null> {
  const data = await fetchJson<Reading>(`readings/${id}.json`);
  return data?.id && Array.isArray(data.parts) ? data : null;
}

/** The work, and where in it. */
export function readingSource(r: Pick<ReadingMeta, "work" | "locator">): string {
  return r.locator ? `${r.work}, ${r.locator}` : r.work;
}

/** The work and where in it, then what it is read on, unless the locator says so already. */
export function readingHeading(r: Pick<ReadingMeta, "work" | "locator" | "scripture">): string {
  const source = readingSource(r);
  return source.toLowerCase().includes(r.scripture.toLowerCase()) ? source : `${source} · on ${r.scripture}`;
}

/** The translation and the edition the text is taken from. */
export function readingCredit(r: Pick<Reading, "translator" | "edition">): string {
  const { translator, edition } = r;
  if (!translator) return `${edition}.`;
  // "D. G. Hubert, Sundays and Festivals…": the translator is the edition's author.
  if (edition.startsWith(`${translator}, `)) return `Translated by ${translator} in ${edition.slice(translator.length + 2)}.`;
  return `Translated by ${translator}. ${edition}.`;
}
