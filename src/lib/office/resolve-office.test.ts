import assert from "node:assert/strict";
import { test } from "node:test";
import { HYMNS, hymnFor } from "../../data/hymnal.ts";
import { resolveOffice } from "./lectionary.ts";
import { sanitizeSettings } from "./settings.ts";
import type { LectionaryId, OfficeId, ProperId, Settings } from "./types.ts";

const on = (y: number, m: number, d: number) => new Date(y, m - 1, d);

function resolved(date: Date, office: OfficeId, settings: Partial<Settings> = {}) {
  const { first, second, lessonSource, psalms, psalmSource, eve } = resolveOffice(date, office, {
    ...sanitizeSettings({}),
    ...settings,
  });
  const said = psalms.map((p) => (p.from ? `${p.psalm}:${p.from}-${p.to}` : String(p.psalm)));
  return { first, second, lessonSource, psalms: said, psalmSource, eve };
}

const lessons = (...args: Parameters<typeof resolved>) => {
  const { first, second } = resolved(...args);
  return [first, second];
};

// Wednesday 2 December 2026, in the week of the First Sunday in Advent.
const FERIA = on(2026, 12, 2);

test("a feria reads the table the reader has chosen", () => {
  assert.deepEqual(lessons(FERIA, "mp", { lectionary: "1928" }), ["Isaiah 2:6-19", "Mark 1:29-39"]);
  assert.deepEqual(lessons(FERIA, "ep", { lectionary: "1928" }), ["Isaiah 3:1-3, 8-15", "Revelation 5"]);
  assert.deepEqual(lessons(FERIA, "mp", { lectionary: "1662" }), ["Isaiah 16", "Acts 3"]);
  assert.deepEqual(lessons(FERIA, "mp", { lectionary: "1871" }), ["Isaiah 22:15-25", "1 Peter 4:7-19"]);
});

test("the psalter is chosen apart from the lessons", () => {
  for (const lectionary of ["1928", "1662", "1871"] as LectionaryId[]) {
    assert.deepEqual(resolved(FERIA, "mp", { lectionary, psalter: "30day" }).psalms, ["9", "10", "11"]);
    assert.deepEqual(resolved(FERIA, "mp", { lectionary, psalter: "1928" }).psalms, ["9"]);
  }
  // The thirty-first day repeats the thirtieth.
  const last = resolved(on(2026, 1, 31), "mp", { psalter: "30day" });
  assert.deepEqual(last.psalms, ["144", "145", "146"]);
  assert.equal(last.psalmSource, "30-day psalter · Day 30");
});

test("a Holy Day's own Lessons and Psalms take the place of the table's", () => {
  const christmas = on(2026, 12, 25);
  for (const lectionary of ["1928", "1662", "1871"] as LectionaryId[]) {
    assert.deepEqual(resolved(christmas, "mp", { lectionary, propers: "1928" }), {
      first: "Isaiah 9:2-7",
      second: "Luke 2:1-20",
      lessonSource: "1928 proper · Christmas Day",
      psalms: ["89:1-30"],
      psalmSource: "1928 proper psalms · Christmas Day",
      eve: null,
    });
    const of1662 = resolved(christmas, "mp", { lectionary, propers: "1662" });
    assert.deepEqual([of1662.first, of1662.second], ["Isaiah 9:1-7", "Luke 2:1-14"]);
    assert.deepEqual(of1662.psalms, ["19", "45", "85"]);
  }
});

test("without the proper Psalms, a Holy Day keeps its Lessons and says the Psalms of the month", () => {
  const christmas = resolved(on(2026, 12, 25), "mp", { psalter: "30day", useProperPsalms: false });
  assert.deepEqual([christmas.first, christmas.second], ["Isaiah 9:2-7", "Luke 2:1-20"]);
  assert.equal(christmas.psalmSource, "30-day psalter · Day 25");
});

test("the Eve of a Feast is read at Evening Prayer, with the 1928 propers only", () => {
  // Monday 29 November 2027, the eve of St. Andrew.
  const andrew = on(2027, 11, 29);
  const eve = resolved(andrew, "ep", { propers: "1928" });
  assert.equal(eve.eve, "Eve of St. Andrew");
  assert.deepEqual([eve.first, eve.second], ["Isaiah 49:1-6", "1 Corinthians 4:1-16"]);
  assert.deepEqual(eve.psalms, ["102:15-28", "117"]);

  assert.equal(resolved(andrew, "mp", { propers: "1928" }).eve, null);

  const without = resolved(andrew, "ep", { propers: "1662", psalter: "30day" });
  assert.equal(without.eve, null);
  assert.deepEqual([without.first, without.second], ["Isaiah 1:10-20", "Revelation 3:14-22"]);
});

