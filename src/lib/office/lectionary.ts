// Despite the filename and the "1928" id, this table is the *1945* American
// lectionary, not the 1928-1944 one. Verified against the two official tables
// (justus.anglican.org, Lectionary_1928.pdf and Lectionary_1945.pdf): Ash
// Wednesday here reads Isa. 58:1-12 / Heb. 12:1-14 at Morning Prayer and
// Jonah 3-4 / Luke 15:10-32 at Evening, which is the 1945 table verbatim; the
// 1928 table instead appoints Isa. 58 / Luke 15 and Isa. 1:2-20 / Luke 3:1-22.
// This is the right table to ship: 1928 Prayer Books printed from 1945 onward
// carry the revised lectionary, so it is what "the 1928 office" means in
// practice. The id stays "1928" so no persisted setting has to migrate; the
// Settings label says "American". See docs/liturgical-questions.md.
import lect1928 from "../../data/lectionary-1928.json" with { type: "json" };
import lect1662 from "../../data/lectionary-1662.json" with { type: "json" };
import lect1871 from "../../data/lectionary-1871.json" with { type: "json" };
import { PROPER_WEEKDAYS_1662, PROPERS_1662 } from "../../data/propers-1662.ts";
import { psalmsFor30Day } from "../../data/psalter-30.ts";
import { HOLY_DAYS, liturgicalDay } from "./calendar.ts";
import { isJanuary13Sunday, JANUARY_13_FIRST_LESSON, mmdd, tableRow } from "./dated-rows.ts";
import { type Eve, eveOffice, holyDayLessons, type HolyDayRow } from "./eves.ts";
import { parsePsalmStrings } from "./scripture.ts";
import type {
  DayOffice,
  LectionaryId,
  LiturgicalDay,
  OfficeId,
  OfficeLessons,
  PsalmRef,
  ResolvedOffice,
  Settings,
} from "./types";

type WeekTable = Record<string, DayOffice>;
const WEEKS = (lect1928 as { weeks: Record<string, WeekTable> }).weeks;
const HOLY = (lect1928 as { holyDays: HolyDayRow[] }).holyDays;
const DAILY_1662 = lect1662 as Record<string, DayOffice>;
const DAILY_1871 = lect1871 as Record<string, DayOffice>;

export const LECTIONARY_LABEL: Record<LectionaryId, string> = {
  "1928": "American lectionary (Christian year)",
  "1662": "1662 Table of Lessons (civil year)",
  "1871": "1871 Revised Tables (civil year)",
};

const EMPTY: OfficeLessons = { psalms: [], first: "", second: "" };

function weekOffice(weekKey: string, weekdayKey: string): DayOffice | null {
  const week = WEEKS[weekKey];
  if (!week) return null;
  return week[weekdayKey] ?? week.sun ?? null;
}

function tableOffice(date: Date, cal: LiturgicalDay): DayOffice | null {
  const [week, row] = tableRow(date, cal);
  const office = weekOffice(week, row);
  return office && isJanuary13Sunday(date, cal)
    ? { ...office, mp: { ...office.mp, first: JANUARY_13_FIRST_LESSON } }
    : office;
}

/** A Holy Day's own Psalms and Lessons, with the table's footnotes for `date` followed. */
function holyOffice(month: number, day: number, date: Date): DayOffice | null {
  const found = HOLY.filter((h) => h.month === month && h.day === day);
  if (!found.length) return null;
  const best = found.find((h) => h.mp.first || h.ep.first) ?? found[0]!;
  return { title: best.name, mp: holyDayLessons(best, "mp", date), ep: holyDayLessons(best, "ep", date) };
}

/** The Psalms and Lessons the 1662 Tables appoint for the day, if they name it. */
function proper1662(cal: LiturgicalDay) {
  if (!cal.isProperDay && !PROPER_WEEKDAYS_1662.has(cal.collectId)) return undefined;
  return PROPERS_1662[cal.holyDay?.id ?? cal.collectId] ?? PROPERS_1662[cal.collectId];
}

/**
 * The daily table of 1662 has no lesson on the date of a Holy Day that has its own, and the
 * course runs on as though the date were not there. When the feast gives way and is kept
 * elsewhere, the lesson it left wanting is still the Holy Day's.
 * See docs/liturgical-questions.md.
 */
function fillGap1662(date: Date, office: OfficeId, lessons: OfficeLessons): OfficeLessons {
  const own = HOLY_DAYS.find((h) => h.month === date.getMonth() + 1 && h.day === date.getDate());
  const proper = own && PROPERS_1662[own.id]?.[office];
  return {
    ...lessons,
    first: lessons.first || proper?.first || "",
    second: lessons.second || proper?.second || "",
  };
}

function mergeLessons(base: OfficeLessons, overlay?: OfficeLessons | null): OfficeLessons {
  if (!overlay) return base;
  return {
    psalms: overlay.psalms?.length ? overlay.psalms : base.psalms,
    first: overlay.first || base.first,
    second: overlay.second || base.second,
  };
}

