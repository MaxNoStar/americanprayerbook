import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays } from "../utils.ts";
import {
  adventSunday,
  easterSunday,
  eveOf,
  eveTitle,
  HOLY_DAYS,
  liturgicalDay,
  longDate,
  officeCollects,
} from "./calendar.ts";
import type { PrayerBookId } from "./types.ts";
import { saintMemorialCollect } from "../../data/collects.ts";
import { DEVOTIONAL_KALENDAR, devotionalOn } from "../../data/sanctorale.ts";

function isoOf(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function day(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return liturgicalDay(new Date(y!, m! - 1, d));
}

test("Lent Sundays after the spring clock change keep their week numbers", () => {
  const expected: Record<string, string> = {
    "2024-03-17": "lent-5",
    "2025-03-16": "lent-2",
    "2025-03-23": "lent-3",
    "2025-03-30": "lent-4",
    "2025-04-06": "lent-5",
    "2026-03-15": "lent-4",
    "2026-03-22": "lent-5",
    "2028-03-19": "lent-3",
    "2028-03-26": "lent-4",
    "2028-04-02": "lent-5",
    "2029-03-18": "lent-5",
    "2030-03-17": "lent-2",
    "2030-03-24": "lent-3",
    "2030-03-31": "lent-4",
    "2030-04-07": "lent-5",
    "2031-03-16": "lent-3",
    "2031-03-23": "lent-4",
    "2031-03-30": "lent-5",
    "2033-03-20": "lent-3",
    "2033-03-27": "lent-4",
    "2033-04-03": "lent-5",
    "2034-03-19": "lent-4",
    "2034-03-26": "lent-5",
    "2036-03-16": "lent-3",
    "2036-03-23": "lent-4",
    "2036-03-30": "lent-5",
  };
  for (const [iso, weekKey] of Object.entries(expected)) {
    assert.equal(day(iso).weekKey, weekKey, iso);
  }
});

test("Quadragesima through Lent 5 are consecutive Sundays, 2024–2060", () => {
  for (let year = 2024; year <= 2060; year++) {
    const lent1 = addDays(easterSunday(year), -42);
    assert.equal(lent1.getDay(), 0, `${year} Quadragesima is not a Sunday`);
    for (let n = 1; n <= 5; n++) {
      const sunday = addDays(lent1, (n - 1) * 7);
      assert.equal(sunday.getDay(), 0, `${year} Lent ${n} is not a Sunday`);
      const cal = liturgicalDay(sunday);
      assert.equal(cal.weekKey, `lent-${n}`, `${year} Lent ${n} ${sunday.toDateString()}`);
    }
  }
});

test("Advent Sunday is 27 November when Christmas Day is a Sunday", () => {
  for (const year of [2022, 2033, 2039, 2044, 2050]) {
    const a = adventSunday(year);
    assert.equal(a.getDay(), 0, String(year));
    assert.equal(a.getMonth(), 10, String(year));
    assert.equal(a.getDate(), 27, String(year));
  }
  const a = adventSunday(2033);
  assert.equal(a.getFullYear(), 2033);
  assert.equal(a.getMonth(), 10);
  assert.equal(a.getDate(), 27);
  assert.equal(day("2033-11-27").weekKey, "advent-1");
});

test("Advent Sunday falls 27 November–3 December, with four Sundays before Christmas, 2020–2100", () => {
  for (let year = 2020; year <= 2100; year++) {
    const a = adventSunday(year);
    assert.equal(a.getDay(), 0, `${year} Advent is not a Sunday`);
    const md = (a.getMonth() + 1) * 100 + a.getDate();
    assert.ok(md >= 1127 && md <= 1203, `${year} Advent ${a.toDateString()} is outside 27 Nov–3 Dec`);
    let sundays = 0;
    for (let d = new Date(a); d.getFullYear() === year && (d.getMonth() < 11 || d.getDate() <= 24); d = addDays(d, 7)) {
      sundays += 1;
    }
    assert.equal(sundays, 4, `${year} has ${sundays} Advent Sundays before Christmas`);
  }
});

test("a saint’s feast uses that saint’s proper collect as the collect of the day, even on Sunday", () => {
  const luke = day("2026-10-18");
  assert.equal(luke.weekday, 0);
  assert.equal(luke.holyDay?.id, "luke");
  assert.equal(luke.collectId, "luke");
  assert.equal(luke.collectId, luke.holyDay?.id);
  assert.match(luke.sundayName, /Luke/);

  const andrew = day("2026-11-30");
  assert.equal(andrew.weekday, 1);
  assert.equal(andrew.collectId, "andrew");
  assert.equal(andrew.holyDay?.id, "andrew");
  assert.equal(andrew.collectId, andrew.holyDay?.id);

  const ordinary = day("2026-10-13");
  assert.equal(ordinary.holyDay, null);
  assert.equal(ordinary.saint, null);
  assert.notEqual(ordinary.collectId, "luke");
});

test("the common saint collect is only a name to insert, not the feast’s own collect", () => {
  const paul = day("2026-01-25");
  assert.equal(paul.collectId, "paul");
  assert.equal(paul.saint?.memorial, "Saint Paul");
  assert.match(saintMemorialCollect(paul.saint!.memorial), /thy servant Saint Paul/);
  assert.doesNotMatch(saintMemorialCollect(paul.saint!.memorial), /Saint——|Saint_____/);

  const pair = day("2026-05-01");
  assert.equal(pair.collectId, "philip-james");
  assert.equal(pair.saint?.memorial, "Saint Philip and Saint James");
  assert.match(saintMemorialCollect(pair.saint!.memorial), /thy servants Saint Philip and Saint James/);

  const innocents = day("2026-12-28");
  assert.equal(innocents.collectId, "innocents");
  assert.match(saintMemorialCollect(innocents.saint!.memorial), /thy servants the Holy Innocents/);

  assert.equal(day("2026-01-02").saint, null);
  assert.equal(day("2026-12-25").holyDay?.id, "christmas");
  assert.equal(day("2026-12-25").collectId, "christmas");
  assert.equal(day("2026-12-25").saint, null);
  assert.equal(day("2026-09-29").holyDay?.id, "michael");
  assert.equal(day("2026-09-29").collectId, "michael");
  assert.equal(day("2026-09-29").saint, null);
  assert.equal(day("2026-11-01").holyDay?.id, "all-saints");
  assert.equal(day("2026-11-01").collectId, "all-saints");
  assert.equal(day("2026-11-01").saint, null);
});

test("the devotional kalendar names one commemoration a day and does not replace a red-letter saint", () => {
  const keys = DEVOTIONAL_KALENDAR.map((d) => `${d.month}-${d.day}`);
  assert.equal(new Set(keys).size, keys.length);

  assert.equal(devotionalOn(10, 18), null);
  assert.equal(devotionalOn(12, 25), null);
  assert.equal(devotionalOn(11, 1), null);
  assert.equal(devotionalOn(6, 29), null);
  assert.equal(devotionalOn(1, 25)?.name, "Gregory the Theologian");
  assert.equal(devotionalOn(2, 24)?.memorial, "Saint John Baptist");
  assert.equal(devotionalOn(10, 13)?.memorial, "Saint Edward the Confessor");
  assert.equal(devotionalOn(2, 18)?.memorial, "Martin Luther");
  assert.equal(devotionalOn(5, 27)?.name, "Bede the Venerable, and John Calvin");
  assert.match(devotionalOn(3, 21)?.memorial ?? "", /Thomas Cranmer/);
  assert.match(devotionalOn(10, 16)?.memorial ?? "", /Latimer/);
  assert.equal(devotionalOn(1, 2)?.memorial, "Saint Seraphim of Sarov");
  assert.equal(devotionalOn(3, 5)?.memorial, "Saint Mark of Athens");
  assert.equal(devotionalOn(10, 24)?.memorial, "Saint Raphael the Archangel");
  assert.equal(devotionalOn(3, 24)?.memorial, "Saint Gabriel the Archangel");
  assert.equal(devotionalOn(7, 28)?.memorial, "Saint Uriel the Archangel");
  assert.equal(devotionalOn(3, 25), null);
  assert.match(saintMemorialCollect("Saint Raphael the Archangel"), /thy servant Saint Raphael the Archangel/);

  const cranmer = devotionalOn(3, 21)!;
  assert.match(saintMemorialCollect(cranmer.memorial, cranmer.plural), /thy servants Saint Benedict and Thomas Cranmer/);
  const forty = devotionalOn(3, 9)!;
  assert.match(saintMemorialCollect(forty.memorial, forty.plural), /thy servants the Forty Martyrs/);
  const lucian = devotionalOn(1, 8)!;
  assert.match(saintMemorialCollect(lucian.memorial, lucian.plural), /thy servant Saint Lucian/);
  assert.doesNotMatch(saintMemorialCollect(lucian.memorial, lucian.plural), /thy servants/);
});

test("November belongs to Trinity, never to Epiphany", () => {
  // The liturgical year is derived from the Advent Sunday that began it. Reading
  // it off the civil month instead put every November day before Advent into
  // Epiphany, so the office served Epiphany lessons for a month each year.
  for (let year = 2024; year <= 2040; year += 1) {
    const advent = adventSunday(year);
    for (let d = new Date(year, 10, 1); d < advent; d = addDays(d, 1)) {
      const got = liturgicalDay(d);
      assert.equal(
        got.season,
        "trinity",
        `${isoOf(d)} should be in Trinity, got ${got.season} (${got.weekKey})`,
      );
    }
  }
});

test("the Sundays next before Advent are reachable", () => {
  // lectionary-1928.json ships tables for these three keys; before the fix
  // nothing could ever select them.
  assert.equal(day("2026-11-08").weekKey, "3-before-advent");
  assert.equal(day("2026-11-15").weekKey, "2-before-advent");
  assert.equal(day("2026-11-22").weekKey, "next-before-advent");
  assert.equal(day("2026-11-22").sundayName, "The Sunday next before Advent");
  assert.equal(day("2026-11-29").season, "advent");
  assert.equal(day("2026-11-29").weekKey, "advent-1");

  // A late Advent year, where the bug also reached into December.
  assert.equal(day("2028-12-01").season, "trinity");
  assert.equal(day("2028-12-03").season, "advent");
});

test("every Sunday from Trinity to Advent gets a distinct, ordered week", () => {
  // Walk a whole year's Sundays and assert the Trinity count never goes
  // backwards before handing off to the pre-Advent keys.
  const seen: string[] = [];
  const advent = adventSunday(2026);
  for (let d = addDays(easterSunday(2026), 56); d < advent; d = addDays(d, 7)) {
    seen.push(liturgicalDay(d).weekKey);
  }
  assert.equal(seen[0], "trinity");
  assert.deepEqual(seen.slice(-3), ["3-before-advent", "2-before-advent", "next-before-advent"]);
  assert.equal(new Set(seen).size, seen.length, `weeks repeat: ${seen.join(", ")}`);
});

test("dates read as American, not British", () => {
  // An American daily office rendering "Saturday, 31 October 2026" was simply
  // the wrong locale.
  assert.equal(longDate(new Date(2026, 9, 31)), "Saturday, October 31, 2026");
  assert.equal(longDate(new Date(2027, 0, 6)), "Wednesday, January 6, 2027");
});

test("the Sundays after Trinity follow the rubric for the end of the season", () => {
  // "If in any year there be twenty-six Sundays after Trinity, the service for the
  // Sixth Sunday after the Epiphany shall be used on the Twenty-fifth Sunday. If there
  // be twenty-seven, the service for the Sixth Sunday after the Epiphany shall be used
  // on the Twenty-sixth, and the service for the Fifth Sunday after the Epiphany on
  // the Twenty-fifth. If there be fewer than twenty-five Sundays, the overplus shall
  // be omitted."
  const collectOf = (iso: string) => day(iso).collectId;

  // 2026 has exactly twenty-five, so no Epiphany Sunday is wanted at all.
  assert.equal(collectOf("2026-11-08"), "trinity-23");
  assert.equal(day("2026-11-08").sundayName, "The Twenty-third Sunday after Trinity");
  assert.equal(collectOf("2026-11-10"), "trinity-23", "and through its week");
  assert.equal(collectOf("2026-11-15"), "trinity-24");
  assert.equal(collectOf("2026-11-22"), "next-before-advent");

  // 2027 has twenty-six.
  assert.equal(collectOf("2027-11-07"), "trinity-24");
  assert.equal(collectOf("2027-11-14"), "epiphany-6");
  assert.equal(day("2027-11-14").sundayName, "The Twenty-fifth Sunday after Trinity");
  assert.equal(collectOf("2027-11-21"), "next-before-advent");

  // 2035 has twenty-seven.
  assert.equal(collectOf("2035-11-04"), "trinity-24");
  assert.equal(collectOf("2035-11-11"), "epiphany-5");
  assert.equal(collectOf("2035-11-18"), "epiphany-6");
  assert.equal(day("2035-11-18").sundayName, "The Twenty-sixth Sunday after Trinity");
  assert.equal(collectOf("2035-11-25"), "next-before-advent");

  // 2038 has twenty-two: the overplus is omitted.
  assert.equal(collectOf("2038-11-07"), "trinity-20");
  assert.equal(collectOf("2038-11-14"), "trinity-21");
  assert.equal(collectOf("2038-11-21"), "next-before-advent");
});

test("every year's Sundays after Trinity run in order, for twenty years", () => {
  for (let year = 2021; year <= 2040; year++) {
    const trinity = addDays(easterSunday(year), 56);
    const advent = adventSunday(year);
    const collects: string[] = [];
    for (let d = addDays(trinity, 7); d < advent; d = addDays(d, 7)) {
      const cal = liturgicalDay(d);
      // A Holy Day on the Sunday takes its own collect; count by the week instead.
      const midweek = liturgicalDay(addDays(d, cal.holyDay ? 1 : 0));
      collects.push(midweek.holyDay ? cal.collectId : midweek.collectId);
    }
    const total = collects.length;
    const expected = Array.from({ length: Math.min(total - 1, 24) }, (_, i) => `trinity-${i + 1}`);
    if (total === 26) expected.push("epiphany-6");
    if (total === 27) expected.push("epiphany-5", "epiphany-6");
    expected.push("next-before-advent");
    assert.ok(total >= 22 && total <= 27, `${year} has ${total} Sundays after Trinity`);
    const ignoringFeasts = collects.map((c, i) => (c.startsWith("trinity-") || c.startsWith("epiphany-") || c === "next-before-advent" ? c : expected[i]));
    assert.deepEqual(ignoringFeasts, expected, `${year} (${total} Sundays)`);
  }
});

test("the Second Sunday after Christmas Day has its own name and collect", () => {
  // The Prayer Book gives it a collect, "ALMIGHTY God, who hast poured upon us the
  // new light of thine incarnate Word". Christmas 2026 is a Friday, so the First
  // Sunday is St. John's Day and the Second is January 3.
  assert.equal(day("2027-01-03").sundayName, "The Second Sunday after Christmas");
  assert.equal(day("2027-01-03").collectId, "christmas-2");
  assert.equal(day("2027-01-04").collectId, "christmas-2", "and through to the Epiphany");
  assert.equal(day("2027-01-05").collectId, "christmas-2");
  assert.equal(day("2027-01-06").collectId, "epiphany");

  // Between the two Sundays it is still the First's.
  assert.equal(day("2026-12-29").sundayName, "The First Sunday after Christmas");
  assert.equal(day("2026-12-29").collectId, "christmas-1");
  assert.equal(day("2027-01-02").collectId, "christmas-1");

  // January 2 is the earliest it can be, January 5 the latest.
  assert.equal(day("2022-01-02").collectId, "christmas-2");
  assert.equal(day("2020-01-05").collectId, "christmas-2");

  // In a year whose next Sunday is the Epiphany or later, there is none.
  for (let year = 2021; year <= 2040; year++) {
    const sundays = [2, 3, 4, 5]
      .map((n) => new Date(year, 0, n))
      .filter((d) => d.getDay() === 0);
    for (const d of [1, 2, 3, 4, 5].map((n) => new Date(year, 0, n))) {
      const cal = liturgicalDay(d);
      if (cal.holyDay) continue;
      const hasPassedIt = sundays.some((s) => s <= d);
      assert.equal(cal.collectId, hasPassedIt ? "christmas-2" : "christmas-1", d.toDateString());
    }
  }
});

// --- The Tables of Precedence (BCP p. li) ---
//
//   The following Holy Days have precedence of any other Sunday or Holy Day: The Sundays
//   in Advent. Christmas Day. The Epiphany. Septuagesima Sunday. Sexagesima Sunday.
//   Quinquagesima Sunday. Ash Wednesday. The Sundays in Lent. All the days of Holy Week.
//   Easter Day, and the seven following days. Rogation Sunday. The Ascension Day, and the
//   Sunday after Ascension Day. Whitsunday, and the six following days. Trinity Sunday.
//
//   If any other Holy Day fall on any day noted in the preceding Table, the observance of
//   such Holy Day shall be transferred to the first convenient open day.

function kept(iso: string): string {
  const d = day(iso);
  return d.holyDay ? `${d.holyDay.id}${d.holyDay.transferred ? " (transferred)" : ""}` : d.sundayName;
}

test("a Holy Day gives way to a day in the first Table of Precedence, and is kept on the next open day", () => {
  // St. Andrew on Advent Sunday; St. Thomas on the Fourth Sunday in Advent.
  assert.equal(kept("2025-11-30"), "The First Sunday in Advent");
  assert.equal(kept("2025-12-01"), "andrew (transferred)");
  assert.equal(kept("2025-12-21"), "The Fourth Sunday in Advent");
  assert.equal(kept("2025-12-22"), "thomas (transferred)");
  // The Purification on Septuagesima.
  assert.equal(kept("2042-02-02"), "Septuagesima");
  assert.equal(kept("2042-02-03"), "purification (transferred)");
  // St. Matthias on Ash Wednesday.
  assert.equal(kept("1993-02-24"), "Ash Wednesday");
  assert.equal(kept("1993-02-25"), "matthias (transferred)");
  // The Annunciation on Maundy Thursday waits out Holy Week, Easter Week and Low Sunday.
  assert.equal(kept("2027-03-25"), "Maundy Thursday");
  assert.equal(kept("2027-04-04"), "The First Sunday after Easter");
  assert.equal(kept("2027-04-05"), "annunciation (transferred)");
  // St. Barnabas in Whitsun Week waits for the Monday after Trinity Sunday.
  assert.equal(kept("2025-06-11"), "Whitsunday");
  assert.equal(kept("2025-06-15"), "Trinity Sunday");
  assert.equal(kept("2025-06-16"), "barnabas (transferred)");
});

test("two Holy Days displaced together are kept in the order of their dates", () => {
  // Easter on April 25: St. Mark is Easter Day, and SS. Philip and James the Saturday after.
  assert.equal(kept("2038-04-25"), "Easter Day");
  assert.equal(kept("2038-05-01"), "Easter Day");
  assert.equal(kept("2038-05-03"), "mark (transferred)");
  assert.equal(kept("2038-05-04"), "philip-james (transferred)");
});

test("no Holy Day is ever kept on a day in the first Table, or lost, in two centuries", () => {
  for (let year = 1900; year < 2100; year++) {
    const seen = new Map<string, number>();
    for (let d = new Date(year, 0, 1); d.getFullYear() === year; d = addDays(d, 1)) {
      const day = liturgicalDay(d);
      if (!day.holyDay) continue;
      seen.set(day.holyDay.id, (seen.get(day.holyDay.id) ?? 0) + 1);
      if (!day.holyDay.transferred) continue;
      // A transferred feast never lands on a Sunday or in Lent's own greater days.
      assert.notEqual(day.weekday, 0, `${day.date} ${day.holyDay.id}`);
    }
    assert.equal(seen.size, HOLY_DAYS.length, `${year}: every Holy Day is kept`);
    for (const [id, n] of seen) assert.equal(n, 1, `${year}: ${id} is kept once`);
  }
});

test("a Holy Day on a Sunday outside that Table is kept, and the Sunday's Collect follows", () => {
  // "On these Holy Days the Collect, Epistle and Gospel for the Feast shall be used; but
  // on Sundays the Collect for the Feast shall be followed by the Collect for the Sunday."
  const allSaints = day("2026-11-01");
  assert.equal(allSaints.sundayName, "All Saints' Day");
  assert.deepEqual(allSaints.collects, ["all-saints", "trinity-22"]);
  const stJohn = day("2026-12-27");
  assert.equal(stJohn.holyDay?.id, "john");
  assert.deepEqual(stJohn.collects, ["john", "christmas-1"]);
});

// --- The Collects the rubrics add to the Collect of the day (Propers) ---

function collects(iso: string): string[] {
  return day(iso).collects;
}

test("Advent: the first Collect is repeated every day until Christmas Day", () => {
  // "This Collect is to be repeated every day, after the other Collects in Advent, until Christmas Day."
  assert.deepEqual(collects("2026-12-02"), ["advent-1"]);
  assert.deepEqual(collects("2026-12-09"), ["advent-2", "advent-1"]);
  assert.deepEqual(collects("2025-12-01"), ["andrew", "advent-1"]);
  assert.deepEqual(collects("2026-11-30"), ["andrew", "advent-1"]);
  // St. Thomas in Advent IV and III keeps the weekly collect before Advent I.
  assert.deepEqual(collects("2026-12-21"), ["thomas", "advent-4", "advent-1"]);
  assert.deepEqual(collects("2025-12-22"), ["thomas", "advent-4", "advent-1"]);
  assert.deepEqual(collects("2028-12-21"), ["thomas", "advent-3", "advent-1"]);
  assert.deepEqual(collects("2026-12-24"), ["advent-4", "advent-1"]);
  assert.deepEqual(collects("2026-12-25"), ["christmas"]);
});

test("the Collects of Christmas, the Epiphany and All Saints are said through their Octaves", () => {
  // "This Collect is to be said daily throughout the Octave."
  assert.deepEqual(collects("2026-12-26"), ["stephen", "christmas"]);
  assert.deepEqual(collects("2026-12-30"), ["christmas-1"]); // the same Collect as Christmas Day's
  assert.deepEqual(collects("2027-01-01"), ["circumcision", "christmas"]);
  assert.deepEqual(collects("2027-01-03"), ["christmas-2"]);
  assert.deepEqual(collects("2027-01-08"), ["epiphany"]);
  assert.deepEqual(collects("2027-01-10"), ["epiphany-1", "epiphany"]);
  assert.deepEqual(collects("2027-01-13"), ["epiphany-1", "epiphany"]);
  assert.deepEqual(collects("2027-01-14"), ["epiphany-1"]);
  assert.deepEqual(collects("2026-11-03"), ["trinity-22", "all-saints"]);
  assert.deepEqual(collects("2026-11-08"), ["trinity-23", "all-saints"]);
  assert.deepEqual(collects("2026-11-09"), ["trinity-23"]);
});

test("Lent: Ash Wednesday's Collect serves to the Sunday, and follows the day's until Palm Sunday", () => {
  // "The same Collect, Epistle, and Gospel shall serve for every day after, unto the next
  // Sunday, except upon the Feast of St. Matthias." And: "This Collect is to be said every day
  // in Lent, after the Collect appointed for the day, until Palm Sunday."
  assert.deepEqual(collects("2027-02-10"), ["ash-wednesday"]);
  assert.deepEqual(collects("2027-02-11"), ["ash-wednesday"]);
  assert.deepEqual(collects("1993-02-25"), ["matthias", "ash-wednesday"]);
  // In Lent weeks 1-5, a red-letter day keeps the weekly Lent collect before Ash Wednesday's.
  assert.deepEqual(collects("2026-02-24"), ["matthias", "lent-1", "ash-wednesday"]);
  assert.deepEqual(collects("2027-02-24"), ["matthias", "lent-2", "ash-wednesday"]);
  assert.deepEqual(collects("2026-03-25"), ["annunciation", "lent-5", "ash-wednesday"]);
  assert.deepEqual(collects("2027-02-14"), ["lent-1", "ash-wednesday"]);
  assert.deepEqual(collects("2027-03-20"), ["lent-5", "ash-wednesday"]);
  assert.deepEqual(collects("2027-03-21"), ["palm-sunday"]);
});

test("Holy Week and Easter Week have their own Collects, with the Sunday's after them", () => {
  // Palm Sunday: "This Collect is to be said every day, after the Collect appointed for the
  // day, until Good Friday." Easter: "to be said daily throughout Easter Week."
  assert.deepEqual(collects("2027-03-22"), ["holy-monday", "palm-sunday"]);
  assert.deepEqual(collects("2027-03-23"), ["holy-tuesday", "palm-sunday"]);
  assert.deepEqual(collects("2027-03-24"), ["holy-wednesday", "palm-sunday"]);
  assert.deepEqual(collects("2027-03-25"), ["maundy-thursday", "palm-sunday"]);
  assert.deepEqual(collects("2027-03-26"), ["good-friday", "good-friday-2", "good-friday-3"]);
  assert.deepEqual(collects("2027-03-27"), ["easter-even"]);
  assert.deepEqual(collects("2027-03-28"), ["easter"]);
  assert.deepEqual(collects("2027-03-29"), ["easter-monday", "easter"]);
  assert.deepEqual(collects("2027-03-30"), ["easter-tuesday", "easter"]);
  assert.deepEqual(collects("2027-03-31"), ["easter"]);
  assert.deepEqual(collects("2027-04-04"), ["easter-1"]);
  assert.equal(day("2027-03-22").sundayName, "Monday before Easter");
  assert.equal(day("2027-03-30").sundayName, "Tuesday in Easter Week");
});

test("Ascensiontide and Whitsun Week", () => {
  // Ascension Day: "to be said daily throughout the Octave", and "shall serve for every day
  // after, unto the next Sunday, except upon the Feast of St. Philip and St. James."
  assert.deepEqual(collects("2027-05-06"), ["ascension"]);
  assert.deepEqual(collects("2027-05-07"), ["ascension"]);
  // SS. Philip and James transferred to the Friday after Ascension Day keeps no Easter V collect.
  assert.deepEqual(collects("2008-05-02"), ["philip-james", "ascension"]);
  assert.deepEqual(collects("2027-05-09"), ["ascension-sunday", "ascension"]);
  assert.deepEqual(collects("2027-05-13"), ["ascension-sunday", "ascension"]);
  assert.deepEqual(collects("2027-05-14"), ["ascension-sunday"]);
  // Weekday red-letter days outside seasonal-collect seasons keep their own collect alone.
  assert.deepEqual(collects("2026-08-24"), ["bartholomew"]);
  assert.deepEqual(collects("2026-04-25"), ["mark"]);
  assert.deepEqual(collects("2027-01-25"), ["paul"]);
  // Whitsunday: "to be said daily throughout Whitsun Week."
  assert.deepEqual(collects("2027-05-16"), ["whitsunday"]);
  assert.deepEqual(collects("2027-05-17"), ["whit-monday", "whitsunday"]);
  assert.deepEqual(collects("2027-05-18"), ["whit-tuesday", "whitsunday"]);
  assert.deepEqual(collects("2027-05-20"), ["whitsunday"]);
  assert.deepEqual(collects("2027-05-23"), ["trinity"]);
});

test("the Ember Days, the Rogation Days, Independence Day and Thanksgiving Day read their own Collects", () => {
  assert.deepEqual(collects("2026-09-16"), ["ember"]);
  assert.deepEqual(collects("2027-02-17"), ["ember", "ash-wednesday"]);
  assert.deepEqual(collects("2027-05-19"), ["ember", "whitsunday"]);
  assert.deepEqual(collects("2026-12-16"), ["ember", "advent-1"]);
  assert.deepEqual(collects("2027-05-03"), ["rogation"]);
  assert.deepEqual(collects("2026-07-04"), ["independence"]);
  assert.equal(day("2026-07-04").sundayName, "Independence Day");
  // It is not in the Tables of Precedence, so on a Sunday the Sunday comes first.
  assert.deepEqual(collects("2027-07-04"), ["trinity-6", "independence"]);
  assert.deepEqual(collects("2026-11-26"), ["thanksgiving"]);
  // A Holy Day on an Ember Day is followed by the Ember collect, then any seasonal collect.
  assert.deepEqual(collects("2029-12-21"), ["thomas", "ember", "advent-1"]);
  assert.deepEqual(collects("2029-02-24"), ["matthias", "ember", "ash-wednesday"]);
  assert.deepEqual(collects("2029-09-21"), ["matthew", "ember"]);
  // St. Matthew on an ordinary Tuesday (not an Ember Day) keeps its own collect alone.
  assert.deepEqual(collects("2027-09-21"), ["matthew"]);
});

test("every Collect the calendar can name is in the book of Collects", async () => {
  const { COLLECTS } = await import("../../data/collects.ts");
  for (let d = new Date(2020, 0, 1); d.getFullYear() < 2045; d = addDays(d, 1)) {
    for (const id of liturgicalDay(d).collects) assert.ok(COLLECTS[id], `${isoOf(d)}: ${id}`);
  }
});

// --- "The Collect appointed for any Sunday or other Feast may be used at the Evening
// Service of the day before." (the second rubric at the head of the Collects) ---

function at(iso: string, office: "mp" | "ep", prayerBook: PrayerBookId = "1928"): string[] {
  const [y, m, d] = iso.split("-").map(Number);
  return officeCollects(new Date(y!, m! - 1, d), office, prayerBook).collects;
}

test("Saturday evening takes the Sunday's Collect, with its season's", () => {
  // The eve of Advent Sunday
  assert.deepEqual(at("2026-11-28", "mp"), ["next-before-advent"]);
  assert.deepEqual(at("2026-11-28", "ep"), ["advent-1"]);
  // An ordinary Saturday in Trinity-tide
  assert.deepEqual(at("2026-07-11", "ep"), collects("2026-07-12"));
  // A Saturday in Lent: the Sunday's Collect, then Ash Wednesday's
  assert.deepEqual(at("2027-02-20", "ep"), ["lent-2", "ash-wednesday"]);
  // An Ember Saturday in Advent
  assert.deepEqual(at("2026-12-19", "mp"), ["ember", "advent-1"]);
  assert.deepEqual(at("2026-12-19", "ep"), ["advent-4", "advent-1"]);
});

test("the great Feasts begin at Evening Prayer on their eves", () => {
  assert.deepEqual(at("2026-12-24", "ep"), ["christmas"]);
  assert.deepEqual(at("2027-01-05", "ep"), ["epiphany"]);
  assert.deepEqual(at("2027-03-27", "mp"), ["easter-even"]);
  assert.deepEqual(at("2027-03-27", "ep"), ["easter"]);
  assert.deepEqual(at("2027-05-05", "ep"), ["ascension"]);
  assert.deepEqual(at("2027-05-15", "ep"), ["whitsunday"]);
  assert.deepEqual(at("2027-05-22", "ep"), ["trinity"]);
  // The Saturday in Easter Week gives way to the First Sunday after Easter.
  assert.deepEqual(at("2027-04-03", "ep"), ["easter-1"]);
  // Advent IV on Christmas Eve gives way to Christmas Day.
  assert.deepEqual(at("2023-12-24", "ep"), ["christmas"]);
});

test("a Holy Day's eve takes its Collect, but a greater day keeps its own", () => {
  // The eve of the Purification, and of St. Thomas in Advent IV
  assert.deepEqual(at("2027-02-01", "ep"), ["purification"]);
  assert.deepEqual(at("2027-12-20", "ep"), ["thomas", "advent-4", "advent-1"]);
  // The eve of a Holy Day that falls on an Ember Day takes the feast's collects in the same order.
  assert.deepEqual(at("2029-12-20", "ep"), ["thomas", "ember", "advent-1"]);
  assert.deepEqual(at("2030-09-20", "ep"), ["matthew", "ember"]);
  // Advent Sunday keeps its Collect on the eve of St. Andrew
  assert.deepEqual(at("2026-11-29", "ep"), ["advent-1"]);
  // Christmas Day keeps its Collect on the eve of St. Stephen
  assert.deepEqual(at("2026-12-25", "ep"), ["christmas"]);
  // Easter Day is not displaced by Easter Monday
  assert.deepEqual(at("2027-03-28", "ep"), ["easter"]);
  // An ordinary Sunday gives way to the Holy Day, and its own Collect follows
  // (St. Bartholomew, Monday 24 August 2026).
  assert.deepEqual(at("2026-08-23", "ep"), ["bartholomew", "trinity-12"]);
  // A Saturday non-Principal Red-Letter Holy Day keeps Second Evensong of the Feast
  // and commemorates tomorrow's ordinary Sunday Collect (St. James, Sat 25 July 2026).
  assert.deepEqual(at("2026-07-25", "ep"), ["james", "trinity-8"]);
  assert.deepEqual(at("2026-07-25", "ep", "1662"), ["james", "trinity-8"]);
  assert.equal(officeCollects(new Date(2026, 6, 25), "ep").eve, null);
});

test("Saturday Red-Letter Holy Days commemorate tomorrow's ordinary Sunday without duplicating Christmas", () => {
  // Saturday 28 December 2024 (Holy Innocents): Sunday is Christmas I (same text as Christmas Day).
  assert.deepEqual(at("2024-12-28", "ep"), ["innocents", "christmas"]);
  assert.deepEqual(at("2024-12-28", "ep", "1662"), ["innocents", "christmas"]);
  assert.equal(officeCollects(new Date(2024, 11, 28), "ep").eve, null);

  // Saturday 1 January 2028 (Circumcision): 1928 inserts Christmas II before Christmas Day;
  // 1662 repeats Circumcision on Christmas II, so Circumcision stands alone.
  assert.deepEqual(at("2028-01-01", "ep"), ["circumcision", "christmas-2", "christmas"]);
  assert.deepEqual(at("2028-01-01", "ep", "1662"), ["circumcision"]);
  assert.equal(officeCollects(new Date(2028, 0, 1), "ep").eve, null);
});

test("Sunday Christmas, Epiphany, and New Year's Eve never duplicate collects or append below Principal Feasts", () => {
  // Sunday Christmas Day and its Saturday Eve (2022, 2033).
  for (const year of [2022, 2033]) {
    assert.deepEqual(at(`${year}-12-25`, "mp"), ["christmas"]);
    assert.deepEqual(at(`${year}-12-24`, "ep"), ["christmas"]);
  }
  // Sunday Epiphany and its Saturday Eve (2030).
  assert.deepEqual(at("2030-01-06", "mp"), ["epiphany"]);
  assert.deepEqual(at("2030-01-05", "ep"), ["epiphany"]);

  // Sunday 31 December (First Sunday after Christmas) EP: 1928 avoids repeating Christmas Day's
  // text; 1662 Circumcision has no Christmas repeat, so Christmas I commemorates the Sunday.
  for (const year of [2023, 2028]) {
    assert.deepEqual(at(`${year}-12-31`, "ep"), ["circumcision", "christmas"]);
    assert.deepEqual(at(`${year}-12-31`, "ep", "1662"), ["circumcision", "christmas-1"]);
  }
  // Weekday 31 December (Thursday 2026) EP.
  assert.deepEqual(at("2026-12-31", "ep"), ["circumcision", "christmas"]);
  assert.deepEqual(at("2026-12-31", "ep", "1662"), ["circumcision"]);

  // Sunday 5 January (Second Sunday after Christmas) EP: Principal Feast Epiphany stands alone.
  for (const year of [2025, 2031]) {
    assert.deepEqual(at(`${year}-01-05`, "ep"), ["epiphany"]);
    assert.deepEqual(at(`${year}-01-05`, "ep", "1662"), ["epiphany"]);
  }
});

test("eveTitle returns canonical BCP Eve names for Principal Feasts and Red-Letter Holy Days only", () => {
  const on = (y: number, m: number, d: number) => new Date(y, m - 1, d);
  assert.equal(eveTitle(eveOf(on(2026, 12, 24))), "Christmas Eve");
  assert.equal(eveTitle(eveOf(on(2026, 12, 31))), "Eve of the Circumcision");
  assert.equal(eveTitle(eveOf(on(2026, 12, 31), "1662")), "Eve of the Circumcision");
  assert.equal(eveTitle(eveOf(on(2027, 1, 5))), "Epiphany Eve");
  assert.equal(eveTitle(eveOf(on(2027, 3, 27)), liturgicalDay(on(2027, 3, 27))), null);
  assert.equal(eveTitle(eveOf(on(2027, 3, 27))), "Easter Eve");
  assert.equal(eveTitle(eveOf(on(2027, 5, 5))), "Ascension Eve");
  assert.equal(eveTitle(eveOf(on(2027, 5, 15))), "Whitsun Eve");
  assert.equal(eveTitle(eveOf(on(2027, 5, 22))), "Trinity Eve");
  assert.equal(eveTitle(eveOf(on(2026, 9, 28))), "Eve of St. Michael and All Angels");
  assert.equal(eveTitle(eveOf(on(2026, 7, 11))), null);
  // Saturday before Second Sunday after Christmas in 1662 (collectId "circumcision", holyDay null)
  // is an ordinary Sunday eve, never Circumcision Eve.
  assert.equal(eveTitle(eveOf(on(2027, 1, 2), "1662")), null);
});

test("officeCollects never emits duplicate Collect IDs or both christmas and christmas-1 (2000–2100, both books)", () => {
  for (const prayerBook of ["1928", "1662"] as const) {
    for (let d = new Date(2000, 0, 1); d.getFullYear() <= 2100; d = addDays(d, 1)) {
      for (const office of ["mp", "ep"] as const) {
        const { collects: ids } = officeCollects(d, office, prayerBook);
        const where = `${isoOf(d)} ${office} (${prayerBook}): [${ids.join(", ")}]`;
        assert.equal(new Set(ids).size, ids.length, `duplicate collect ID on ${where}`);
        assert.ok(
          !(ids.includes("christmas") && ids.includes("christmas-1")),
          `duplicate Christmas collect text on ${where}`,
        );
      }
    }
  }
  // Suppressed 1662 feasts never mark Vigil fasts (Annunciation yielding on Easter Tue 2008;
  // Sunday All Saints 2026).
  assert.equal(liturgicalDay(new Date(2008, 2, 24), "1662").isFast, false);
  assert.equal(liturgicalDay(new Date(2026, 9, 31), "1662").isFast, false);
});

test("fasts and weekdays have no eve", () => {
  // Shrove Tuesday: Ash Wednesday is a fast, not a Feast.
  assert.equal(eveOf(new Date(2027, 1, 9)), null);
  // Wednesday in Holy Week: Maundy Thursday is not a Feast.
  assert.equal(eveOf(new Date(2027, 2, 24)), null);
  // An ordinary weekday
  assert.equal(eveOf(new Date(2026, 6, 14)), null);
  // Morning Prayer never takes the morrow's Collect.
  assert.deepEqual(at("2026-12-24", "mp"), collects("2026-12-24"));
});

// --- Liturgical colors (1928 American BCP & 1662 Classic BCP; item 31) ---

function colorOf(iso: string, prayerBook: PrayerBookId = "1928") {
  const [y, m, d] = iso.split("-").map(Number);
  return liturgicalDay(new Date(y!, m! - 1, d), prayerBook).color;
}

test("Gaudete and Laetare Sundays alone are rose, never their weekdays or Ember Days", () => {
  for (const book of ["1928", "1662"] as const) {
    // Advent III (Gaudete) 2026: Sun Dec 13 is rose; Mon–Sat & Dec Ember Days are violet.
    assert.equal(colorOf("2026-12-13", book), "rose", `Gaudete 2026 (${book})`);
    assert.equal(colorOf("2026-12-14", book), "violet", `Advent III Mon (${book})`);
    assert.equal(colorOf("2026-12-16", book), "violet", `Dec Ember Wed (${book})`);
    assert.equal(colorOf("2026-12-18", book), "violet", `Dec Ember Fri (${book})`);
    assert.equal(colorOf("2026-12-19", book), "violet", `Dec Ember Sat (${book})`);

    // Lent IV (Laetare) 2026 & 2027: Sun is rose; Mon–Sat are violet.
    assert.equal(colorOf("2026-03-15", book), "rose", `Laetare 2026 (${book})`);
    assert.equal(colorOf("2026-03-16", book), "violet", `Lent IV Mon 2026 (${book})`);
    assert.equal(colorOf("2027-03-07", book), "rose", `Laetare 2027 (${book})`);
    assert.equal(colorOf("2027-03-08", book), "violet", `Lent IV Mon 2027 (${book})`);
  }
});

test("Ember Days and Rogation Days are violet except Whitsun Ember Days and kept Holy Days", () => {
  for (const book of ["1928", "1662"] as const) {
    // Lent Ember Days (2027: Feb 17, 19, 20) -> violet; St. Matthias on Lent Ember Sat (2029-02-24) -> red.
    assert.equal(colorOf("2027-02-17", book), "violet");
    assert.equal(colorOf("2027-02-19", book), "violet");
    assert.equal(colorOf("2027-02-20", book), "violet");
    assert.equal(colorOf("2029-02-24", book), "red");

    // Whitsun Ember Days (2027: May 19, 21, 22) MUST stay red inside Pentecost Octave.
    assert.equal(colorOf("2027-05-19", book), "red");
    assert.equal(colorOf("2027-05-21", book), "red");
    assert.equal(colorOf("2027-05-22", book), "red");

    // September Ember Days (2026: Sep 16, 18, 19) -> violet; St. Matthew on Sept Ember Fri (2029-09-21) -> red.
    assert.equal(colorOf("2026-09-16", book), "violet");
    assert.equal(colorOf("2026-09-18", book), "violet");
    assert.equal(colorOf("2026-09-19", book), "violet");
    assert.equal(colorOf("2029-09-21", book), "red");

    // December Ember Days (2029: Dec 19 violet; St. Thomas Fri Dec 21 -> red).
    assert.equal(colorOf("2029-12-19", book), "violet");
    assert.equal(colorOf("2029-12-21", book), "red");

    // Rogation Days (2027: May 3, 4, 5 -> violet; 2035: Apr 30 violet, May 1 SS. Philip & James red, May 2 violet).
    assert.equal(colorOf("2027-05-03", book), "violet");
    assert.equal(colorOf("2027-05-04", book), "violet");
    assert.equal(colorOf("2027-05-05", book), "violet");
    assert.equal(colorOf("2035-04-30", book), "violet");
    assert.equal(colorOf("2035-05-01", book), "red");
    assert.equal(colorOf("2035-05-02", book), "violet");
  }
});

test("Epiphany Octave is white Jan 6–13 in 1928 and shifts to green at Epiphany I in 1662", () => {
  // Saturday Jan 6 (2024): Epiphany I is Jan 7.
  assert.equal(colorOf("2024-01-06", "1928"), "white");
  assert.equal(colorOf("2024-01-07", "1928"), "white");
  assert.equal(colorOf("2024-01-13", "1928"), "white");
  assert.equal(colorOf("2024-01-14", "1928"), "green");
  assert.equal(colorOf("2024-01-06", "1662"), "white");
  assert.equal(colorOf("2024-01-07", "1662"), "green");
  assert.equal(colorOf("2024-01-13", "1662"), "green");

  // Wednesday Jan 6 (2027): Epiphany I is Jan 10.
  assert.equal(colorOf("2027-01-06", "1928"), "white");
  assert.equal(colorOf("2027-01-09", "1928"), "white");
  assert.equal(colorOf("2027-01-10", "1928"), "white");
  assert.equal(colorOf("2027-01-13", "1928"), "white");
  assert.equal(colorOf("2027-01-14", "1928"), "green");
  assert.equal(colorOf("2027-01-06", "1662"), "white");
  assert.equal(colorOf("2027-01-09", "1662"), "white");
  assert.equal(colorOf("2027-01-10", "1662"), "green");
  assert.equal(colorOf("2027-01-13", "1662"), "green");

  // Sunday Jan 6 (2030): Epiphany I is Jan 13.
  assert.equal(colorOf("2030-01-06", "1928"), "white");
  assert.equal(colorOf("2030-01-12", "1928"), "white");
  assert.equal(colorOf("2030-01-13", "1928"), "white");
  assert.equal(colorOf("2030-01-14", "1928"), "green");
  assert.equal(colorOf("2030-01-06", "1662"), "white");
  assert.equal(colorOf("2030-01-12", "1662"), "white");
  assert.equal(colorOf("2030-01-13", "1662"), "green");
  assert.equal(colorOf("2030-01-14", "1662"), "green");
});

test("Trinity Sunday is white and Monday–Saturday after Trinity are green", () => {
  for (const book of ["1928", "1662"] as const) {
    assert.equal(colorOf("2026-05-31", book), "white");
    assert.equal(colorOf("2026-06-01", book), "green");
    assert.equal(colorOf("2026-06-06", book), "green");
    assert.equal(colorOf("2027-05-23", book), "white");
    assert.equal(colorOf("2027-05-24", book), "green");
  }
});

test("All Saints' Day and its 1928 Octave differ cleanly between 1928 and 1662", () => {
  // 2026: Nov 1 is Sunday (All Saints kept in 1928, yields to Trinity in 1662); Nov 8 is Sunday.
  assert.equal(colorOf("2026-11-01", "1928"), "white");
  assert.equal(colorOf("2026-11-02", "1928"), "white");
  assert.equal(colorOf("2026-11-07", "1928"), "white");
  assert.equal(colorOf("2026-11-08", "1928"), "green");
  assert.equal(colorOf("2026-11-09", "1928"), "green");

  assert.equal(colorOf("2026-11-01", "1662"), "green");
  assert.equal(colorOf("2026-11-02", "1662"), "green");
  assert.equal(colorOf("2026-11-08", "1662"), "green");

  // 2027: Nov 1 is Monday; Nov 7 is Sunday (stays green in 1928); Nov 8 is Monday (white in 1928).
  assert.equal(colorOf("2027-11-01", "1928"), "white");
  assert.equal(colorOf("2027-11-02", "1928"), "white");
  assert.equal(colorOf("2027-11-07", "1928"), "green");
  assert.equal(colorOf("2027-11-08", "1928"), "white");
  assert.equal(colorOf("2027-11-09", "1928"), "green");

  assert.equal(colorOf("2027-11-01", "1662"), "white");
  assert.equal(colorOf("2027-11-02", "1662"), "green");
  assert.equal(colorOf("2027-11-07", "1662"), "green");
  assert.equal(colorOf("2027-11-08", "1662"), "green");
});

test("Transfiguration, transferred vs yielded feasts, Independence Day, and Thanksgiving follow book rules", () => {
  // Transfiguration (Aug 6): white in 1928, green (Black-Letter) in 1662.
  assert.equal(colorOf("2026-08-06", "1928"), "white");
  assert.equal(colorOf("2026-08-06", "1662"), "green");

  // St. Andrew falling on Advent Sunday (2025-11-30): transferred Mon Dec 1 red in 1928; yields in 1662.
  assert.equal(colorOf("2025-11-30", "1928"), "violet");
  assert.equal(colorOf("2025-12-01", "1928"), "red");
  assert.equal(colorOf("2025-11-30", "1662"), "violet");
  assert.equal(colorOf("2025-12-01", "1662"), "violet");

  // St. Luke on Sunday (2026-10-18): red in 1928, yields to Trinity green in 1662.
  assert.equal(colorOf("2026-10-18", "1928"), "red");
  assert.equal(colorOf("2026-10-18", "1662"), "green");

  // Independence Day: weekday Sat 2026-07-04 is white in 1928 / green in 1662; Sun 2027-07-04 is green in both.
  assert.equal(colorOf("2026-07-04", "1928"), "white");
  assert.equal(colorOf("2026-07-04", "1662"), "green");
  assert.equal(colorOf("2027-07-04", "1928"), "green");
  assert.equal(colorOf("2027-07-04", "1662"), "green");

  // Thanksgiving Day (2026-11-26): white in 1928, green in 1662.
  assert.equal(colorOf("2026-11-26", "1928"), "white");
  assert.equal(colorOf("2026-11-26", "1662"), "green");
});

test("Holy Week and Whitsun Eve colors follow 1928 and 1662 rules", () => {
  for (const book of ["1928", "1662"] as const) {
    assert.equal(colorOf("2027-03-21", book), "violet", `Palm Sunday (${book})`);
    assert.equal(colorOf("2027-03-24", book), "violet", `Holy Wednesday (${book})`);
    assert.equal(colorOf("2027-03-25", book), "white", `Maundy Thursday (${book})`);
    assert.equal(colorOf("2027-03-26", book), "black", `Good Friday (${book})`);
    assert.equal(colorOf("2027-03-27", book), "violet", `Easter Even (${book})`);
    assert.equal(colorOf("2027-03-28", book), "white", `Easter Day (${book})`);
  }

  // Whitsun Eve: white (Ascensiontide) in 1928; violet (fasting Vigil) in 1662.
  assert.equal(colorOf("2027-05-15", "1928"), "white");
  assert.equal(colorOf("2027-05-15", "1662"), "violet");
  // St. Barnabas on Whitsun Eve (2011-06-11) takes precedence as red in both books.
  assert.equal(colorOf("2011-06-11", "1928"), "red");
  assert.equal(colorOf("2011-06-11", "1662"), "red");
});

test("multi-year liturgical color invariants hold across 1900–2100 in both Prayer Books", () => {
  for (const book of ["1928", "1662"] as const) {
    for (let year = 1900; year <= 2100; year += 1) {
      let roseCount = 0;
      let blackCount = 0;
      for (let d = new Date(year, 0, 1); d.getFullYear() === year; d = addDays(d, 1)) {
        const cal = liturgicalDay(d, book);
        if (cal.color === "rose") {
          roseCount += 1;
          assert.equal(cal.weekday, 0, `${cal.date} (${book}) rose on non-Sunday`);
        }
        if (cal.color === "black") {
          blackCount += 1;
          assert.equal(cal.collectId, "good-friday", `${cal.date} (${book}) black on non-Good Friday`);
        }
        if (cal.isEmberDay && cal.season === "whitsun") {
          assert.equal(cal.color, "red", `${cal.date} (${book}) Whitsun Ember must stay red`);
        }
        if (cal.isEmberDay && cal.season !== "whitsun" && !cal.holyDay) {
          assert.equal(cal.color, "violet", `${cal.date} (${book}) non-Whitsun Ember must be violet`);
        }
        if (cal.isRogationDay && !cal.holyDay) {
          assert.equal(cal.color, "violet", `${cal.date} (${book}) Rogation must be violet`);
        }
      }
      assert.equal(roseCount, 2, `${year} (${book}) should have exactly 2 rose Sundays`);
      assert.equal(blackCount, 1, `${year} (${book}) should have exactly 1 black day`);
    }
  }
});
