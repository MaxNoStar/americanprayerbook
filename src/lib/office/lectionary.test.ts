import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseLesson } from "./scripture.ts";
import type { DayOffice } from "./types.ts";

const lect = JSON.parse(
  readFileSync(new URL("../../data/lectionary-1662.json", import.meta.url), "utf8"),
) as Record<string, { mp: { first: string; second: string }; ep: { first: string; second: string } }>;

const lect1871 = JSON.parse(
  readFileSync(new URL("../../data/lectionary-1871.json", import.meta.url), "utf8"),
) as Record<string, { mp: { first: string; second: string }; ep: { first: string; second: string } }>;

test("1662 table is the original civil-year cycle (28 Aug EP = Hosea 7 and 1 John 5)", () => {
  const row = lect["08-28"];
  assert.ok(row);
  assert.equal(row.mp.first, "Hosea 5-6");
  assert.equal(row.mp.second, "Acts 26");
  assert.equal(row.ep.first, "Hosea 7");
  assert.equal(row.ep.second, "1 John 5");
});

test("1662 table covers the civil year and opens with Genesis / Matthew and Romans", () => {
  assert.equal(Object.keys(lect).length, 366);
  assert.equal(lect["01-02"]?.mp.first, "Genesis 1");
  assert.equal(lect["01-02"]?.mp.second, "Matthew 1");
  assert.equal(lect["01-02"]?.ep.first, "Genesis 2");
  assert.equal(lect["01-02"]?.ep.second, "Romans 1");
  assert.equal(lect["12-31"]?.mp.first, "Isaiah 65");
  assert.equal(lect["12-31"]?.ep.second, "Jude");
});

