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
import { daysFromEaster, eveOf, eveTitle, HOLY_DAYS_1662, liturgicalDay } from "./calendar.ts";
import { isJanuary13Sunday, JANUARY_13_FIRST_LESSON, mmdd, tableRow } from "./dated-rows.ts";
import { type Eve, eveOffice, holyDayLessons, type HolyDayRow } from "./eves.ts";
import { parsePsalmStrings } from "./scripture.ts";
import type {
  DayOffice,
  LectionaryId,
  LiturgicalDay,
  OfficeId,
  OfficeLessons,
  PrayerBookId,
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
const MOVABLE_PRINCIPAL_EVES = new Set(["easter", "ascension", "whitsunday", "trinity"]);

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

/**
 * Detect the seven weekdays named in the 1662 Table of Proper Lessons (Wed/Thu before
 * Easter, Easter Even, Easter Mon/Tue, Whit Mon/Tue). In 1662 mode six of them carry
 * the Sunday collect ("palm-sunday", "easter", "whitsunday"), so check weekKey + weekday
 * alongside the 1928 collectId.
 */
function properWeekdayKey1662(cal: LiturgicalDay): string | null {
  if (PROPER_WEEKDAYS_1662.has(cal.collectId)) return cal.collectId;
  if (cal.weekKey === "holy-week") {
    if (cal.weekday === 3) return "holy-wednesday";
    if (cal.weekday === 4) return "maundy-thursday";
    if (cal.weekday === 6) return "easter-even";
  }
  if (cal.weekKey === "easter") {
    if (cal.weekday === 1) return "easter-monday";
    if (cal.weekday === 2) return "easter-tuesday";
  }
  if (cal.weekKey === "whitsun") {
    if (cal.weekday === 1) return "whit-monday";
    if (cal.weekday === 2) return "whit-tuesday";
  }
  return null;
}

/** The key in `PROPERS_1662` appointed for `date` and `cal`, if the 1662 Tables name it. */
function properKey1662(cal: LiturgicalDay, date: Date, prayerBook: PrayerBookId): string | null {
  if (cal.holyDay) {
    if (prayerBook === "1662" && cal.holyDay.id === "transfiguration") return null;
    return cal.holyDay.id;
  }

  const weekdayKey = properWeekdayKey1662(cal);
  if (weekdayKey) return weekdayKey;

  if (!cal.isProperDay) return null;

  // Second Sunday after Christmas (Jan 2–5): 1662 repeats Circumcision's collect,
  // while its Table of Proper Lessons appoints Isaiah 41 / Isaiah 43.
  if (cal.isSunday && cal.weekKey === "christmas-2") return "christmas-2";

  // Sundays after Trinity: 1662 Lessons Proper for Sundays are indexed by actual Sunday
  // number after Trinity (1..26), not by the Collect rubric (which borrows Epiphany 5/6
  // or jumps to Stir-up in short years). On the rare 27th Sunday after Trinity (e.g. 2035),
  // borrow Epiphany 6 (Isaiah 65/66), which was unused in that early-Easter year and avoids
  // repeating Proverbs 17/19.
  if (cal.isSunday && cal.season === "trinity") {
    const n = Math.round((daysFromEaster(date) - 56) / 7);
    if (n === 0) return "trinity";
    if (n >= 1 && n <= 26) return `trinity-${n}`;
    if (n >= 27) return "epiphany-6";
  }

  return cal.collectId;
}

/** The Psalms and Lessons the 1662 Tables appoint for the day, if they name it. */
function proper1662(cal: LiturgicalDay, date: Date, settings: Settings) {
  const prayerBook: PrayerBookId = settings.prayerBook ?? "1928";
  const key = properKey1662(cal, date, prayerBook);
  if (!key) return undefined;
  const proper = PROPERS_1662[key];
  return proper ? { key, proper } : undefined;
}

/**
 * The daily table of 1662 has no lesson on the date of a Holy Day that has its own, and the
 * course runs on as though the date were not there. When the feast gives way and is kept
 * elsewhere, the lesson it left wanting is still the Holy Day's.
 * See docs/liturgical-questions.md.
 */
function fillGap1662(date: Date, office: OfficeId, lessons: OfficeLessons): OfficeLessons {
  const own = HOLY_DAYS_1662.find((h) => h.month === date.getMonth() + 1 && h.day === date.getDate());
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
  movableEveTitle?: string | null,
): { refs: PsalmRef[]; source: string } {
  const week = tableOffice(date, cal);
  let strings = week?.[office]?.psalms ?? [];
  let source = "1928 lectionary psalter";
  if (eve?.lessons.psalms.length) {
    strings = eve.lessons.psalms;
    source = `1928 proper psalms · ${eve.title}`;
  } else if (movableEveTitle) {
    source = `1928 proper psalms · ${movableEveTitle}`;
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
  const prayerBook: PrayerBookId = settings.prayerBook ?? "1928";
  const cal = liturgicalDay(date, prayerBook);
  const isProper = cal.isProperDay;
  // Evening Prayer that belongs to the morrow's Feast, when the 1945 table prints an Eve for it.
  // Suppressed under 1662 propers (1662 has no separate Eve lesson/psalm table).
  const eve =
    office === "ep" && settings.propers === "1928"
      ? eveOffice(date, HOLY, WEEKS, prayerBook)
      : null;
  const movableEve =
    office === "ep" && settings.propers === "1928" ? eveOf(date, prayerBook) : null;
  const isMovablePrincipalEve =
    movableEve !== null && MOVABLE_PRINCIPAL_EVES.has(movableEve.collectId);
  const movableEveTitle = isMovablePrincipalEve
    ? (eveTitle(movableEve) ?? "Easter Even")
    : null;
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

  const p1662 = settings.propers === "1662" ? proper1662(cal, date, settings) : undefined;
  if (settings.propers === "1662") {
    // When using the 1871 Revised Tables, do not clobber authentic 1871 Fixed Holy Day
    // lessons already present on their own calendar dates in lectionary-1871.json.
    const keep1871HolyDay =
      settings.lectionary === "1871" &&
      cal.holyDay !== null &&
      !cal.holyDay.transferred &&
      cal.holyDay.id !== "transfiguration";
    if (p1662 && !keep1871HolyDay) {
      lessons = mergeLessons(lessons, p1662.proper[office]);
      lessonSource = `1662 proper · ${p1662.key}`;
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
    const from1928 = psalmsFrom1928(date, cal, office, eve, movableEveTitle);
    psalms = from1928.refs;
    psalmSource = from1928.source;
    if (!psalms.length) {
      psalms = psalmsFor30Day(date.getDate(), office);
      psalmSource = "30-day psalter (fallback)";
    }
  }

  if (settings.useProperPsalms) {
    if (settings.propers === "1662") {
      if (p1662) {
        const properPs = parsePsalmStrings(p1662.proper[office].psalms);
        if (properPs.length) {
          psalms = properPs;
          psalmSource = `1662 proper psalms · ${p1662.key}`;
        }
      }
    } else if (isProper || eve || isMovablePrincipalEve) {
      const from1928 = psalmsFrom1928(date, cal, office, eve, movableEveTitle);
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
