import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { daysFromEaster, eveOf, liturgicalDay } from "./calendar.ts";
import { eveOffice, holyDayLessons, type HolyDayRow } from "./eves.ts";
import type { DayOffice } from "./types.ts";

const lect1928 = JSON.parse(
  readFileSync(new URL("../../data/lectionary-1928.json", import.meta.url), "utf8"),
) as { holyDays: HolyDayRow[]; weeks: Record<string, Record<string, DayOffice>> };
const HOLY = lect1928.holyDays;
const WEEKS = lect1928.weeks;

const on = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const eve = (y: number, m: number, d: number) => eveOffice(on(y, m, d), HOLY, WEEKS);
function row(month: number, day: number): HolyDayRow {
  const found = HOLY.find((h) => h.month === month && h.day === day);
  assert.ok(found, `${month}/${day}`);
  return found;
}

test("days from Easter: Septuagesima is -63, Trinity Sunday 56", () => {
  // Easter 2026 is 5 April.
  assert.equal(daysFromEaster(on(2026, 4, 5)), 0);
  assert.equal(daysFromEaster(on(2026, 2, 1)), -63);
  assert.equal(daysFromEaster(on(2026, 5, 31)), 56);
  assert.equal(daysFromEaster(on(2026, 6, 7)), 63);
});

test("the table prints an Eve for nineteen of the Fixed Holy Days", () => {
  const eves = HOLY.filter((h) => h.eve).map((h) => `${h.month}/${h.day}`);
  assert.equal(eves.length, 19);
  // None for the days in the Christian Year's own table: theirs are there.
  for (const [m, d] of [[1, 1], [1, 6], [12, 25], [12, 26], [12, 27], [12, 28]]) {
    assert.ok(!row(m!, d!).eve, `${m}/${d}`);
  }
  for (const h of HOLY.filter((h) => h.eve)) {
    assert.match(h.eve!.title, /^Eve of /, h.name);
    assert.ok(h.eve!.psalms.length && h.eve!.first && h.eve!.second, h.name);
  }
});

test("Evening Prayer on the eve of a Holy Day reads the Eve", () => {
  // Monday 29 November 2027.
  const andrew = eve(2027, 11, 29);
  assert.equal(andrew?.title, "Eve of St. Andrew");
  assert.deepEqual(andrew?.lessons, {
    psalms: ["Ps 102:15-28", "Ps 117"],
    first: "Isaiah 49:1-6",
    second: "1 Corinthians 4:1-16",
  });
  assert.equal(eve(2026, 8, 5)?.title, "Eve of the Transfiguration");
  assert.equal(eve(2026, 10, 31)?.title, "Eve of All Saints");
  assert.equal(eve(2026, 10, 31)?.lessons.first, "Ecclesiasticus 44:1-15");
  // Not the day before that, nor the feast's own evening.
  assert.equal(eve(2026, 10, 30), null);
  assert.equal(eve(2026, 11, 1), null);
});

test("a Feast of greater dignity keeps its own evening", () => {
  // Advent Sunday 2026 is 29 November, the eve of St. Andrew.
  assert.equal(eveOf(on(2026, 11, 29)), null);
  assert.equal(eve(2026, 11, 29), null);
  // Ash Wednesday 2039 is 23 February, the eve of St. Matthias.
  assert.equal(eve(2039, 2, 23), null);
  // An ordinary Sunday gives its evening to the Holy Day: 31 October 2027.
  assert.equal(on(2027, 10, 31).getDay(), 0);
  assert.equal(eve(2027, 10, 31)?.title, "Eve of All Saints");
});

test("eveOffice honors the chosen Prayer Book in 1662 mode", () => {
  const eve1662 = (y: number, m: number, d: number) => eveOffice(on(y, m, d), HOLY, WEEKS, "1662");
  // Transfiguration is a Black-Letter day in 1662.
  assert.equal(eve1662(2026, 8, 5), null);
  // Sunday All Saints (1 November 2026) yields to Trinity XXII in 1662.
  assert.equal(eve1662(2026, 10, 31), null);
  // Kept 1662 Red-Letter Feasts take their Eve rows.
  assert.equal(eve1662(2026, 9, 28)?.title, "Eve of St. Michael and All Angels");
  assert.equal(eve1662(2027, 1, 5)?.title, "Epiphany Eve");
});

