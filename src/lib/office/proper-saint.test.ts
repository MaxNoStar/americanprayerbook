import assert from "node:assert/strict";
import { test } from "node:test";
import { getCollect, saintMemorialCollect } from "../../data/collects.ts";
import { PROPER_COLLECTS, properCollectOn, type ProperCollect } from "../../data/proper-collects.ts";
import { devotionalOn } from "../../data/sanctorale.ts";
import { liturgicalDay, officeCollects } from "./calendar.ts";
import { collectsAt, properLeads } from "./proper-saint.ts";

function at(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y!, m! - 1, d);
}

const saint: ProperCollect = { month: 1, day: 1, text: "O GOD. Amen.", source: "test", theme: "martyr" };
const marian: ProperCollect = { ...saint, theme: "marian" };
const leads = (iso: string, proper: ProperCollect = saint) => properLeads(liturgicalDay(at(iso)), proper);

test("a proper collect stands first on a weekday whose Collect is the Sunday’s or the season’s", () => {
  assert.equal(leads("2026-12-17"), true, "Thursday in Advent");
  assert.equal(leads("2027-03-17"), true, "Wednesday in Passion Week");
  assert.equal(leads("2027-02-12"), true, "Friday after Ash Wednesday");
  assert.equal(leads("2027-05-07"), true, "Friday after Ascension Day");
  assert.equal(leads("2026-12-30"), true, "in the octave of Christmas");
  assert.equal(leads("2026-08-15"), true, "a Saturday after Trinity");
});

test("a proper collect follows the day’s own on a Sunday, a Holy Day, and a weekday with a Collect of its own", () => {
  assert.equal(leads("2026-12-13"), false, "the Third Sunday in Advent");
  assert.equal(leads("2027-08-15"), false, "a Sunday after Trinity");
  assert.equal(leads("2026-12-21"), false, "St. Thomas");
  assert.equal(leads("2025-12-01"), false, "St. Andrew, transferred from Advent Sunday");
  assert.equal(leads("2026-12-26"), false, "St. Stephen");
  assert.equal(leads("2026-12-16"), false, "an Ember Day");
  assert.equal(leads("2027-05-03"), false, "a Rogation Day");
  assert.equal(leads("2027-05-06"), false, "Ascension Day");
  assert.equal(leads("2027-02-10"), false, "Ash Wednesday");
  assert.equal(leads("2027-03-22"), false, "Monday before Easter");
  assert.equal(leads("2027-03-29"), false, "Monday in Easter Week");
  assert.equal(leads("2026-07-04"), false, "Independence Day");
  assert.equal(leads("2026-11-26"), false, "Thanksgiving Day");
  assert.equal(properLeads(liturgicalDay(at("2026-12-17")), null), false, "no proper collect");
});

test("a day of the Blessed Virgin stands first on any Sunday, but not on a Holy Day", () => {
  assert.equal(leads("2027-08-15", marian), true);
  assert.equal(leads("2030-12-08", marian), true, "the Second Sunday in Advent");
  assert.equal(leads("2026-12-13", marian), true);
  assert.equal(leads("2026-12-21", marian), false);
  assert.equal(leads("2026-12-16", marian), false, "an Ember Day is not a Sunday");
});

test("with the devotional kalendar off, or no saint, the Collects are the day’s alone", () => {
  for (const iso of ["2026-12-13", "2026-12-17", "2026-12-12", "2027-08-15"]) {
    for (const office of ["mp", "ep"] as const) {
      const said = collectsAt(at(iso), office, null);
      const appointed = officeCollects(at(iso), office);
      assert.deepEqual(
        said.collects.map((c) => c.id),
        appointed.collects,
      );
      assert.deepEqual(said.eve, appointed.eve);
      assert.equal(said.saint, null);
    }
  }
});

/** Every devotional day of three years, at both offices. */
function* devotionalDays() {
  for (const d = new Date(2026, 0, 1); d.getFullYear() < 2029; d.setDate(d.getDate() + 1)) {
    const devotion = devotionalOn(d.getMonth() + 1, d.getDate());
    if (!devotion) continue;
    for (const office of ["mp", "ep"] as const) yield { date: new Date(d), office, devotion };
  }
}

test("a saint with no proper collect keeps the common collect after the Collect of the Day", () => {
  for (const { date, office, devotion } of devotionalDays()) {
    const said = collectsAt(date, office, devotion);
    if (said.saint?.proper) continue;
    const when = `${date.toDateString()} ${office}`;
    assert.deepEqual(said.collects.map((c) => c.id), officeCollects(date, office).collects, when);
    assert.deepEqual(said.saint?.section, [saintMemorialCollect(devotion.memorial, devotion.plural)], when);
    assert.equal(said.saint?.leads, false, when);
  }
});