test("every 1662 lesson string parses to at least one verse range", () => {
  const failures: string[] = [];
  for (const [day, offices] of Object.entries(lect)) {
    for (const office of ["mp", "ep"] as const) {
      for (const field of ["first", "second"] as const) {
        const ref = offices[office][field];
        if (!ref) continue;
        const parsed = parseLesson(ref);
        if (!parsed.length) failures.push(`${day} ${office} ${field}: ${ref}`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test("1871 table is the revised civil-year cycle printed in later 1662 books", () => {
  assert.equal(Object.keys(lect1871).length, 366);
  assert.equal(lect1871["01-02"]?.mp.first, "Genesis 1:1-20");
  assert.equal(lect1871["01-02"]?.mp.second, "Matthew 1:18-25");
  assert.equal(lect1871["01-02"]?.ep.first, "Genesis 1:20-2:4");
  assert.equal(lect1871["01-02"]?.ep.second, "Acts 1");
  assert.equal(lect1871["12-25"]?.mp.first, "Isaiah 9:1-8");
  assert.equal(lect1871["12-25"]?.mp.second, "Luke 2:1-15");
  assert.ok(lect1871["02-29"]);
  assert.notEqual(lect1871["01-02"]?.mp.first, lect["01-02"]?.mp.first);
});

test("every 1871 lesson string parses to at least one verse range", () => {
  const failures: string[] = [];
  for (const [day, offices] of Object.entries(lect1871)) {
    for (const office of ["mp", "ep"] as const) {
      for (const field of ["first", "second"] as const) {
        const ref = offices[office][field];
        if (!ref) continue;
        const parsed = parseLesson(ref);
        if (!parsed.length) failures.push(`${day} ${office} ${field}: ${ref}`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

const lect1928 = JSON.parse(
  readFileSync(new URL("../../data/lectionary-1928.json", import.meta.url), "utf8"),
) as {
  holyDays: Array<{
    month: number;
    day: number;
    name: string;
    mp: { psalms: string[]; first: string; second: string };
    ep: { psalms: string[]; first: string; second: string };
  }>;
};

function holy(month: number, day: number) {
  return lect1928.holyDays.find((h) => h.month === month && h.day === day);
}

test("1928 feast lessons are the day’s morning and evening, not the eve shifted forward", () => {
  const luke = holy(10, 18);
  assert.ok(luke);
  assert.deepEqual(luke.mp.psalms, ["Ps 67", "Ps 96"]);
  assert.equal(luke.mp.first, "Isaiah 52:7-10");
  assert.equal(luke.mp.second, "Acts 1:1-8");
  assert.equal(luke.ep.first, "Ecclesiasticus 38:1-14");

  const mark = holy(4, 25);
  assert.ok(mark);
  assert.match(mark.name, /Mark/);

  const peter = holy(6, 29);
  assert.ok(peter);
  assert.equal(peter.mp.first, "Ezekiel 2:1-7");
  assert.doesNotMatch(peter.mp.first, /Malachi/);

  const andrew = holy(11, 30);
  assert.equal(andrew?.mp.first, "Isaiah 55:1-5");
  assert.equal(andrew?.mp.second, "John 1:35-42");

  const thomas = holy(12, 21);
  assert.equal(thomas?.mp.second, "John 14:1-7");
  const stephen = holy(12, 26);
  assert.match(stephen?.mp.second ?? "", /Acts 6/);
});

test("every 1928 holy-day lesson parses", () => {
  const failures: string[] = [];
  for (const h of lect1928.holyDays) {
    assert.equal(typeof h.day, "number", h.name);
    for (const office of ["mp", "ep"] as const) {
      for (const field of ["first", "second"] as const) {
        const ref = h[office][field];
        if (!ref) failures.push(`${h.name} ${office} ${field} empty`);
        else if (!parseLesson(ref).length) failures.push(`${h.name} ${office} ${field}: ${ref}`);
      }
      if (!h[office].psalms.length) failures.push(`${h.name} ${office} psalms empty`);
    }
  }
  assert.deepEqual(failures, []);
});

test("parseLesson handles combined and whole-book 1662 appointments", () => {
  const twoThree = parseLesson("2 John 1 & 3 John 1");
  assert.equal(twoThree.length, 2);
  assert.equal(twoThree[0]?.book, "2jn");
  assert.equal(twoThree[1]?.book, "3jn");
  const hos = parseLesson("Hosea 5-6");
  assert.equal(hos.length, 2);
  assert.equal(hos[0]?.chapter, 5);
  assert.equal(hos[1]?.chapter, 6);
  const phm = parseLesson("Philemon");
  assert.equal(phm[0]?.book, "phm");
  const bel = parseLesson("Bel and the Dragon");
  assert.equal(bel[0]?.book, "bel");
  const toEnd = parseLesson("Mark 5:21-end");
  assert.equal(toEnd[0]?.book, "mrk");
  assert.equal(toEnd[0]?.chapter, 5);
  assert.equal(toEnd[0]?.from, 21);
  assert.equal(toEnd[0]?.to, 999);
});

// ---- the American table, against the 1945 table it was transcribed from -------
//
// The transcription read a page that prints Morning and Evening side by side, and
// where the two columns did not line up, rows slid: a Monday's evening lessons
// became its morning's, the week's last evening fell off the end, and whole weeks
// sat half a row out. See docs/liturgical-questions.md.

const NEW_TESTAMENT = new Set([
  "mat", "mrk", "luk", "jhn", "act", "rom", "1co", "2co", "gal", "eph", "php", "col", "1th", "2th",
  "1ti", "2ti", "tit", "phm", "heb", "jas", "1pe", "2pe", "1jn", "2jn", "3jn", "jud", "rev",
]);

const ROWS_1928 = Object.entries(lect1928.weeks).flatMap(([week, days]) =>
  Object.entries(days as Record<string, DayOffice>).map(([day, row]) => ({ week, day, row })),
);

test("every week of the American table has all seven days, and only them", () => {
  // Christmastide alone is dated rather than weekly.
  const DATED = new Set(["christmas-week", "christmas-1", "christmas-2"]);
  const SEVEN = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  for (const [week, days] of Object.entries(lect1928.weeks)) {
    if (DATED.has(week)) continue;
    assert.deepEqual(Object.keys(days as object), SEVEN, week);
  }
});

test("every office in the American table has its psalms and both lessons", () => {
  const empty: string[] = [];
  for (const { week, day, row } of ROWS_1928) {
    for (const office of ["mp", "ep"] as const) {
      const o = row[office];
      if (!o.psalms.length) empty.push(`${week} ${day} ${office} psalms`);
      if (!o.first) empty.push(`${week} ${day} ${office} first`);
      if (!o.second) empty.push(`${week} ${day} ${office} second`);
    }
  }
  assert.deepEqual(empty, []);
});

test("the Old Testament for First Lessons, the New for Second", () => {
  // "The Old Testament is appointed for the First Lessons, and the New Testament
  // for the Second Lessons, at Morning and Evening Prayer throughout the year."
  // A row that has slid across a column breaks this first.
  const wrong: string[] = [];
  const check = (where: string, o: { first: string; second: string }) => {
    const first = parseLesson(o.first)[0]?.book;
    const second = parseLesson(o.second)[0]?.book;
    if (!first || NEW_TESTAMENT.has(first)) wrong.push(`${where} first: ${o.first}`);
    if (!second || !NEW_TESTAMENT.has(second)) wrong.push(`${where} second: ${o.second}`);
  };
  for (const { week, day, row } of ROWS_1928) {
    check(`${week} ${day} mp`, row.mp);
    check(`${week} ${day} ep`, row.ep);
  }
  for (const h of lect1928.holyDays) {
    check(`${h.name} mp`, h.mp);
    check(`${h.name} ep`, h.ep);
  }
  assert.deepEqual(wrong, []);
});

test("the rows that had slid read as the 1945 table prints them", () => {
  const row = (week: string, day: string) => (lect1928.weeks as Record<string, Record<string, DayOffice>>)[week]![day]!;

  // Rogation Monday to the Saturday after Ascension Day.
  assert.deepEqual(row("easter-5", "mon").mp, { psalms: ["Ps 104"], first: "Deuteronomy 8:1-11, 17-20", second: "Matthew 6:5-15" });
  assert.deepEqual(row("easter-5", "wed").ep, { psalms: ["Ps 99"], first: "Three Children 29-37", second: "Luke 24:44-53" });
  assert.deepEqual(row("easter-5", "thu").mp, { psalms: ["Ps 96"], first: "Daniel 7:9-10, 13-14", second: "Ephesians 4:1-16" });
  assert.deepEqual(row("easter-5", "thu").ep, { psalms: ["Ps 24", "Ps 47"], first: "Isaiah 33:5-6, 17, 20-22", second: "Hebrews 4:14-5:10" });
  assert.deepEqual(row("easter-5", "sat").ep, { psalms: ["Ps 8", "Ps 98"], first: "Jeremiah 23:5-8", second: "Acts 2:1-21" });

  // The week had no Thursday or Saturday, and its Monday held Tuesday's lessons.
  assert.deepEqual(row("septuagesima", "mon").mp, { psalms: ["Ps 123", "Ps 127"], first: "Genesis 1:1-19", second: "Mark 6:7-13" });
  assert.equal(row("septuagesima", "thu").mp.first, "Genesis 3");
  assert.equal(row("septuagesima", "sat").ep.first, "Amos 5:1-13");

  // The Saturdays before Advent, which used to repeat the Sunday.
  assert.deepEqual(row("3-before-advent", "sat").mp, { psalms: ["Ps 104"], first: "Malachi 3:16-4:6", second: "1 Peter 3:1-12" });
  assert.deepEqual(row("2-before-advent", "sat").ep, { psalms: ["Ps 99", "Ps 100"], first: "Wisdom 7:22-8:1", second: "Jude" });

  // The Third Week in Advent had no psalms at all.
  assert.deepEqual(row("advent-3", "wed").mp.psalms, ["Ps 1", "Ps 15"]);
});
