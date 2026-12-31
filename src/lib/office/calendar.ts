import { addDays, isoDate, startOfDay } from "../utils.ts";
import type { LiturgicalDay, OfficeId, PrayerBookId, Season } from "./types";

const WEEKDAY = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

export function thanksgivingThursday(year: number): Date {
  const nov1 = new Date(year, 10, 1);
  const offset = (4 - nov1.getDay() + 7) % 7;
  return addDays(nov1, offset + 21);
}

export function adventSunday(year: number): Date {
  const christmas = new Date(year, 11, 25);
  const dow = christmas.getDay();
  // Christmas Day is never itself a Sunday in Advent, so when it falls on a
  // Sunday step back a whole week rather than zero days.
  const lastAdventSunday = addDays(christmas, -(dow === 0 ? 7 : dow));
  return addDays(lastAdventSunday, -21);
}


export type HolyDayDef = {
  id: string;
  name: string;
  month: number;
  day: number;
  rank: "principal" | "major";
  collectId: string;
  color: LiturgicalDay["color"];
  /** Phrase set into the 1928 “A Saint’s Day” collect. Feasts of our Lord have none. */
  memorial?: string;
};

export const HOLY_DAYS: HolyDayDef[] = [
  { id: "circumcision", name: "The Circumcision of Christ", month: 1, day: 1, rank: "major", collectId: "circumcision", color: "white" },
  { id: "epiphany", name: "The Epiphany", month: 1, day: 6, rank: "principal", collectId: "epiphany", color: "white" },
  { id: "paul", name: "The Conversion of St. Paul", month: 1, day: 25, rank: "major", collectId: "paul", color: "white", memorial: "Saint Paul" },
  { id: "purification", name: "The Purification of St. Mary the Virgin", month: 2, day: 2, rank: "major", collectId: "purification", color: "white", memorial: "Saint Mary the Virgin" },
  { id: "matthias", name: "St. Matthias the Apostle", month: 2, day: 24, rank: "major", collectId: "matthias", color: "red", memorial: "Saint Matthias" },
  { id: "annunciation", name: "The Annunciation of the Blessed Virgin Mary", month: 3, day: 25, rank: "major", collectId: "annunciation", color: "white", memorial: "Saint Mary the Virgin" },
  { id: "mark", name: "St. Mark the Evangelist", month: 4, day: 25, rank: "major", collectId: "mark", color: "red", memorial: "Saint Mark" },
  { id: "philip-james", name: "SS. Philip and James, Apostles", month: 5, day: 1, rank: "major", collectId: "philip-james", color: "red", memorial: "Saint Philip and Saint James" },
  { id: "barnabas", name: "St. Barnabas the Apostle", month: 6, day: 11, rank: "major", collectId: "barnabas", color: "red", memorial: "Saint Barnabas" },
  { id: "baptist", name: "Nativity of St. John Baptist", month: 6, day: 24, rank: "major", collectId: "baptist", color: "white", memorial: "Saint John Baptist" },
  { id: "peter", name: "St. Peter the Apostle", month: 6, day: 29, rank: "major", collectId: "peter", color: "red", memorial: "Saint Peter" },
  { id: "james", name: "St. James the Apostle", month: 7, day: 25, rank: "major", collectId: "james", color: "red", memorial: "Saint James" },
  { id: "transfiguration", name: "The Transfiguration", month: 8, day: 6, rank: "major", collectId: "transfiguration", color: "white" },
  { id: "bartholomew", name: "St. Bartholomew the Apostle", month: 8, day: 24, rank: "major", collectId: "bartholomew", color: "red", memorial: "Saint Bartholomew" },
  { id: "matthew", name: "St. Matthew, Apostle and Evangelist", month: 9, day: 21, rank: "major", collectId: "matthew", color: "red", memorial: "Saint Matthew" },
  { id: "michael", name: "St. Michael and All Angels", month: 9, day: 29, rank: "major", collectId: "michael", color: "white" },
  { id: "luke", name: "St. Luke the Evangelist", month: 10, day: 18, rank: "major", collectId: "luke", color: "red", memorial: "Saint Luke" },
  { id: "simon-jude", name: "SS. Simon and Jude, Apostles", month: 10, day: 28, rank: "major", collectId: "simon-jude", color: "red", memorial: "Saint Simon and Saint Jude" },
  { id: "all-saints", name: "All Saints' Day", month: 11, day: 1, rank: "principal", collectId: "all-saints", color: "white" },
  { id: "andrew", name: "St. Andrew the Apostle", month: 11, day: 30, rank: "major", collectId: "andrew", color: "red", memorial: "Saint Andrew" },
  { id: "thomas", name: "St. Thomas the Apostle", month: 12, day: 21, rank: "major", collectId: "thomas", color: "red", memorial: "Saint Thomas" },
  { id: "christmas", name: "Christmas Day", month: 12, day: 25, rank: "principal", collectId: "christmas", color: "white" },
  { id: "stephen", name: "St. Stephen, Deacon and Martyr", month: 12, day: 26, rank: "major", collectId: "stephen", color: "red", memorial: "Saint Stephen" },
  { id: "john", name: "St. John, Apostle and Evangelist", month: 12, day: 27, rank: "major", collectId: "john", color: "white", memorial: "Saint John" },
  { id: "innocents", name: "The Holy Innocents", month: 12, day: 28, rank: "major", collectId: "innocents", color: "red", memorial: "the Holy Innocents" },
];

