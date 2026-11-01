import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays } from "../utils.ts";
import { easterSunday, liturgicalDay } from "./calendar.ts";

/**
 * The 1928 American Table of Fasts (BCP p. l):
 *
 *   A TABLE OF FASTS - Ash Wednesday, Good Friday.
 *   OTHER DAYS OF FASTING ... I. The Forty Days of Lent. II. The Ember Days at
 *   the Four Seasons, being the Wednesday, Friday, and Saturday after the First
 *   Sunday in Lent, the Feast of Pentecost, September 14, and December 13.
 *   III. All the Fridays in the Year, except Christmas Day, and The Epiphany,
 *   or any Friday which may intervene between these Feasts.
 *   DAYS OF SOLEMN SUPPLICATION - The three Rogation Days ...
 *
 * These tests are the rubric, clause by clause. Note what it does *not* say:
 * Advent has no fast of its own in the American book, and the only exception to
 * the Friday rule is Christmastide — Fridays after Easter are fasts like any
 * other.
 */

const YEARS = [2021, 2022, 2023, 2026, 2027, 2028];

function at(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return liturgicalDay(new Date(y!, m! - 1, d!));
}

function isoOf(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function daysOfYear(year: number): Date[] {
  const out: Date[] = [];
  for (let d = new Date(year, 0, 1); d.getFullYear() === year; d = addDays(d, 1)) out.push(d);
  return out;
}

test("the two Fasts proper: Ash Wednesday and Good Friday", () => {
  for (const y of YEARS) {
    const easter = easterSunday(y);
    const ash = addDays(easter, -46);
    const goodFriday = addDays(easter, -2);

    const a = liturgicalDay(ash);
    assert.equal(a.isFast, true, `Ash Wednesday ${isoOf(ash)} is a fast`);
    assert.equal(a.collectId, "ash-wednesday");

    const g = liturgicalDay(goodFriday);
    assert.equal(g.isFast, true, `Good Friday ${isoOf(goodFriday)} is a fast`);
    assert.equal(g.collectId, "good-friday");
  }
});

test("the Forty Days of Lent fast, but not the Sundays in them", () => {
  for (const y of YEARS) {
    const easter = easterSunday(y);
    const ash = addDays(easter, -46);
    let sundays = 0;
    // Ash Wednesday through Easter Even inclusive.
    for (let d = ash; d < easter; d = addDays(d, 1)) {
      const cal = liturgicalDay(d);
      if (d.getDay() === 0) {
        sundays++;
        assert.equal(cal.isFast, false, `${isoOf(d)} is a Sunday in Lent and not a fast`);
      } else {
        assert.equal(cal.isFast, true, `${isoOf(d)} is one of the Forty Days`);
      }
    }
    // Five Sundays in Lent plus Palm Sunday.
    assert.equal(sundays, 6, `${y}: six Sundays fall between Ash Wednesday and Easter`);
  }
});

test("Lent runs through Holy Week to Easter Even", () => {
  for (const y of YEARS) {
    const easter = easterSunday(y);
    assert.equal(liturgicalDay(addDays(easter, -1)).isFast, true, "Easter Even fasts");
    assert.equal(liturgicalDay(addDays(easter, -3)).isFast, true, "Maundy Thursday fasts");
    assert.equal(liturgicalDay(addDays(easter, -7)).isFast, false, "Palm Sunday does not fast");
    assert.equal(liturgicalDay(easter).isFast, false, "Easter Day does not fast");
  }
});

test("all the Fridays in the year fast, Eastertide included", () => {
  for (const y of YEARS) {
    const easter = easterSunday(y);
    // The seven Fridays after Easter Day. The English books excuse these;
    // the American 1928 book does not.
    for (let n = 1; n <= 7; n++) {
      const friday = addDays(easter, 5 + 7 * (n - 1));
      assert.equal(friday.getDay(), 5);
      assert.equal(liturgicalDay(friday).isFast, true, `${isoOf(friday)} is a Friday after Easter and fasts`);
    }
  }
});

test("except Christmas Day, the Epiphany, and any Friday between them", () => {
  // Christmas Day falling on a Friday.
  assert.equal(at("2020-12-25").isFast, false);
  assert.equal(at("2026-12-25").isFast, false);
  // A Friday intervening between the two feasts.
  assert.equal(at("2026-01-02").isFast, false);
  assert.equal(at("2027-12-31").isFast, false);
  // The Epiphany itself falling on a Friday.
  assert.equal(at("2023-01-06").isFast, false);
  // The rule resumes immediately after the Epiphany.
  assert.equal(at("2027-01-08").isFast, true);
  assert.equal(at("2023-01-13").isFast, true);

  // Every Friday in the exempt window, across many years, and only those.
  for (const y of YEARS) {
    for (const d of daysOfYear(y)) {
      if (d.getDay() !== 5) continue;
      const inWindow =
        (d.getMonth() === 11 && d.getDate() >= 25) || (d.getMonth() === 0 && d.getDate() <= 6);
      assert.equal(
        liturgicalDay(d).isFast,
        !inWindow,
        `${isoOf(d)} is a Friday ${inWindow ? "inside" : "outside"} Christmas-to-Epiphany`,
      );
    }
  }
});

test("Advent carries no fast of its own", () => {
  for (const y of YEARS) {
    for (const d of daysOfYear(y)) {
      const cal = liturgicalDay(d);
      if (cal.season !== "advent") continue;
      if (d.getDay() === 3 && !cal.isEmberDay) {
        assert.equal(cal.isFast, false, `${isoOf(d)} is an Advent Wednesday and not a fast`);
      }
      if (d.getDay() === 5) {
        assert.equal(cal.isFast, true, `${isoOf(d)} is a Friday, so a fast under the general rule`);
      }
    }
  }
});

test("twelve Ember Days a year, on the days the rubric names", () => {
  const expected: Record<number, string[]> = {
    // Lent, Whitsun, September, December.
    2026: [
      "2026-02-25", "2026-02-27", "2026-02-28",
      "2026-05-27", "2026-05-29", "2026-05-30",
      "2026-09-16", "2026-09-18", "2026-09-19",
      "2026-12-16", "2026-12-18", "2026-12-19",
    ],
    // September 14 is itself a Wednesday here, so "after" puts that set in the
    // following week. See docs/liturgical-questions.md.
    2022: [
      "2022-03-09", "2022-03-11", "2022-03-12",
      "2022-06-08", "2022-06-10", "2022-06-11",
      "2022-09-21", "2022-09-23", "2022-09-24",
      "2022-12-14", "2022-12-16", "2022-12-17",
    ],
    // December 13 is itself a Wednesday here.
    2023: [
      "2023-03-01", "2023-03-03", "2023-03-04",
      "2023-05-31", "2023-06-02", "2023-06-03",
      "2023-09-20", "2023-09-22", "2023-09-23",
      "2023-12-20", "2023-12-22", "2023-12-23",
    ],
  };

  for (const [year, days] of Object.entries(expected)) {
    const found = daysOfYear(Number(year))
      .filter((d) => liturgicalDay(d).isEmberDay)
      .map(isoOf);
    assert.deepEqual(found, days, `Ember Days of ${year}`);
  }

  for (const y of YEARS) {
    const found = daysOfYear(y).filter((d) => liturgicalDay(d).isEmberDay);
    assert.equal(found.length, 12, `${y} has twelve Ember Days`);
    // Wednesday, Friday and Saturday, four times over.
    assert.deepEqual(
      found.map((d) => d.getDay()),
      [3, 5, 6, 3, 5, 6, 3, 5, 6, 3, 5, 6],
      `${y}: each set is a Wednesday, Friday and Saturday`,
    );
  }
});

test("Ember Days are themselves fasts", () => {
  for (const y of YEARS) {
    for (const d of daysOfYear(y)) {
      const cal = liturgicalDay(d);
      if (cal.isEmberDay) assert.equal(cal.isFast, true, `${isoOf(d)} is an Ember Day, so a fast`);
    }
  }
});

test("the Rogation Days are Solemn Supplication, not fasting", () => {
  for (const y of YEARS) {
    const ascension = addDays(easterSunday(y), 39);
    assert.equal(ascension.getDay(), 4, "Ascension Day is a Thursday");

    for (let n = 3; n >= 1; n--) {
      const d = addDays(ascension, -n);
      const cal = liturgicalDay(d);
      assert.equal(cal.isRogationDay, true, `${isoOf(d)} is a Rogation Day`);
      assert.equal(cal.isFast, false, `${isoOf(d)} is a Rogation Day and so not a fast`);
    }

    // Exactly three a year, and they are Monday, Tuesday and Wednesday.
    const found = daysOfYear(y).filter((d) => liturgicalDay(d).isRogationDay);
    assert.equal(found.length, 3, `${y} has three Rogation Days`);
    assert.deepEqual(found.map((d) => d.getDay()), [1, 2, 3]);
  }
});
