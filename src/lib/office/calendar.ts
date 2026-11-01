import { addDays, isoDate, startOfDay } from "../utils.ts";
import type { LiturgicalDay, Season } from "./types";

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

function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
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

function dayNumber(d: Date): number {
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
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

export function liturgicalDay(input: Date): LiturgicalDay {
  const date = startOfDay(input);
  const year = date.getFullYear();
  const easter = easterSunday(year);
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

  const holy = HOLY_DAYS.find((h) => h.month === date.getMonth() + 1 && h.day === date.getDate()) ?? null;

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
    color = n === 3 ? "rose" : "violet";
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
      collectId = "christmas-2";
    } else {
      weekKey = "christmas-1";
      sundayName = "The First Sunday after Christmas";
      collectId = "christmas-1";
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
    }
  } else if (date >= palm && date < easterForSeason) {
    season = "holy-week";
    weekKey = "holy-week";
    color = "violet";
    sundayName = "The Sunday next before Easter (Palm Sunday)";
    collectId = "palm-sunday";
    if (weekday === 5) {
      collectId = "good-friday";
      color = "black";
      sundayName = "Good Friday";
    } else if (weekday === 4) {
      collectId = "maundy-thursday";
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
    if (sameDay(date, ascension)) {
      sundayName = "Ascension Day";
      collectId = "ascension";
    }
  } else if (date >= pentecost && date < trinity) {
    season = "whitsun";
    color = "red";
    weekKey = "whitsun";
    sundayName = "Whitsunday";
    collectId = "whitsunday";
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
        color = "white";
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
  const isThanksgiving = sameDay(date, thanks);

  // Ash Wednesday, Good Friday, Easter, Ascension, and Whitsunday keep their own collect.
  // Every other fixed feast, including one that falls on a Sunday, is the day itself.
  const greaterDay =
    sameDay(date, ash) ||
    sameDay(date, easter) ||
    sameDay(date, ascension) ||
    sameDay(date, pentecost) ||
    collectId === "good-friday" ||
    isThanksgiving;
  const observeHoly = holy !== null && !greaterDay;

  // The 1928 Table of Fasts (BCP p. l). Ash Wednesday and Good Friday are the
  // two Fasts proper. Then the other days of fasting: "The Forty Days of Lent"
  // — which do not count the six Sundays, and which run through Holy Week to
  // Easter Even — the Ember Days, and "All the Fridays in the Year, except
  // Christmas Day, and The Epiphany, or any Friday which may intervene between
  // these Feasts."
  //
  // Two things the previous reading got wrong: Advent carries no fast of its
  // own in the American book (its Fridays are fasts only under the general
  // Friday rule), and the one exception to that Friday rule is Christmastide,
  // not Eastertide — a Friday between Christmas and the Epiphany is not a
  // fast, but every Friday after Easter is.
  const firstSundayInLent = addDays(ash, 4);
  const isEmberDay = emberDays(firstSundayInLent, pentecost, year).some((d) => sameDay(date, d));
  // The three Rogation Days are Days of Solemn Supplication, not fasts.
  const isRogationDay = [3, 2, 1].some((n) => sameDay(date, addDays(ascension, -n)));
  const inChristmastide =
    (date.getMonth() === 11 && date.getDate() >= 25) || (date.getMonth() === 0 && date.getDate() <= 6);

  const isFast =
    sameDay(date, ash) ||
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
        : sundayName,
    holyDay: observeHoly && holy ? { id: holy.id, name: holy.name, month: holy.month, day: holy.day } : null,
    saint: observeHoly && holy?.memorial ? { name: holy.name, memorial: holy.memorial } : null,
    collectId: isThanksgiving ? "thanksgiving" : observeHoly && holy ? holy.collectId : collectId,
    color: isThanksgiving ? "white" : observeHoly && holy ? holy.color : color,
    isFast,
    isEmberDay,
    isRogationDay,
    isSunday,
    isProperDay,
  };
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
