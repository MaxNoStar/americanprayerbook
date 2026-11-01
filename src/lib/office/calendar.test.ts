import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays } from "../utils.ts";
import { adventSunday, easterSunday, liturgicalDay, longDate } from "./calendar.ts";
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