test("the weekdays the 1662 Table of Proper Lessons names read them, with the 1662 propers", () => {
  // Easter 28 March 2027.
  const appointed: [string, Date, [string, string], [string, string]][] = [
    ["Wednesday before Easter", on(2027, 3, 24), ["Hosea 13", "John 11:45-57"], ["Hosea 14", "2 Timothy 2"]],
    ["Thursday before Easter", on(2027, 3, 25), ["Daniel 9", "John 13"], ["Jeremiah 31", "2 Timothy 3"]],
    ["Easter Even", on(2027, 3, 27), ["Zechariah 9", "Luke 23:50-56"], ["Exodus 13", "Hebrews 4"]],
    ["Monday in Easter Week", on(2027, 3, 29), ["Exodus 16", "Matthew 28"], ["Exodus 17", "Acts 3"]],
    ["Tuesday in Easter Week", on(2027, 3, 30), ["Exodus 20", "Luke 24:1-12"], ["Exodus 32", "1 Corinthians 15"]],
    ["Monday in Whitsun Week", on(2027, 5, 17), ["Genesis 11:1-9", "1 Corinthians 12"], ["Numbers 11:16-29", "1 Corinthians 14:1-25"]],
    ["Tuesday in Whitsun Week", on(2027, 5, 18), ["1 Samuel 19:18-24", "1 Thessalonians 5:12-23"], ["Deuteronomy 30", "1 John 4:1-13"]],
  ];
  for (const [day, date, mp, ep] of appointed) {
    const propers = "1662";
    assert.deepEqual(lessons(date, "mp", { lectionary: "1662", propers }), mp, day);
    assert.deepEqual(lessons(date, "ep", { lectionary: "1662", propers }), ep, day);
    // They are the 1662 propers, so they are read whichever table supplies the other days.
    for (const lectionary of ["1928", "1871"] as LectionaryId[]) {
      assert.equal(lessons(date, "mp", { lectionary, propers })[0], mp[0], `${day}, ${lectionary}`);
    }
  }

  // The other days keep the table, though they say the Sunday's Collect.
  assert.deepEqual(lessons(on(2027, 3, 31), "mp", { lectionary: "1662", propers: "1662" }), ["1 Samuel 3", "John 18"]);
  assert.deepEqual(lessons(on(2027, 5, 19), "mp", { lectionary: "1662", propers: "1662" }), ["2 Kings 20", "Matthew 17"]);
  // And none of it is read with the 1928 propers.
  assert.deepEqual(lessons(on(2027, 3, 29), "mp", { lectionary: "1662", propers: "1928" }), ["Ruth 3", "John 16"]);
});

test("every office of a year has Psalms, and both Lessons from the American table", () => {
  for (const propers of ["1928", "1662"] as ProperId[]) {
    for (let date = on(2026, 11, 29); date < on(2027, 11, 29); date.setDate(date.getDate() + 1)) {
      for (const office of ["mp", "ep"] as OfficeId[]) {
        const { first, second, psalms } = resolved(date, office, { lectionary: "1928", propers });
        assert.ok(first && second && psalms.length, `${date.toDateString()} ${office} ${propers}`);
      }
    }
  }
});

test("a hymn is appointed for every office, and not the same one morning and evening", () => {
  assert.equal(HYMNS.length, 563);
  for (let date = on(2026, 11, 29); date < on(2027, 11, 29); date.setDate(date.getDate() + 1)) {
    const { calendar } = resolveOffice(date, "mp", sanitizeSettings({}));
    const morning = hymnFor(date, "mp", calendar, null);
    const evening = hymnFor(date, "ep", calendar, null);
    assert.ok(morning && evening, date.toDateString());
    assert.notEqual(morning.n, evening.n, date.toDateString());
  }
});

test("the hymn of the evening before a Feast is the Feast's", () => {
  const andrew = on(2027, 11, 29);
  const { calendar } = resolveOffice(andrew, "ep", sanitizeSettings({}));
  assert.equal(hymnFor(andrew, "ep", calendar, null)?.section, "St. Andrew");
  assert.notEqual(hymnFor(andrew, "mp", calendar, null)?.section, "St. Andrew");
});