test("Christmas Eve and Epiphany Eve are the Christian Year's own rows", () => {
  const christmasEve = WEEKS["advent-4"]!.sat!;
  assert.equal(christmasEve.title, "Christmas Eve");
  // Thursday, and Sunday: the Fourth Sunday in Advent gives its evening to Christmas.
  for (const [y, title] of [[2026, "Thursday"], [2028, "Sunday"]] as const) {
    const e = eve(y, 12, 24);
    assert.equal(e?.title, "Christmas Eve", `${y} (${title})`);
    assert.deepEqual(e?.lessons, christmasEve.ep);
  }
  const january5 = WEEKS["christmas-2"]!.thu!;
  assert.equal(january5.title, "January 5");
  // A weekday, and the Second Sunday after Christmas (5 January 2025).
  for (const y of [2027, 2025]) {
    const e = eve(y, 1, 5);
    assert.equal(e?.title, "Epiphany Eve", String(y));
    assert.deepEqual(e?.lessons, january5.ep);
  }
});

test("the table's footnotes move a lesson in their part of the year", () => {
  const lesson = (m: number, d: number, part: "mp" | "ep" | "eve", date: Date, which: "first" | "second" = "second") =>
    holyDayLessons(row(m, d), part, date)[which];

  // Purification: "After Septuagesima, read Rom. 8:14-21." Septuagesima 2026 is 1 February.
  assert.equal(lesson(2, 2, "mp", on(2026, 2, 2)), "Romans 8:14-21");
  assert.equal(lesson(2, 2, "mp", on(2030, 2, 2)), row(2, 2).mp.second);
  // St. Paul's Eve: "After Septuagesima, read Acts 22:1-21." Septuagesima 2035 is 21 January.
  assert.equal(eve(2035, 1, 24)?.lessons.second, "Acts 22:1-21");
  assert.equal(eve(2026, 1, 24)?.lessons.second, "Galatians 1:1-5, 11-24");
  // Annunciation: "After Easter, read 1 John 4:7-14." In 2024 it was kept on 8 April.
  assert.equal(lesson(3, 25, "mp", on(2024, 4, 8)), "1 John 4:7-14");
  assert.equal(lesson(3, 25, "mp", on(2026, 3, 25)), row(3, 25).mp.second);
  // St. Barnabas: Trinity I week at Morning Prayer, after Trinity III at Evening.
  assert.equal(lesson(6, 11, "mp", on(2026, 6, 11)), "Luke 14:25-35");
  assert.equal(lesson(6, 11, "ep", on(2026, 6, 11)), row(6, 11).ep.second);
  assert.equal(lesson(6, 11, "mp", on(2035, 6, 11)), row(6, 11).mp.second);
  assert.equal(lesson(6, 11, "ep", on(2035, 6, 11)), "Romans 10:1-15");
  // St. John Baptist's Eve: "In the week after Trinity, read Matt. 21:23-27."
  assert.equal(eve(2038, 6, 23)?.lessons.second, "Matthew 21:23-27");
  assert.equal(eve(2026, 6, 23)?.lessons.second, "Luke 1:5-23");
  // St. Peter: "Before Trinity III, read Acts 3."
  assert.equal(lesson(6, 29, "mp", on(2038, 6, 29)), "Acts 3");
  assert.equal(lesson(6, 29, "mp", on(2026, 6, 29)), row(6, 29).mp.second);
  // The footnote never touches the lesson it is not about.
  assert.equal(lesson(6, 29, "mp", on(2038, 6, 29), "first"), row(6, 29).mp.first);
});

test("every footnote is in range somewhere and out of it somewhere", () => {
  // Each footnote must read its lesson in some year and leave the row's own in another,
  // or its range is wrong. The day is the one the feast is kept, which for the
  // Annunciation after Easter is only ever a day it has been moved to.
  const kept = (h: HolyDayRow, y: number) => {
    for (let d = on(y, h.month, h.day!); ; d.setDate(d.getDate() + 1)) {
      const holy = liturgicalDay(d).holyDay;
      if (holy?.month === h.month && holy.day === h.day) return new Date(d);
    }
  };
  for (const h of HOLY) {
    for (const note of h.notes ?? []) {
      const seen = new Set<string>();
      for (let y = 2020; y <= 2060; y++) {
        const date = kept(h, y);
        if (note.office === "eve") date.setDate(date.getDate() - 1);
        seen.add(holyDayLessons(h, note.office, date)[note.lesson]);
      }
      assert.ok(seen.has(note.read), `${h.name}: ${note.rubric}`);
      assert.ok(seen.size > 1, `${h.name}: ${note.rubric} is always read`);
    }
  }
});