/** The 24 fixed Red-Letter Holy Days of the 1662 BCP (Transfiguration is Black-Letter). */
export const HOLY_DAYS_1662: HolyDayDef[] = HOLY_DAYS.filter((h) => h.id !== "transfiguration");

/** Fixed Holy Days in Christmastide/Epiphany that keep their dates even on a Sunday in 1662. */
const FIXED_KEEP_1662 = new Set([
  "christmas",
  "stephen",
  "john",
  "innocents",
  "circumcision",
  "epiphany",
]);

/** The 13 fixed feasts in the 1662 Table of Vigils (the other 3 are Easter, Ascension, Pentecost). */
const FIXED_VIGIL_DATES_1662: readonly (readonly [id: string, month: number, day: number])[] = [
  ["purification", 2, 2], // Purification
  ["matthias", 2, 24], // St. Matthias
  ["annunciation", 3, 25], // Annunciation
  ["baptist", 6, 24], // St. John Baptist
  ["peter", 6, 29], // St. Peter
  ["james", 7, 25], // St. James
  ["bartholomew", 8, 24], // St. Bartholomew
  ["matthew", 9, 21], // St. Matthew
  ["simon-jude", 10, 28], // SS. Simon and Jude
  ["all-saints", 11, 1], // All Saints
  ["andrew", 11, 30], // St. Andrew
  ["thomas", 12, 21], // St. Thomas
  ["christmas", 12, 25], // Christmas Day
];