test("a proper collect stands first, or follows the day’s, by the rule", () => {
  let first = 0;
  let after = 0;
  for (const { date, office, devotion } of devotionalDays()) {
    const said = collectsAt(date, office, devotion);
    const proper = said.saint?.proper;
    if (!proper) continue;
    const day = liturgicalDay(date);
    const appointed = officeCollects(date, office);
    const others = proper.others ? [saintMemorialCollect(proper.others.memorial, proper.others.plural)] : [];
    const when = `${date.toDateString()} ${office} ${devotion.name}`;
    assert.equal(said.saint!.leads, !appointed.eve && properLeads(day, proper), when);
    if (said.saint!.leads) {
      first++;
      assert.equal(said.collects[0]!.text, proper.text, when);
      assert.equal(said.collects[0]!.title, proper.title ?? devotion.name, when);
      const follow = day.isSunday ? appointed.collects : day.seasonalCollects;
      assert.deepEqual(said.collects.slice(1).map((c) => c.id), follow, when);
      assert.equal(said.eve, null, when);
      assert.deepEqual(said.saint!.section, others, when);
    } else {
      after++;
      assert.deepEqual(said.collects.map((c) => c.id), appointed.collects, when);
      assert.deepEqual(said.saint!.section, [proper.text, ...others], when);
    }
    // The text of the Collect of the Day is never lost, only moved.
    for (const c of said.collects.slice(said.saint!.leads ? 1 : 0)) assert.equal(c.text, getCollect(c.id).text, when);
  }
  if (PROPER_COLLECTS.length) assert.ok(first > 0 && after > 0, `${first} first, ${after} after`);
});

const kept = (iso: string, office: "mp" | "ep") => {
  const date = at(iso);
  return collectsAt(date, office, devotionalOn(date.getMonth() + 1, date.getDate()));
};
const ids = (said: ReturnType<typeof collectsAt>) => said.collects.map((c) => c.id);

test("Tuesday 8 December 2026, the Conception: her collect stands first, and the Advent collect follows", () => {
  const conception = properCollectOn(12, 8)!;
  for (const office of ["mp", "ep"] as const) {
    const said = kept("2026-12-08", office);
    assert.deepEqual(ids(said), ["saint-12-8", "advent-1"], office);
    assert.equal(said.collects[0]!.title, "The Conception of the Blessed Virgin Mary");
    assert.equal(said.collects[0]!.text, conception.text);
    assert.deepEqual(said.saint!.section, []);
  }
});

test("Sunday 13 December 2026, St. Lucy: the Sunday’s collect and the Advent collect, then hers", () => {
  for (const office of ["mp", "ep"] as const) {
    const said = kept("2026-12-13", office);
    assert.deepEqual(ids(said), ["advent-3", "advent-1"], office);
    assert.equal(said.saint!.leads, false);
    assert.deepEqual(said.saint!.section, [properCollectOn(12, 13)!.text]);
  }
});

test("Sunday 8 December 2030, the Conception: her collect, then the Sunday’s, then the Advent collect", () => {
  assert.deepEqual(ids(kept("2030-12-08", "mp")), ["saint-12-8", "advent-2", "advent-1"]);
  assert.deepEqual(ids(kept("2030-12-08", "ep")), ["saint-12-8", "advent-2", "advent-1"]);
});

test("Saturday 20 March 2027, St. Cuthbert: first in the morning, after the Sunday’s on the eve of Palm Sunday", () => {
  assert.deepEqual(ids(kept("2027-03-20", "mp")), ["saint-3-20", "ash-wednesday"]);
  const evening = kept("2027-03-20", "ep");
  assert.deepEqual(ids(evening), ["palm-sunday"]);
  assert.ok(evening.eve);
  assert.deepEqual(evening.saint!.section, [properCollectOn(3, 20)!.text]);
});

test("a shared day: the proper collect, then the common collect for the others the day remembers", () => {
  const said = kept("2026-11-17", "mp"); // a Tuesday after Trinity: St. Hugh, and St. Hilda
  assert.equal(said.collects[0]!.id, "saint-11-17");
  assert.deepEqual(said.saint!.section, [saintMemorialCollect("Saint Hilda")]);
  const sunday = kept("2030-11-17", "mp"); // the Twenty-fourth Sunday after Trinity
  assert.deepEqual(sunday.saint!.section, [properCollectOn(11, 17)!.text, saintMemorialCollect("Saint Hilda")]);
});
