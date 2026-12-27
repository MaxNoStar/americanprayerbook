import { COLLECTS } from "../../data/collects.ts";
import {
  READING_FOR_EP,
  READING_FOR_EVE,
  READING_FOR_GOSPEL,
  READING_FOR_SLOT,
  READINGS_FOR_LESSON,
  READINGS_FOR_PSALM,
} from "../../data/readings-schedule.ts";
import { fetchJson, requireJson } from "../content.ts";
import { isoDate } from "../utils.ts";
import { eveOf, isFeast, liturgicalDay } from "./calendar.ts";
import type { DocumentPart } from "./homilies.ts";
import { resolveOffice } from "./lectionary.ts";
import { parseLesson } from "./scripture.ts";
import type {
  LiturgicalDay,
  OfficeId,
  PrayerBookId,
  PsalmRef,
  ReadingFilter,
  ReadingTraditionId,
  ReadingTraditionScope,
  Settings,
} from "./types.ts";

/** What a Reading is chosen by: the day (morning or evening), an eve, an appointed lesson, or a psalm. */
export type ReadingWhy = "gospel" | "ep" | "eve" | "lesson" | "psalm";

export interface ReadingChoice {
  readonly id: string;
  readonly why: ReadingWhy;
  readonly connection: string;
}

/** Which Reading is kept for what: made by scripts/ingest-readings.py. */
export interface ReadingSchedule {
  readonly gospel: Record<string, string>;
  readonly ep?: Record<string, string>;
  readonly eve?: Record<string, string>;
  readonly lessons?: Record<string, readonly string[]>;
  readonly psalms: Record<string, readonly string[]>;
  readonly slots: Record<string, string>;
}

/** Preferences affecting annual reading resolution. */
export type ReadingSolverSettings = Pick<Settings, "readingTradition"> &
  Partial<Pick<Settings, "prayerBook" | "lectionary" | "psalter" | "propers" | "useProperPsalms">>;

/** Preferences needed to pick the Reading for one office. */
export type ReadingSettings = Pick<Settings, "officeReading" | "readingTradition"> &
  Partial<Pick<Settings, "prayerBook" | "lectionary" | "psalter" | "propers" | "useProperPsalms">>;

/** A reading matched against an appointed scripture lesson, ranked by specificity. */
export interface LessonMatch {
  readonly id: string;
  /** 0 = pericope overlap, 1 = exact chapter match, 2 = book-level match. */
  readonly rank: 0 | 1 | 2;
}