const fixedVigils1662Cache = new Map<number, Set<number>>();

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function dayNumber(d: Date): number {
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

/** Whether a fixed 1662 Red-Letter Holy Day yields to a Sunday or principal movable day. */
function feastYieldsIn1662(date: Date, id: string, easterForSeason: Date): boolean {
  if (FIXED_KEEP_1662.has(id)) return false;
  const dFromEaster = dayNumber(date) - dayNumber(easterForSeason);
  return (
    date.getDay() === 0 ||
    dFromEaster === -46 || // Ash Wednesday
    (dFromEaster >= -6 && dFromEaster <= 2) || // Holy Week Mon–Easter Tue
    dFromEaster === 39 || // Ascension Day
    dFromEaster === 50 || // Monday in Whitsun Week
    dFromEaster === 51 // Tuesday in Whitsun Week
  );
}

function fixedVigils1662(year: number): Set<number> {
  const hit = fixedVigils1662Cache.get(year);
  if (hit) return hit;
  const easter = easterSunday(year);
  const days = new Set<number>();
  for (const [id, month, day] of FIXED_VIGIL_DATES_1662) {
    const feast = new Date(year, month - 1, day);
    if (feastYieldsIn1662(feast, id, easter)) continue;
    // "If any of these Feast-days fall upon a Monday, then the Vigil or Fast-day
    // shall be kept upon the Saturday, and not upon the Sunday next before it."
    const vigil = addDays(feast, feast.getDay() === 1 ? -2 : -1);
    days.add(dayNumber(vigil));
  }
  fixedVigils1662Cache.set(year, days);
  return days;
}

/** Whether `date` is one of the 16 Evens or Vigils in the 1662 Table of Vigils. */
function isVigil1662(date: Date, easterForSeason: Date, ascension: Date, pentecost: Date): boolean {
  if (date.getDay() === 0) return false;
  const dFromEaster = dayNumber(date) - dayNumber(easterForSeason);
  if (dFromEaster >= 0 && dFromEaster <= 6) return false;
  if (
    sameDay(date, addDays(easterForSeason, -1)) ||
    sameDay(date, addDays(ascension, -1)) ||
    sameDay(date, addDays(pentecost, -1))
  ) {
    return true;
  }
  return fixedVigils1662(date.getFullYear()).has(dayNumber(date));
}

/** Days from Easter Day of the same year: Septuagesima is -63, Trinity Sunday 56. */
export function daysFromEaster(date: Date): number {
  return dayNumber(date) - dayNumber(easterSunday(date.getFullYear()));
}

/**
 * The first of the Prayer Book's Tables of Precedence (p. li):
 *
 *   The following Holy Days have precedence of any other Sunday or Holy Day: The
 *   Sundays in Advent. Christmas Day. The Epiphany. Septuagesima Sunday. Sexagesima
 *   Sunday. Quinquagesima Sunday. Ash Wednesday. The Sundays in Lent. All the days of
 *   Holy Week. Easter Day, and the seven following days. Rogation Sunday. The
 *   Ascension Day, and the Sunday after Ascension Day. Whitsunday, and the six
 *   following days. Trinity Sunday.
 *
 * These are those days in one civil year, as day numbers.
 */
const precedenceCache = new Map<number, Set<number>>();
function daysWithPrecedence(year: number): Set<number> {
  const hit = precedenceCache.get(year);
  if (hit) return hit;
  const days = new Set<number>();
  const easter = easterSunday(year);
  const fromEaster = (...offsets: number[]) => offsets.forEach((n) => days.add(dayNumber(addDays(easter, n))));
  fromEaster(-63, -56, -49, -46); // Septuagesima, Sexagesima, Quinquagesima, Ash Wednesday
  fromEaster(-42, -35, -28, -21, -14); // the Sundays in Lent
  for (let n = -7; n <= 7; n++) fromEaster(n); // Holy Week; Easter Day and the seven following days
  fromEaster(35, 39, 42); // Rogation Sunday, Ascension Day, the Sunday after
  for (let n = 49; n <= 56; n++) fromEaster(n); // Whitsunday and six days; Trinity Sunday
  const christmas = new Date(year, 11, 25);
  for (let d = adventSunday(year); d < christmas; d = addDays(d, 7)) days.add(dayNumber(d));
  days.add(dayNumber(christmas));
  days.add(dayNumber(new Date(year, 0, 6)));
  precedenceCache.set(year, days);
  return days;
}

/**
 * Where each Holy Day is kept in a year. The same table goes on:
 *
 *   If any other Holy Day fall on any day noted in the preceding Table, the observance
 *   of such Holy Day shall be transferred to the first convenient open day.
 *
 * The first open day is taken to be the next that is not in the table and has no Holy
 * Day of its own, so that two feasts displaced by Easter Week follow one another in
 * the order of their dates.
 */
const observedCache = new Map<number, Map<number, HolyDayDef>>();
function observedHolyDays(year: number): Map<number, HolyDayDef> {
  const hit = observedCache.get(year);
  if (hit) return hit;
  const precedence = daysWithPrecedence(year);
  const own = (h: HolyDayDef) => dayNumber(new Date(year, h.month - 1, h.day));
  const keepsItsDay = (h: HolyDayDef) => h.id === "christmas" || h.id === "epiphany" || !precedence.has(own(h));
  const taken = new Set(HOLY_DAYS.filter(keepsItsDay).map(own));
  const observed = new Map<number, HolyDayDef>();
  for (const h of HOLY_DAYS) {
    let day = own(h);
    if (!keepsItsDay(h)) {
      while (precedence.has(day) || taken.has(day)) day += 1;
      taken.add(day);
    }
    observed.set(day, h);
  }
  observedCache.set(year, observed);
  return observed;
}

/**
 * The twelve Ember Days, per the 1928 Table of Fasts: "the Wednesday, Friday,
 * and Saturday after the First Sunday in Lent, the Feast of Pentecost,
 * September 14, and December 13."
 *
 * The Lent and Whitsun sets are reckoned from their Sunday. The September and
 * December sets take the first Wednesday *strictly* after the stated day,
 * together with that same week's Friday and Saturday — so when the 14th or the
 * 13th is itself a Wednesday the set falls in the following week. That is the
 * plain reading of "after"; see docs/liturgical-questions.md, which keeps it
 * open pending a printed copy.
 */
function emberDays(firstSundayInLent: Date, pentecost: Date, year: number): Date[] {
  const fromSunday = (sunday: Date) => [addDays(sunday, 3), addDays(sunday, 5), addDays(sunday, 6)];
  const afterFixedDay = (d: Date) => {
    const wed = addDays(d, (3 - d.getDay() + 7) % 7 || 7);
    return [wed, addDays(wed, 2), addDays(wed, 3)];
  };
  return [
    ...fromSunday(firstSundayInLent),
    ...fromSunday(pentecost),
    ...afterFixedDay(new Date(year, 8, 14)),
    ...afterFixedDay(new Date(year, 11, 13)),
  ];
}

function weeksBetween(fromSunday: Date, date: Date): number {
  return Math.floor((dayNumber(date) - dayNumber(fromSunday)) / 7);
}

/**
 * The name and collect of the nth Sunday after Trinity, in a year that has `total`
 * of them. The Prayer Book's rubric, closing the Twenty-fourth Sunday:
 *
 *   If in any year there be twenty-six Sundays after Trinity, the service for the
 *   Sixth Sunday after the Epiphany shall be used on the Twenty-fifth Sunday. If
 *   there be twenty-seven, the service for the Sixth Sunday after the Epiphany shall
 *   be used on the Twenty-sixth, and the service for the Fifth Sunday after the
 *   Epiphany on the Twenty-fifth. If there be fewer than twenty-five Sundays, the
 *   overplus shall be omitted.
 *
 * The last of them is always the Sunday next before Advent, so it never comes here.
 * The Psalms and Lessons are a separate matter: that table counts back from Advent,
 * which is why the week keeps its "3-before-advent" whatever its collect is.
 */
function sundayAfterTrinity(n: number, total: number): [name: string, collectId: string] {
  const name = `The ${ordinal(n)} Sunday after Trinity`;
  if (n <= 24) return [name, `trinity-${n}`];
  return [name, n === total - 1 ? "epiphany-6" : "epiphany-5"];
}

export function liturgicalDay(input: Date, prayerBook: PrayerBookId = "1928"): LiturgicalDay {
  const is1662 = prayerBook === "1662";
  const date = startOfDay(input);
  const year = date.getFullYear();
  const adventThis = adventSunday(year);
  const churchAdvent = date >= adventThis ? adventThis : adventSunday(year - 1);
  // The church year that opened on `churchAdvent` runs through the NEXT civil
  // year's Easter: Advent Y -> Christmas Y -> Epiphany Y+1 -> Easter Y+1 -> Advent Y+1.
  // Deriving this from the civil month instead swept every November day before
  // Advent into Epiphany, which served Epiphany lessons for a month each year.
  const easterForSeason = easterSunday(churchAdvent.getFullYear() + 1);
  const nextAdvent = date >= adventThis ? adventSunday(year + 1) : adventThis;

  const christmas = new Date(churchAdvent.getFullYear(), 11, 25);
  const epiphany = new Date(christmas.getFullYear() + 1, 0, 6);
  const ash = addDays(easterForSeason, -46);
  const septuagesima = addDays(easterForSeason, -63);
  const palm = addDays(easterForSeason, -7);
  const ascension = addDays(easterForSeason, 39);
  const pentecost = addDays(easterForSeason, 49);
  const trinity = addDays(easterForSeason, 56);
  const sundayAfterAscension = addDays(easterForSeason, 42);

  const weekday = date.getDay();
  const weekdayKey = WEEKDAY[weekday];
  const isSunday = weekday === 0;

  let holy: HolyDayDef | null;
  let transferred = false;
  if (is1662) {
    // 1662 has no Table I transference: fixed feasts stay on their own calendar dates.
    // Christmas through Epiphany keep their dates; other fixed Holy Days yield when
    // concurring with any Sunday or principal movable day.
    const onDate =
      HOLY_DAYS_1662.find((h) => h.month === date.getMonth() + 1 && h.day === date.getDate()) ??
      null;
    holy = onDate && !feastYieldsIn1662(date, onDate.id, easterForSeason) ? onDate : null;
  } else {
    holy = observedHolyDays(year).get(dayNumber(date)) ?? null;
    transferred =
      holy !== null && !(holy.month === date.getMonth() + 1 && holy.day === date.getDate());
  }

  let season: Season = "trinity";
  let weekKey = "trinity-1";
  let sundayName = "The Sunday after Trinity";
  let collectId = "trinity-1";
  let color: LiturgicalDay["color"] = "green";

  if (date >= churchAdvent && date < christmas) {
    season = "advent";
    const w = weeksBetween(churchAdvent, date) + 1;
    const n = Math.min(4, Math.max(1, w));
    weekKey = `advent-${n}`;
    sundayName = ["The First Sunday in Advent", "The Second Sunday in Advent", "The Third Sunday in Advent", "The Fourth Sunday in Advent"][n - 1];
    collectId = weekKey;
    color = isSunday && n === 3 ? "rose" : "violet";
  } else if (date >= christmas && date < epiphany) {
    season = "christmas";
    color = "white";
    const sundayAfter = addDays(christmas, (7 - christmas.getDay()) % 7 || 7);
    // The next Sunday is the Second after Christmas if it comes before the Epiphany,
    // which it does in the years it falls from January 2 to 5.
    const secondSunday = addDays(sundayAfter, 7);
    if (date < sundayAfter || sameDay(date, christmas)) {
      weekKey = "christmas-week";
      sundayName = "Christmas";
      collectId = "christmas";
    } else if (date >= secondSunday) {
      weekKey = "christmas-2";
      sundayName = "The Second Sunday after Christmas";
      collectId = is1662 ? "circumcision" : "christmas-2";
    } else {
      weekKey = "christmas-1";
      sundayName = "The First Sunday after Christmas";
      collectId = "christmas-1";
    }
    // 1662 rubric after Circumcision: "The same Collect, Epistle, and Gospel shall serve
    // for every day after unto the Epiphany" (weekdays Jan 2–5 and 2nd Sunday after Christmas).
    if (is1662 && date.getMonth() === 0 && date.getDate() >= 2 && date.getDate() <= 5) {
      collectId = "circumcision";
    }
  } else if (date >= epiphany && date < septuagesima) {
    season = "epiphany";
    color = "green";
    const epiphanySunday = addDays(epiphany, (7 - epiphany.getDay()) % 7 || 7);
    // First Sunday after Epiphany is the Sunday following Jan 6 (or Jan 6 if Sunday? usually the Sunday after)
    const first = epiphany.getDay() === 0 ? addDays(epiphany, 7) : epiphanySunday;
    if (date < first) {
      weekKey = "epiphany-1";
      sundayName = "The Epiphany";
      collectId = "epiphany";
      color = "white";
    } else {
      const w = weeksBetween(first, date) + 1;
      const n = Math.min(6, Math.max(1, w));
      weekKey = `epiphany-${n}`;
      sundayName = n === 1 ? "The First Sunday after the Epiphany" : `The ${ordinal(n)} Sunday after the Epiphany`;
      collectId = weekKey;
    }
  } else if (date >= septuagesima && date < ash) {
    season = "pre-lent";
    color = "violet";
    const w = weeksBetween(septuagesima, date);
    if (w === 0) {
      weekKey = "septuagesima";
      sundayName = "Septuagesima";
      collectId = "septuagesima";
    } else if (w === 1) {
      weekKey = "sexagesima";
      sundayName = "Sexagesima";
      collectId = "sexagesima";
    } else {
      weekKey = "quinquagesima";
      sundayName = "Quinquagesima";
      collectId = "quinquagesima";
    }
  } else if (date >= ash && date < palm) {
    season = "lent";
    color = "violet";
    if (sameDay(date, ash) || (date > ash && weeksBetween(addDays(ash, -ash.getDay()), date) === 0 && date.getDay() !== 0)) {
      // Ash Wednesday through Saturday: still Quinquagesima week for daily office tables
      weekKey = "quinquagesima";
      sundayName = sameDay(date, ash) ? "Ash Wednesday" : "Quinquagesima";
      collectId = sameDay(date, ash) ? "ash-wednesday" : "quinquagesima";
    }
    const lent1 = addDays(easterForSeason, -42);
    if (date >= lent1) {
      const w = weeksBetween(lent1, date) + 1;
      const n = Math.min(5, Math.max(1, w));
      weekKey = `lent-${n}`;
      sundayName =
        n === 5 ? "The Fifth Sunday in Lent (Passion Sunday)" : `The ${ordinal(n)} Sunday in Lent`;
      collectId = weekKey;
      if (isSunday && n === 4) color = "rose";
    }
  } else if (date >= palm && date < easterForSeason) {
    season = "holy-week";
    weekKey = "holy-week";
    color = "violet";
    sundayName = "The Sunday next before Easter (Palm Sunday)";
    collectId = "palm-sunday";
    if (weekday === 1) {
      collectId = is1662 ? "palm-sunday" : "holy-monday";
      sundayName = "Monday before Easter";
    } else if (weekday === 2) {
      collectId = is1662 ? "palm-sunday" : "holy-tuesday";
      sundayName = "Tuesday before Easter";
    } else if (weekday === 3) {
      collectId = is1662 ? "palm-sunday" : "holy-wednesday";
      sundayName = "Wednesday before Easter";
    } else if (weekday === 5) {
      collectId = "good-friday";
      color = "black";
      sundayName = "Good Friday";
    } else if (weekday === 4) {
      collectId = is1662 ? "palm-sunday" : "maundy-thursday";
      color = "white";
      sundayName = "Maundy Thursday";
    } else if (weekday === 6) {
      collectId = "easter-even";
      sundayName = "Easter Even";
    }
  } else if (date >= easterForSeason && date < sundayAfterAscension) {
    season = "easter";
    color = "white";
    const w = weeksBetween(easterForSeason, date);
    if (w === 0) {
      weekKey = "easter";
      sundayName = "Easter Day";
      collectId = "easter";
      // The Table of Feasts names these two, and the 1928 Prayer Book gives each a Collect;
      // 1662 repeats Easter Day's Collect.
      if (weekday === 1) {
        sundayName = "Monday in Easter Week";
        collectId = is1662 ? "easter" : "easter-monday";
      } else if (weekday === 2) {
        sundayName = "Tuesday in Easter Week";
        collectId = is1662 ? "easter" : "easter-tuesday";
      }
    } else {
      const n = Math.min(5, w);
      weekKey = `easter-${n}`;
      sundayName = n === 1 ? "The First Sunday after Easter" : `The ${ordinal(n)} Sunday after Easter`;
      collectId = weekKey;
    }
  } else if (date >= sundayAfterAscension && date < pentecost) {
    season = "easter";
    color = "white";
    weekKey = "ascension-week";
    sundayName = "The Sunday after Ascension Day";
    collectId = "ascension-sunday";
  } else if (date >= pentecost && date < trinity) {
    season = "whitsun";
    color = "red";
    weekKey = "whitsun";
    sundayName = "Whitsunday";
    collectId = "whitsunday";
    if (weekday === 1) {
      sundayName = "Monday in Whitsun Week";
      collectId = is1662 ? "whitsunday" : "whit-monday";
    } else if (weekday === 2) {
      sundayName = "Tuesday in Whitsun Week";
      collectId = is1662 ? "whitsunday" : "whit-tuesday";
    }
  } else {
    season = "trinity";
    color = "green";
    const thisSunday = addDays(date, -weekday);
    const sundaysToAdvent = weeksBetween(thisSunday, nextAdvent);
    if (sundaysToAdvent <= 0) {
      weekKey = "next-before-advent";
      sundayName = "The Sunday next before Advent";
      collectId = "next-before-advent";
    } else if (sundaysToAdvent === 1) {
      weekKey = "next-before-advent";
      sundayName = "The Sunday next before Advent";
      collectId = "next-before-advent";
    } else if (sundaysToAdvent === 2) {
      weekKey = "2-before-advent";
      [sundayName, collectId] = sundayAfterTrinity(weeksBetween(trinity, thisSunday), weeksBetween(trinity, nextAdvent) - 1);
    } else if (sundaysToAdvent === 3) {
      weekKey = "3-before-advent";
      [sundayName, collectId] = sundayAfterTrinity(weeksBetween(trinity, thisSunday), weeksBetween(trinity, nextAdvent) - 1);
    } else {
      const w = weeksBetween(trinity, date);
      if (w === 0) {
        weekKey = "trinity";
        sundayName = "Trinity Sunday";
        collectId = "trinity";
        if (isSunday) color = "white";
      } else {
        const n = Math.min(24, Math.max(1, w));
        weekKey = `trinity-${n}`;
        sundayName = `The ${ordinal(n)} Sunday after Trinity`;
        collectId = weekKey;
      }
    }
  }

  // Ash Wednesday overrides collect
  if (sameDay(date, ash)) {
    collectId = "ash-wednesday";
    sundayName = "Ash Wednesday";
    color = "violet";
  }
  if (sameDay(date, ascension)) {
    collectId = "ascension";
    sundayName = "Ascension Day";
    color = "white";
  }

  const thanks = thanksgivingThursday(year);
  const isThanksgiving = !is1662 && sameDay(date, thanks);

  // The Tables of Precedence have already moved a Holy Day off any day that outranks it,
  // so whatever is kept today is the day itself, a Sunday not in the first table included.
  const observeHoly = holy !== null && !isThanksgiving;
  const independenceDay = !is1662 && date.getMonth() === 6 && date.getDate() === 4;

  // The 1928 Table of Fasts (BCP p. l) vs the 1662 Table of Vigils, Fasts, and Days of
  // Abstinence. Both include the Forty Days of Lent (excluding the six Sundays) and the
  // twelve Ember Days. 1662 additionally marks the three Rogation Days and the sixteen
  // Evens or Vigils as fasts, and exempts only Christmas Day (not Dec 26–Jan 6) from the
  // general Friday fast.
  const firstSundayInLent = addDays(ash, 4);
  const isEmberDay = emberDays(firstSundayInLent, pentecost, year).some((d) => sameDay(date, d));
  // The three Rogation Days are Days of Solemn Supplication (not fasts in 1928; fasts in 1662).
  const isRogationDay = [3, 2, 1].some((n) => sameDay(date, addDays(ascension, -n)));
  const inChristmastide =
    (date.getMonth() === 11 && date.getDate() >= 25) || (date.getMonth() === 0 && date.getDate() <= 6);

  const isFast = is1662
    ? sameDay(date, ash) ||
      collectId === "good-friday" ||
      ((season === "lent" || season === "holy-week") && !isSunday) ||
      isEmberDay ||
      isRogationDay ||
      isVigil1662(date, easterForSeason, ascension, pentecost) ||
      (weekday === 5 && !(date.getMonth() === 11 && date.getDate() === 25))
    : sameDay(date, ash) ||
      collectId === "good-friday" ||
      ((season === "lent" || season === "holy-week") && !isSunday) ||
      isEmberDay ||
      (weekday === 5 && !inChristmastide);

  const isProperDay =
    isSunday ||
    observeHoly ||
    sameDay(date, ash) ||
    sameDay(date, ascension) ||
    collectId === "good-friday" ||
    isThanksgiving;

  // --- the Collects to be said, in their order ---
  const lent1 = addDays(ash, 4);
  const goodFriday = addDays(easterForSeason, -2);
  const after = (a: Date, b: Date) => dayNumber(a) > dayNumber(b);
  const md = (date.getMonth() + 1) * 100 + date.getDate();

  // The Collects the rubrics order to be said after the Collect of the day. They are
  // kept apart as well, for a saint's proper collect that takes the place of the
  // Collect of the day and is followed by them all.
  const seasonalCollects: string[] = [];
  if (is1662) {
    // Advent I: "to be repeated every day, with the other Collects in Advent, until Christmas-Eve."
    if (season === "advent") seasonalCollects.push("advent-1");
    // Christmas Day (rubric under St. Stephen): "continually unto New-year's Eve" (Dec 26–31 only).
    if (md >= 1226 && md <= 1231) seasonalCollects.push("christmas");
    // Ash Wednesday: "every day in Lent after the Collect appointed for the Day" (through Easter Even).
    if (after(date, ash) && date < easterForSeason) seasonalCollects.push("ash-wednesday");
  } else {
    // "to be repeated every day, after the other Collects in Advent, until Christmas Day"
    if (season === "advent") seasonalCollects.push("advent-1");
    // "to be said daily throughout the Octave"
    if (md >= 1226 || md === 101) seasonalCollects.push("christmas");
    if (md >= 107 && md <= 113) seasonalCollects.push("epiphany");
    if (md >= 1102 && md <= 1108) seasonalCollects.push("all-saints");
    if (after(date, ascension) && dayNumber(date) <= dayNumber(ascension) + 7) seasonalCollects.push("ascension");
    // "every day in Lent, after the Collect appointed for the day, until Palm Sunday"
    if (after(date, ash) && date < palm) seasonalCollects.push("ash-wednesday");
    // "every day, after the Collect appointed for the day, until Good Friday"
    if (after(date, palm) && date < goodFriday) seasonalCollects.push("palm-sunday");
    // "daily throughout Easter Week", "daily throughout Whitsun Week"
    if (after(date, easterForSeason) && date < addDays(easterForSeason, 7)) seasonalCollects.push("easter");
    if (after(date, pentecost) && date < trinity) seasonalCollects.push("whitsunday");
  }

  const afterAshBeforeLent1 = after(date, ash) && date < lent1;
  const afterAscensionBeforeSunday = after(date, ascension) && date < sundayAfterAscension;

  let collects: string[];
  if (isThanksgiving) {
    collects = ["thanksgiving"];
  } else if (observeHoly && holy) {
    if (is1662) {
      // In 1662, a kept Red-Letter Holy Day reads its own Collect, followed by any
      // repeating seasonal collect (Advent I, Christmas Dec 26–31, or Ash Wednesday).
      collects = [holy.collectId];
    } else if (isSunday) {
      // "On these Holy Days the Collect, Epistle and Gospel for the Feast shall be used; but
      // on Sundays the Collect for the Feast shall be followed by the Collect for the Sunday."
      collects = holy.collectId === collectId ? [holy.collectId] : [holy.collectId, collectId];
    } else if (isEmberDay) {
      // On a weekday that is also an Ember Day, the Ember collect follows the feast's collect
      // in the place the week's Sunday collect would otherwise hold, whether or not a seasonal
      // collect is in force.
      collects = [holy.collectId, "ember"];
    } else {
      // Otherwise, in a season or octave that carries a repeating seasonal collect, a weekday
      // Holy Day keeps the week's Sunday collect before the seasonal collect when they differ
      // (excluding the days after Ash Wednesday and Ascension Day before the Sunday, and
      // Christmas I where it repeats Christmas Day's text).
      const weeklyFollows =
        seasonalCollects.length > 0 &&
        !afterAshBeforeLent1 &&
        !afterAscensionBeforeSunday &&
        collectId !== holy.collectId &&
        !seasonalCollects.includes(collectId) &&
        !(collectId === "christmas-1" && seasonalCollects.includes("christmas"));
      collects = weeklyFollows ? [holy.collectId, collectId] : [holy.collectId];
    }
  } else if (collectId === "good-friday") {
    collects = ["good-friday", "good-friday-2", "good-friday-3"];
  } else if (!is1662 && isEmberDay) {
    collects = ["ember"];
  } else if (!is1662 && isRogationDay) {
    collects = ["rogation"];
  } else if (independenceDay) {
    // Not in the Tables of Precedence, so a Sunday keeps its own Collect first.
    collects = isSunday ? [collectId, "independence"] : ["independence"];
  } else if (afterAshBeforeLent1) {
    // Ash Wednesday: "The same Collect, Epistle, and Gospel shall serve for every day
    // after, unto the next Sunday, except upon the Feast of St. Matthias."
    collects = ["ash-wednesday"];
  } else if (afterAscensionBeforeSunday) {
    // Ascension Day: the same, "except upon the Feast of St. Philip and St. James."
    collects = ["ascension"];
  } else {
    collects = [collectId];
  }

  for (const id of seasonalCollects) {
    const same = id === "christmas" && collects.includes("christmas-1"); // one text, two titles
    if (!same && !collects.includes(id)) collects.push(id);
  }

  const independenceWeekday = independenceDay && !isSunday && !observeHoly;
  const isWhitsunEve = sameDay(date, addDays(pentecost, -1));

  // Liturgical color precedence (see docs/liturgical-questions.md item 31):
  // 1. Thanksgiving Day (1928) -> white
  // 2. Kept Red-Letter Holy Day -> holy.color
  // 3. Good Friday -> black
  // 4. Maundy Thursday -> white
  // 5. Weekday Independence Day (1928) -> white (Sunday July 4 keeps Trinity green)
  // 6. Non-Whitsun Ember Days & Rogation Days -> violet (Whitsun Ember Days stay red)
  // 7. 1928 Octaves: Epiphany (Jan 6–13) -> white; All Saints weekdays (Nov 2–8) -> white
  // 8. 1662 Whitsun Eve (fasting Vigil) -> violet
  // 9. Seasonal base (incl. Gaudete & Laetare Sundays rose, Trinity Sunday white)
  const dayColor: LiturgicalDay["color"] = isThanksgiving
    ? "white"
    : observeHoly && holy
      ? holy.color
      : collectId === "good-friday"
        ? "black"
        : season === "holy-week" && weekday === 4
          ? "white"
          : independenceDay && !isSunday
            ? "white"
            : (isEmberDay && season !== "whitsun") || isRogationDay
              ? "violet"
              : !is1662 && md >= 106 && md <= 113
                ? "white"
                : !is1662 && md >= 1102 && md <= 1108 && !isSunday
                  ? "white"
                  : is1662 && isWhitsunEve
                    ? "violet"
                    : color;

  return {
    date: isoDate(date),
    weekday,
    weekdayKey,
    season,
    weekKey,
    sundayName: isThanksgiving
      ? "Thanksgiving Day"
      : observeHoly && holy
        ? holy.name
        : independenceWeekday
          ? "Independence Day"
          : sundayName,
    holyDay: observeHoly && holy ? { id: holy.id, name: holy.name, month: holy.month, day: holy.day, transferred } : null,
    saint: observeHoly && holy?.memorial ? { name: holy.name, memorial: holy.memorial } : null,
    collectId: isThanksgiving ? "thanksgiving" : observeHoly && holy ? holy.collectId : collectId,
    collects,
    seasonalCollects,
    color: dayColor,
    isFast,
    isEmberDay,
    isRogationDay,
    isSunday,
    isProperDay,
  };
}

// --- The Evening Service of the day before ---

/**
 * Besides All Sundays and the red-letter Holy Days, the Table of Feasts names
 * "The Ascension", and "Monday and Tuesday in Easter Week" and "in Whitsun Week".
 */
const FEASTS_BY_COLLECT = new Set(["ascension", "easter-monday", "easter-tuesday", "whit-monday", "whit-tuesday"]);

/** A day the Table of Feasts names. */
export function isFeast(day: LiturgicalDay): boolean {
  return day.isSunday || day.holyDay !== null || FEASTS_BY_COLLECT.has(day.collectId);
}

/**
 * Which of two days gives way at the Evening Service between them. The first Table of
 * Precedence decides, its Sundays before its weekdays; then the Holy Days, which the
 * Prayer Book keeps before an ordinary Sunday ("on Sundays the Collect for the Feast
 * shall be followed by the Collect for the Sunday"); then the Sundays.
 */
function dignity(date: Date, day: LiturgicalDay, prayerBook: PrayerBookId = "1928"): number {
  if (day.holyDay?.id === "christmas" || day.holyDay?.id === "epiphany" || day.collectId === "ascension") return 6;
  if (day.isSunday && (day.collectId === "easter" || day.collectId === "whitsunday" || day.collectId === "trinity")) return 6;
  if (prayerBook === "1662") {
    if (daysWithPrecedence(date.getFullYear()).has(dayNumber(date)) && day.isSunday) return 5;
    const dFromE = daysFromEaster(date);
    if (dFromE === -46 || (dFromE >= -6 && dFromE <= 2) || dFromE === 50 || dFromE === 51) return 4;
  } else if (daysWithPrecedence(date.getFullYear()).has(dayNumber(date))) {
    return day.isSunday ? 5 : 4;
  }
  if (day.holyDay) return 3;
  if (day.isSunday) return 2;
  return 1;
}

/**
 * The day whose Collects are said at Evening Prayer on `input`, when that is not the
 * day itself: any Sunday, Ascension Day, or kept Red-Letter Holy Day of greater
 * dignity than today. Fast days (Ash Wednesday, Good Friday) and feasts omitted or
 * yielded in the chosen Prayer Book are excluded.
 */
export function eveOf(input: Date, prayerBook: PrayerBookId = "1928"): LiturgicalDay | null {
  const date = startOfDay(input);
  const morrow = addDays(date, 1);
  const tomorrow = liturgicalDay(morrow, prayerBook);
  if (!isFeast(tomorrow)) return null;
  return dignity(morrow, tomorrow, prayerBook) > dignity(date, liturgicalDay(date, prayerBook), prayerBook)
    ? tomorrow
    : null;
}

const FIXED_EVE_TITLES: Record<string, string> = {
  christmas: "Christmas Eve",
  circumcision: "Eve of the Circumcision",
  epiphany: "Epiphany Eve",
  paul: "Eve of St. Paul",
  purification: "Eve of the Purification",
  matthias: "Eve of St. Matthias",
  annunciation: "Eve of the Annunciation",
  mark: "Eve of St. Mark",
  "philip-james": "Eve of St. Philip and St. James",
  barnabas: "Eve of St. Barnabas",
  baptist: "Eve of St. John Baptist",
  peter: "Eve of St. Peter",
  james: "Eve of St. James",
  transfiguration: "Eve of the Transfiguration",
  bartholomew: "Eve of St. Bartholomew",
  matthew: "Eve of St. Matthew",
  michael: "Eve of St. Michael and All Angels",
  luke: "Eve of St. Luke",
  "simon-jude": "Eve of St. Simon and St. Jude",
  "all-saints": "Eve of All Saints",
  andrew: "Eve of St. Andrew",
  thomas: "Eve of St. Thomas",
};

const MOVABLE_EVE_TITLES: Record<string, string> = {
  easter: "Easter Eve",
  ascension: "Ascension Eve",
  whitsunday: "Whitsun Eve",
  trinity: "Trinity Eve",
};

/**
 * Canonical BCP Eve title for Principal Feasts and Red-Letter Holy Days, or `null`
 * for ordinary Sundays (and on Easter Even when the day itself is already titled
 * "Easter Even").
 */
export function eveTitle(eve: LiturgicalDay | null, day?: LiturgicalDay): string | null {
  if (!eve) return null;
  if (eve.holyDay) return FIXED_EVE_TITLES[eve.holyDay.id] ?? null;
  if (eve.collectId === "easter" && day?.collectId === "easter-even") return null;
  return MOVABLE_EVE_TITLES[eve.collectId] ?? null;
}

/**
 * The Collects of the day as said at one office: the day's own, except at Evening
 * Prayer on the eve of a greater Feast, which has the Feast's. An ordinary Sunday
 * giving way to a non-Principal Holy Day keeps its Collect after the Feast's (and
 * before any repeating seasonal collect), and a Saturday non-Principal Holy Day
 * likewise commemorates tomorrow's ordinary Sunday before any seasonal collect.
 */
export function officeCollects(
  input: Date,
  office: OfficeId,
  prayerBook: PrayerBookId = "1928",
): { collects: string[]; eve: LiturgicalDay | null } {
  const date = startOfDay(input);
  const morrow = addDays(date, 1);
  const day = liturgicalDay(date, prayerBook);
  const eve = office === "ep" ? eveOf(date, prayerBook) : null;
  if (!eve) {
    if (office === "ep" && dignity(date, day, prayerBook) === 3) {
      const tomorrow = liturgicalDay(morrow, prayerBook);
      if (tomorrow.isSunday && dignity(morrow, tomorrow, prayerBook) === 2) {
        const sunId = tomorrow.collectId;
        const already =
          day.collects.includes(sunId) ||
          (sunId === "christmas-1" && day.collects.includes("christmas"));
        if (!already) {
          const collects = [...day.collects];
          const seasonalAt = collects.findIndex((id) => day.seasonalCollects.includes(id));
          if (seasonalAt >= 0) collects.splice(seasonalAt, 0, sunId);
          else collects.push(sunId);
          return { collects, eve: null };
        }
      }
    }
    return { collects: day.collects, eve: null };
  }
  // Independence Day is not in the Table of Feasts, so its Collect waits for the day.
  const collects = eve.collects.filter((id) => id !== "independence");
  const ordinarySunday = dignity(date, day, prayerBook) === 2;
  if (
    ordinarySunday &&
    eve.holyDay &&
    dignity(morrow, eve, prayerBook) < 6 &&
    !collects.includes(day.collectId) &&
    !(day.collectId === "christmas-1" && collects.includes("christmas"))
  ) {
    const seasonalAt = collects.findIndex((id) => eve.seasonalCollects.includes(id));
    if (seasonalAt >= 0) collects.splice(seasonalAt, 0, day.collectId);
    else collects.push(day.collectId);
  }
  return { collects, eve };
}

function ordinal(n: number): string {
  const names = [
    "", "First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth",
    "Ninth", "Tenth", "Eleventh", "Twelfth", "Thirteenth", "Fourteenth", "Fifteenth",
    "Sixteenth", "Seventeenth", "Eighteenth", "Nineteenth", "Twentieth",
    "Twenty-first", "Twenty-second", "Twenty-third", "Twenty-fourth", "Twenty-fifth", "Twenty-sixth",
  ];
  return names[n] ?? `${n}th`;
}

export function longDate(d: Date): string {
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