function psalmsFrom1928(
  date: Date,
  cal: LiturgicalDay,
  office: OfficeId,
  eve: Eve | null,
): { refs: PsalmRef[]; source: string } {
  const week = tableOffice(date, cal);
  let strings = week?.[office]?.psalms ?? [];
  let source = "1928 lectionary psalter";
  if (eve?.lessons.psalms.length) {
    strings = eve.lessons.psalms;
    source = `1928 proper psalms · ${eve.title}`;
  } else if (cal.holyDay) {
    const h = holyOffice(cal.holyDay.month, cal.holyDay.day, date);
    if (h?.[office]?.psalms?.length) {
      strings = h[office].psalms;
      source = `1928 proper psalms · ${cal.holyDay.name}`;
    }
  }
  return { refs: parsePsalmStrings(strings), source };
}

export function resolveOffice(date: Date, office: OfficeId, settings: Settings): ResolvedOffice {
  const cal = liturgicalDay(date);
  const properKey = cal.holyDay?.id ?? cal.collectId;
  const isProper = cal.isProperDay;
  // Evening Prayer that belongs to the morrow's Feast, when the table prints an Eve for it.
  const eve = office === "ep" ? eveOffice(date, HOLY, WEEKS) : null;
  let eveRead = false;

  // --- lessons ---
  let lessons: OfficeLessons = EMPTY;
  let lessonSource = "";

  if (settings.lectionary === "1928") {
    const week = tableOffice(date, cal);
    lessons = week?.[office] ?? EMPTY;
    lessonSource = `1928 lectionary · ${cal.weekKey}`;
  } else if (settings.lectionary === "1871") {
    const daily = DAILY_1871[mmdd(date)];
    lessons = daily?.[office] ?? EMPTY;
    lessonSource = "1871 Revised Tables (civil year)";
  } else {
    const daily = DAILY_1662[mmdd(date)];
    lessons = daily?.[office] ?? EMPTY;
    lessonSource = "1662 Table of Lessons (civil year)";
  }

  if (settings.propers === "1662") {
    const p = proper1662(cal);
    if (p) {
      lessons = mergeLessons(lessons, p[office]);
      lessonSource = `1662 proper · ${properKey}`;
    }
  } else if (isProper) {
    // 1928 propers: Sunday is already in the week table; holy days overlay
    if (cal.holyDay) {
      const h = holyOffice(cal.holyDay.month, cal.holyDay.day, date);
      if (h && (h[office].first || h[office].second)) {
        lessons = mergeLessons(lessons, h[office]);
        lessonSource = `1928 proper · ${cal.holyDay.name}`;
      }
    }
    // Christmas Day: fill from the Christmas-week Sunday table when the holy-day scrape is thin
    if (cal.holyDay?.id === "christmas") {
      const w = WEEKS["christmas-week"]?.sun;
      if (w) {
        lessons = mergeLessons(lessons, w[office]);
        if (!lessonSource.startsWith("1928 proper")) {
          lessonSource = "1928 proper · Christmas Day";
        }
      }
    }
  }

  // The Eve's Lessons, with the 1928 propers, as a Holy Day's own are.
  if (eve && settings.propers === "1928") {
    lessons = mergeLessons(lessons, eve.lessons);
    lessonSource = `1928 proper · ${eve.title}`;
    eveRead = true;
  }

  // Last, so that nothing appointed for the day gives way to it.
  if (settings.lectionary === "1662") lessons = fillGap1662(date, office, lessons);

  // --- psalms (independent of which lectionary supplies the lessons) ---
  let psalms: PsalmRef[] = [];
  let psalmSource = "";

  if (settings.psalter === "30day") {
    const day = date.getDate();
    psalms = psalmsFor30Day(day, office);
    psalmSource = `30-day psalter · Day ${day === 31 ? 30 : day}`;
  } else {
    const from1928 = psalmsFrom1928(date, cal, office, eve);
    psalms = from1928.refs;
    psalmSource = from1928.source;
    if (!psalms.length) {
      psalms = psalmsFor30Day(date.getDate(), office);
      psalmSource = "30-day psalter (fallback)";
    }
  }

  if (settings.useProperPsalms) {
    if (settings.propers === "1662") {
      const p = proper1662(cal);
      const properPs = p ? parsePsalmStrings(p[office].psalms) : [];
      if (properPs.length) {
        psalms = properPs;
        psalmSource = `1662 proper psalms · ${properKey}`;
      }
    } else if (isProper || eve) {
      const from1928 = psalmsFrom1928(date, cal, office, eve);
      if (from1928.refs.length) {
        psalms = from1928.refs;
        psalmSource = from1928.source.includes("proper") ? from1928.source : "1928 proper psalms";
      }
    }
  }
  if (eve && psalmSource === `1928 proper psalms · ${eve.title}`) eveRead = true;

  return {
    calendar: cal,
    office,
    psalms,
    psalmSource,
    first: lessons.first,
    second: lessons.second,
    lessonSource,
    collectId: cal.collectId,
    sentenceSeason: cal.season,
    eve: eveRead && eve ? eve.title : null,
  };
}