const SCHEDULES: Record<ReadingTraditionId, ReadingSchedule> = {
  traditional: {
    gospel: READING_FOR_GOSPEL.traditional,
    ep: READING_FOR_EP.traditional,
    eve: READING_FOR_EVE.traditional,
    lessons: READINGS_FOR_LESSON.traditional,
    psalms: READINGS_FOR_PSALM.traditional,
    slots: READING_FOR_SLOT.traditional,
  },
  "anglo-catholic": {
    gospel: READING_FOR_GOSPEL["anglo-catholic"],
    ep: READING_FOR_EP["anglo-catholic"],
    eve: READING_FOR_EVE["anglo-catholic"],
    lessons: READINGS_FOR_LESSON["anglo-catholic"],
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
  /** The Gospel, lesson, or psalm it is read on. */
  scripture: string;
  /** "gospel:advent-1", "ep:christmas", "eve:christmas", "lesson:isa:9:2-7", "psalm:23", "slot:04-mp". */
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

/** Principal Feasts whose Evening Prayer on the day before has an Eve Reading. */
const PRINCIPAL_FEASTS = new Set([
  "christmas",
  "epiphany",
  "easter",
  "ascension",
  "whitsunday",
  "trinity",
]);

/**
 * The eight movable proper weekdays whose 1662 Collect is the Sunday's rather
 * than their own, keyed by `weekKey` and `weekday` (matching `properWeekdayKey1662`
 * in `lectionary.ts`).
 */
function properWeekdayKey(day: LiturgicalDay): string | null {
  if (day.weekKey === "holy-week") {
    if (day.weekday === 1) return "holy-monday";
    if (day.weekday === 2) return "holy-tuesday";
    if (day.weekday === 3) return "holy-wednesday";
    if (day.weekday === 4) return "maundy-thursday";
  } else if (day.weekKey === "easter") {
    if (day.weekday === 1) return "easter-monday";
    if (day.weekday === 2) return "easter-tuesday";
  } else if (day.weekKey === "whitsun") {
    if (day.weekday === 1) return "whit-monday";
    if (day.weekday === 2) return "whit-tuesday";
  }
  return null;
}

/**
 * The key of the day's Collect, Epistle and Gospel, if it has its own; null on
 * a weekday that has the Sunday's. Independence Day on a weekday has its own;
 * on a Sunday the Sunday's are said first, and its Gospel is the Sunday's.
 * Works for both the 1928 and 1662 calendars without key collisions.
 */
export function gospelKey(day: LiturgicalDay): string | null {
  if (day.holyDay) return day.holyDay.id;
  if (day.collects[0] === "independence") return "independence";
  if (day.isSunday && day.weekKey === "christmas-2") return "christmas-2";
  const weekday = properWeekdayKey(day);
  if (weekday) return weekday;
  return isFeast(day) || PROPER_WEEKDAYS.has(day.collectId) ? day.collectId : null;
}

function eveKeyFromMorrow(morrow: LiturgicalDay | null): string | null {
  if (!morrow) return null;
  const key = gospelKey(morrow);
  if (!key) return null;
  return morrow.holyDay !== null || PRINCIPAL_FEASTS.has(key) ? key : null;
}

/**
 * The Eve key for Evening Prayer on `date`, when the morrow is a Principal Feast
 * or Red-Letter Holy Day of greater dignity (`eveOf`). Ordinary Sunday Saturdays
 * return null.
 */
export function eveKey(date: Date, prayerBook: PrayerBookId = "1928"): string | null {
  return eveKeyFromMorrow(eveOf(date, prayerBook));
}

// --- Connection labels ---

const DAY_NAME_OVERRIDES: Record<string, string> = {
  "all-saints": "All Saints’ Day",
  baptist: "the Nativity of St. John Baptist",
  stephen: "St. Stephen’s Day",
  andrew: "St. Andrew’s Day",
  mark: "St. Mark’s Day",
  peter: "St. Peter’s Day",
  bartholomew: "St. Bartholomew’s Day",
  matthew: "St. Matthew’s Day",
  luke: "St. Luke’s Day",
};

const EVE_NAME_OVERRIDES: Record<string, string> = {
  christmas: "Christmas",
  easter: "Easter",
  ascension: "the Ascension",
  circumcision: "the Circumcision",
  baptist: "St. John Baptist",
};

function lowerInitialThe(s: string): string {
  return s.startsWith("The ") ? `the ${s.slice(4)}` : s;
}

function dayConnection(day: LiturgicalDay, key: string, office: OfficeId): string {
  const raw =
    day.season === "trinity" && key.startsWith("epiphany-")
      ? day.sundayName
      : (DAY_NAME_OVERRIDES[key] ?? COLLECTS[key]?.title ?? day.sundayName);
  const label = lowerInitialThe(raw);
  return office === "ep" ? `For ${label} · Evening` : `For ${label}`;
}

function eveConnection(morrow: LiturgicalDay, key: string): string {
  const raw = EVE_NAME_OVERRIDES[key] ?? COLLECTS[key]?.title ?? morrow.sundayName;
  const label = lowerInitialThe(raw);
  return `For the Eve of ${label}`;
}

// --- Lesson & Psalm index caches ---

type ParsedLessonEntry = {
  readonly book: string;
  readonly chapter: number | null;
  readonly from: number | null;
  readonly to: number | null;
  readonly ids: readonly string[];
};

const LESSON_KEY_RE = /^([a-z0-9]{3})(?::(\d{1,3})(?::(\d{1,3})-(\d{1,3}))?)?$/;
const lessonIndexCache = new WeakMap<Record<string, readonly string[]>, Map<string, ParsedLessonEntry[]>>();

function lessonIndex(scheduleLessons: Record<string, readonly string[]>): Map<string, ParsedLessonEntry[]> {
  const hit = lessonIndexCache.get(scheduleLessons);
  if (hit) return hit;

  const byBook = new Map<string, ParsedLessonEntry[]>();
  for (const [key, ids] of Object.entries(scheduleLessons)) {
    if (!ids.length) continue;
    const m = LESSON_KEY_RE.exec(key);
    if (!m) continue;
    const book = m[1]!;
    const chapter = m[2] !== undefined ? Number(m[2]) : null;
    const a = m[3] !== undefined ? Number(m[3]) : null;
    const b = m[4] !== undefined ? Number(m[4]) : null;
    const from = a !== null && b !== null ? Math.min(a, b) : null;
    const to = a !== null && b !== null ? Math.max(a, b) : null;
    let list = byBook.get(book);
    if (!list) {
      list = [];
      byBook.set(book, list);
    }
    list.push({ book, chapter, from, to, ids });
  }
  lessonIndexCache.set(scheduleLessons, byBook);
  return byBook;
}

/**
 * Match readings indexed in `scheduleLessons` against a lectionary lesson citation.
 * Rank 0 = pericope overlap (`book:ch:from-to`), Rank 1 = exact chapter (`book:ch`),
 * Rank 2 = book-level (`book`). Returns deduplicated matches ordered by best rank.
 */
export function lessonMatches(
  reference: string,
  scheduleLessons: Record<string, readonly string[]>,
): LessonMatch[] {
  if (!reference) return [];
  const refs = parseLesson(reference);
  if (!refs.length) return [];

  const byBook = lessonIndex(scheduleLessons);
  if (!byBook.size) return [];

  const bestRank = new Map<string, 0 | 1 | 2>();
  const record = (ids: readonly string[], rank: 0 | 1 | 2) => {
    for (const id of ids) {
      const prev = bestRank.get(id);
      if (prev === undefined || rank < prev) bestRank.set(id, rank);
    }
  };

  for (const ref of refs) {
    const entries = byBook.get(ref.book);
    if (!entries) continue;
    for (const entry of entries) {
      if (entry.chapter === null) {
        record(entry.ids, 2);
      } else if (entry.chapter === ref.chapter) {
        if (entry.from !== null && entry.to !== null) {
          if (entry.from <= ref.to && ref.from <= entry.to) record(entry.ids, 0);
        } else {
          record(entry.ids, 1);
        }
      }
    }
  }

  const out: LessonMatch[] = [];
  for (const [id, rank] of bestRank) out.push({ id, rank });
  out.sort((a, b) => a.rank - b.rank);
  return out;
}

type ParsedPsalmEntry = {
  readonly psalm: number;
  readonly from: number | null;
  readonly to: number | null;
  readonly ids: readonly string[];
};

const PSALM_KEY_RE = /^(\d{1,3})(?::(\d{1,3})-(\d{1,3}))?$/;
const psalmIndexCache = new WeakMap<Record<string, readonly string[]>, Map<number, ParsedPsalmEntry[]>>();

function psalmIndex(schedulePsalms: Record<string, readonly string[]>): Map<number, ParsedPsalmEntry[]> {
  const hit = psalmIndexCache.get(schedulePsalms);
  if (hit) return hit;

  const byPsalm = new Map<number, ParsedPsalmEntry[]>();
  for (const [key, ids] of Object.entries(schedulePsalms)) {
    if (!ids.length) continue;
    const m = PSALM_KEY_RE.exec(key);
    if (!m) continue;
    const psalm = Number(m[1]);
    const a = m[2] !== undefined ? Number(m[2]) : null;
    const b = m[3] !== undefined ? Number(m[3]) : null;
    const from = a !== null && b !== null ? Math.min(a, b) : null;
    const to = a !== null && b !== null ? Math.max(a, b) : null;
    let list = byPsalm.get(psalm);
    if (!list) {
      list = [];
      byPsalm.set(psalm, list);
    }
    list.push({ psalm, from, to, ids });
  }
  psalmIndexCache.set(schedulePsalms, byPsalm);
  return byPsalm;
}

function psalmCandidates(
  appointed: readonly PsalmRef[],
  schedulePsalms: Record<string, readonly string[]>,
): { id: string; psalm: number }[] {
  const byPsalm = psalmIndex(schedulePsalms);
  if (!byPsalm.size) return [];

  const out: { id: string; psalm: number }[] = [];
  const seen = new Set<string>();

  for (const ref of appointed) {
    const entries = byPsalm.get(ref.psalm);
    if (!entries) continue;
    const refFrom = ref.from ?? 1;
    const refTo = ref.to ?? 999;
    for (const entry of entries) {
      if (entry.from !== null && entry.to !== null) {
        if (!(entry.from <= refTo && refFrom <= entry.to)) continue;
      }
      for (const id of entry.ids) {
        if (seen.has(id)) continue;
        seen.add(id);
        out.push({ id, psalm: ref.psalm });
      }
    }
  }
  return out;
}

/** The day of the thirty-day psalter: the thirty-first reads the thirtieth's. */
function slotKey(date: Date, office: OfficeId): string {
  return `${String(Math.min(date.getDate(), 30)).padStart(2, "0")}-${office}`;
}

// --- Annual zero-repeat solver ---

type Candidate = {
  readonly id: string;
  readonly why: "lesson" | "psalm";
  readonly connection: string;
};

type UnassignedSlot = {
  readonly key: string;
  readonly date: Date;
  readonly office: OfficeId;
  readonly candidates: readonly Candidate[];
};

const MAX_YEAR_CACHE = 8;
const MAX_AUGMENT_STEPS = 50_000;
const yearCache = new Map<string, Map<string, ReadingChoice>>();

/** Clear the memoized annual reading solver cache (primarily for tests). */
export function clearReadingCache(): void {
  yearCache.clear();
}

function solverCacheKey(
  year: number,
  prayerBook: PrayerBookId,
  lectionary: Settings["lectionary"],
  psalter: Settings["psalter"],
  propers: Settings["propers"],
  useProperPsalms: boolean,
  readingTradition: ReadingTraditionId,
): string {
  return `${year}|${prayerBook}|${lectionary}|${psalter}|${propers}|${useProperPsalms ? 1 : 0}|${readingTradition}`;
}

function buildCandidates(
  secondLesson: string,
  firstLesson: string,
  psalms: readonly PsalmRef[],
  schedule: ReadingSchedule,
  locked: ReadonlySet<string>,
): Candidate[] {
  const candidates: Candidate[] = [];
  const seen = new Set<string>();
  const push = (id: string, why: "lesson" | "psalm", connection: string) => {
    if (locked.has(id) || seen.has(id)) return;
    seen.add(id);
    candidates.push({ id, why, connection });
  };

  const lessons = schedule.lessons;
  if (lessons) {
    const secondRef = secondLesson.trim();
    const firstRef = firstLesson.trim();
    const secondHits = secondRef ? lessonMatches(secondRef, lessons) : [];
    const firstHits = firstRef ? lessonMatches(firstRef, lessons) : [];
    const secondConn = `On the Second Lesson · ${secondRef}`;
    const firstConn = `On the First Lesson · ${firstRef}`;

    for (const rank of [0, 1, 2] as const) {
      for (const hit of secondHits) {
        if (hit.rank === rank) push(hit.id, "lesson", secondConn);
      }
      for (const hit of firstHits) {
        if (hit.rank === rank) push(hit.id, "lesson", firstConn);
      }
    }
  }

  for (const hit of psalmCandidates(psalms, schedule.psalms)) {
    push(hit.id, "psalm", `On Psalm ${hit.psalm}`);
  }

  return candidates;
}

/**
 * Pure, deterministic annual solver assigning one Reading to every Morning and
 * Evening Prayer of `year`, keyed by `${isoDate(date)}|${office}`.
 *
 * Pass 1 locks fixed liturgical occasions (Sunday/Feast Morning & Evening, and
 * Principal/Red-Letter Eves). Pass 2 assigns all remaining offices from their
 * appointed lessons (pericope > chapter > book) and psalms using MRV ordering
 * plus a bounded DFS augmenting-path repair step so no reading repeats within
 * the year whenever a valid assignment exists.
 */
export function solveYearReadings(
  year: number,
  settings: ReadingSolverSettings,
  schedule?: ReadingSchedule,
): Map<string, ReadingChoice> {
  const prayerBook: PrayerBookId = settings.prayerBook ?? "1928";
  const lectionary = settings.lectionary ?? "1928";
  const psalter = settings.psalter ?? "30day";
  const propers = settings.propers ?? "1928";
  const useProperPsalms = settings.useProperPsalms ?? true;
  const readingTradition = settings.readingTradition;

  const useCache = schedule === undefined;
  const cacheKey = useCache
    ? solverCacheKey(year, prayerBook, lectionary, psalter, propers, useProperPsalms, readingTradition)
    : "";

  if (useCache) {
    const hit = yearCache.get(cacheKey);
    if (hit) {
      yearCache.delete(cacheKey);
      yearCache.set(cacheKey, hit);
      return hit;
    }
  }

  const activeSchedule = schedule ?? scheduleFor(readingTradition);
  const result = new Map<string, ReadingChoice>();
  const used = new Set<string>();

  const dates: { date: Date; iso: string }[] = [];
  for (let i = 0; ; i++) {
    const date = new Date(year, 0, 1 + i);
    if (date.getFullYear() !== year) break;
    dates.push({ date, iso: isoDate(date) });
  }

  // Pass 1: Fixed liturgical occasions locked first.
  for (const { date, iso } of dates) {
    const day = liturgicalDay(date, prayerBook);
    const key = gospelKey(day);

    if (key) {
      const mpId = activeSchedule.gospel[key];
      if (mpId && !used.has(mpId)) {
        result.set(`${iso}|mp`, {
          id: mpId,
          why: "gospel",
          connection: dayConnection(day, key, "mp"),
        });
        used.add(mpId);
      }
    }

    const morrow = eveOf(date, prayerBook);
    const eKey = eveKeyFromMorrow(morrow);
    const eveId = eKey ? activeSchedule.eve?.[eKey] : undefined;
    if (eKey && morrow && eveId && !used.has(eveId)) {
      result.set(`${iso}|ep`, {
        id: eveId,
        why: "eve",
        connection: eveConnection(morrow, eKey),
      });
      used.add(eveId);
    } else if (key) {
      const epId = activeSchedule.ep?.[key];
      if (epId && !used.has(epId)) {
        result.set(`${iso}|ep`, {
          id: epId,
          why: "ep",
          connection: dayConnection(day, key, "ep"),
        });
        used.add(epId);
      }
    }
  }

  // Pass 2: Remaining offices (weekdays, plus any proper EP absent from schedule.ep).
  // `resolveOffice` only reads these five liturgical table fields.
  const resolverSettings = {
    prayerBook,
    lectionary,
    psalter,
    propers,
    useProperPsalms,
  } as Settings;

  const unassigned: UnassignedSlot[] = [];
  for (const { date, iso } of dates) {
    for (const office of ["mp", "ep"] as const) {
      const key = `${iso}|${office}`;
      if (result.has(key)) continue;
      const resolved = resolveOffice(date, office, resolverSettings);
      const candidates = buildCandidates(
        resolved.second,
        resolved.first,
        resolved.psalms,
        activeSchedule,
        used,
      );
      unassigned.push({ key, date, office, candidates });
    }
  }

  // Order by fewest available candidates first (MRV), breaking ties chronologically (dayIndex, office).
  const order = unassigned.map((_, idx) => idx);
  order.sort((a, b) => unassigned[a]!.candidates.length - unassigned[b]!.candidates.length || a - b);

  const owner = new Map<string, number>();
  const assigned: (Candidate | undefined)[] = new Array(unassigned.length);

  // Greedy MRV assignment.
  for (const idx of order) {
    for (const cand of unassigned[idx]!.candidates) {
      if (!owner.has(cand.id)) {
        owner.set(cand.id, idx);
        assigned[idx] = cand;
        break;
      }
    }
  }

  // Bounded DFS augmenting-path bipartite matching repair step.
  const tryAugment = (slotIdx: number, visited: Set<string>, budget: { steps: number }): boolean => {
    for (const cand of unassigned[slotIdx]!.candidates) {
      if (visited.has(cand.id)) continue;
      visited.add(cand.id);
      if (--budget.steps < 0) return false;
      const holder = owner.get(cand.id);
      if (holder === undefined || tryAugment(holder, visited, budget)) {
        owner.set(cand.id, slotIdx);
        assigned[slotIdx] = cand;
        return true;
      }
    }
    return false;
  };

  for (const idx of order) {
    if (assigned[idx] !== undefined || !unassigned[idx]!.candidates.length) continue;
    tryAugment(idx, new Set<string>(), { steps: MAX_AUGMENT_STEPS });
  }

  // Commit matched Pass 2 assignments.
  for (let idx = 0; idx < unassigned.length; idx++) {
    const choice = assigned[idx];
    if (!choice) continue;
    result.set(unassigned[idx]!.key, {
      id: choice.id,
      why: choice.why,
      connection: choice.connection,
    });
    used.add(choice.id);
  }

  // Emergency fallback: only reached when a schedule lacks enough matchable readings
  // for all offices (e.g., partial/synthetic test schedules).
  let fallbackPool: string[] | null = null;
  let fallbackCursor = 0;

  for (let idx = 0; idx < unassigned.length; idx++) {
    if (assigned[idx] !== undefined) continue;
    const slot = unassigned[idx]!;
    const preferred = activeSchedule.slots[slotKey(slot.date, slot.office)];

    if (preferred && !used.has(preferred)) {
      used.add(preferred);
      result.set(slot.key, { id: preferred, why: "psalm", connection: "On the Psalter" });
      continue;
    }

    if (fallbackPool === null) {
      fallbackPool = [];
      const seenPool = new Set<string>();
      for (const k of Object.keys(activeSchedule.slots).sort()) {
        const id = activeSchedule.slots[k]!;
        if (!seenPool.has(id)) {
          seenPool.add(id);
          fallbackPool.push(id);
        }
      }
      for (const k of Object.keys(activeSchedule.psalms).sort()) {
        for (const id of activeSchedule.psalms[k]!) {
          if (!seenPool.has(id)) {
            seenPool.add(id);
            fallbackPool.push(id);
          }
        }
      }
    }

    let picked: string | undefined;
    while (fallbackCursor < fallbackPool.length) {
      const candidate = fallbackPool[fallbackCursor++]!;
      if (!used.has(candidate)) {
        picked = candidate;
        break;
      }
    }

    if (picked) {
      used.add(picked);
      result.set(slot.key, { id: picked, why: "psalm", connection: "On the Psalter" });
    } else if (preferred) {
      result.set(slot.key, { id: preferred, why: "psalm", connection: "On the Psalter" });
    } else if (slot.candidates[0]) {
      const first = slot.candidates[0];
      result.set(slot.key, { id: first.id, why: first.why, connection: first.connection });
    }
  }

  if (useCache) {
    if (yearCache.size >= MAX_YEAR_CACHE) {
      const oldest = yearCache.keys().next().value;
      if (oldest !== undefined) yearCache.delete(oldest);
    }
    yearCache.set(cacheKey, result);
  }

  return result;
}

/**
 * The Reading after the Creed for one office, solved deterministically across
 * the whole civil year so readings do not repeat.
 */
export function officeReading(
  office: OfficeId,
  date: Date,
  settings: ReadingSettings,
  schedule?: ReadingSchedule,
): ReadingChoice | null;
/**
 * Legacy call shape kept temporarily while test callers transition to the
 * 4-argument signature above.
 */
export function officeReading(
  office: OfficeId,
  date: Date,
  day: LiturgicalDay,
  settings: ReadingSettings,
  appointed: readonly PsalmRef[],
  schedule?: ReadingSchedule,
): ReadingChoice | null;
export function officeReading(
  office: OfficeId,
  date: Date,
  dayOrSettings: LiturgicalDay | ReadingSettings,
  settingsOrSchedule?: ReadingSettings | ReadingSchedule,
  _appointed?: readonly PsalmRef[],
  legacySchedule?: ReadingSchedule,
): ReadingChoice | null {
  let settings: ReadingSettings;
  let schedule: ReadingSchedule | undefined;
  if ("collectId" in dayOrSettings) {
    settings = settingsOrSchedule as ReadingSettings;
    schedule = legacySchedule;
  } else {
    settings = dayOrSettings;
    schedule = settingsOrSchedule as ReadingSchedule | undefined;
  }

  const setting = settings.officeReading;
  if (setting === "off" || (setting !== "both" && setting !== office)) return null;

  return solveYearReadings(date.getFullYear(), settings, schedule).get(`${isoDate(date)}|${office}`) ?? null;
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
