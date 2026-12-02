import assert from "node:assert/strict";
import { test } from "node:test";
import { psalmsFor30Day } from "../../data/psalter-30.ts";
import { easterSunday, liturgicalDay } from "./calendar.ts";
import { namesPhrase, officeParts, officePsalms } from "./compact-office.ts";
import { sanitizeSettings } from "./settings.ts";

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const ordinary = { isFast: false };
// Everything an extra could be turned on by, so the shorter office has to turn it off.
const everything = sanitizeSettings({
  extraPrayers: true,
  hymns: true,
  devotionalKalendar: true,
  marianAnthems: true,
});
const short = (close?: "grace" | "reflect" | "prayers") =>
  sanitizeSettings({ ...everything, compactOffice: true, ...(close ? { compactClose: close } : {}) });

test("with the shorter office off, each office is the book as it stands", () => {
  for (const office of ["mp", "ep"] as const) {
    const p = officeParts(office, ordinary, everything);
    assert.equal(p.compact, false);
    assert.equal(p.penitence, true);
    assert.equal(p.longExhortation, true);
    assert.equal(p.openingSalutation, false);
    assert.equal(p.antiphon, true);
    assert.equal(p.psalmLimit, null);
    assert.equal(p.gloriaInExcelsis, true);
    assert.equal(p.hymns, true);
    assert.equal(p.mpSecondCanticle, true);
    assert.equal(p.lordsPrayerRubric, true);
    assert.equal(p.suffrages, office);
    assert.equal(p.devotion, true);
    assert.equal(p.fixedCollects, true);
    assert.equal(p.marianAnthem, true);
    assert.equal(p.afterCollects, true);
    assert.equal(p.reflection, false);
    assert.equal(p.closingPrayers, false);
  }
  const plain = sanitizeSettings({
    extraPrayers: false,
    hymns: false,
    devotionalKalendar: false,
    marianAnthems: false,
  });
  const p = officeParts("mp", ordinary, plain);
  assert.equal(p.longExhortation, false);
  assert.equal(p.hymns, false);
  assert.equal(p.devotion, false);
  assert.equal(p.marianAnthem, false);
});

test("the shorter office passes from the Sentence to the Lord's Prayer and adds nothing", () => {
  for (const office of ["mp", "ep"] as const) {
    const p = officeParts(office, ordinary, short());
    assert.equal(p.compact, true);
    assert.equal(p.penitence, false);
    assert.equal(p.openingSalutation, true);
    assert.equal(p.antiphon, false, "the Venite is said without its antiphon");
    assert.equal(p.psalmLimit, 1);
    assert.equal(p.gloriaInExcelsis, false);
    assert.equal(p.mpSecondCanticle, false);
    // The Lord's Prayer was said at the opening, so the rubric before the second is dropped.
    assert.equal(p.lordsPrayerRubric, false);
    // Nothing that is not in the 1928 office, whatever the other settings say.
    assert.equal(p.hymns, false);
    assert.equal(p.devotion, false);
    assert.equal(p.marianAnthem, false);
    assert.equal(p.fixedCollects, false);
    assert.equal(p.afterCollects, false);
  }
});

test("both shorter offices use the two Morning Prayer suffrages", () => {
  assert.equal(officeParts("mp", ordinary, short()).suffrages, "mp");
  assert.equal(officeParts("ep", ordinary, short()).suffrages, "mp");
});

test("on a fast-day morning the Confession is kept, with the short bidding", () => {
  for (const year of [2026, 2027, 2028]) {
    const ashWednesday = addDays(easterSunday(year), -46);
    const cal = liturgicalDay(ashWednesday);
    assert.equal(cal.isFast, true);
    const mp = officeParts("mp", cal, short());
    assert.equal(mp.penitence, true);
    assert.equal(mp.longExhortation, false, "the short bidding, even with the full exhortation chosen");
    assert.equal(mp.openingSalutation, false, "the office does not pass at once to the Lord's Prayer");
    assert.equal(mp.psalmLimit, 1);
    // Evening Prayer may pass to the Lord's Prayer on any day.
    const ep = officeParts("ep", cal, short());
    assert.equal(ep.penitence, false);
    assert.equal(ep.openingSalutation, true);
  }
  // A Friday is a fast too.
  const friday = liturgicalDay(new Date(2026, 11, 4));
  assert.equal(friday.isFast, true);
  assert.equal(officeParts("mp", friday, short()).penitence, true);
});

test("before the Grace: nothing, a time of reflection, or reflection and the two prayers", () => {
  const grace = officeParts("mp", ordinary, short("grace"));
  assert.equal(grace.reflection, false);
  assert.equal(grace.closingPrayers, false);
  const reflect = officeParts("ep", ordinary, short("reflect"));
  assert.equal(reflect.reflection, true);
  assert.equal(reflect.closingPrayers, false);
  const prayers = officeParts("mp", ordinary, short());
  assert.equal(prayers.reflection, true);
  assert.equal(prayers.closingPrayers, true, "reflection and prayers is the default");
});

test("the shorter office says the first appointed psalm; a Psalm 119 portion is one psalm", () => {
  const one = { psalmLimit: 1 };
  assert.deepEqual(officePsalms(psalmsFor30Day(1, "mp"), one), [{ psalm: 1 }]);
  assert.deepEqual(officePsalms(psalmsFor30Day(1, "ep"), one), [{ psalm: 6 }]);
  assert.deepEqual(officePsalms(psalmsFor30Day(25, "mp"), one), [{ psalm: 119, from: 33, to: 72 }]);
  const all = psalmsFor30Day(1, "mp");
  assert.equal(officePsalms(all, { psalmLimit: null }), all);
  assert.deepEqual(officePsalms([], one), []);
});

test("a prayer list is said as one phrase within the brackets", () => {
  assert.equal(namesPhrase([]), "");
  assert.equal(namesPhrase(["Anna"]), "Anna");
  assert.equal(namesPhrase(["Anna", "John"]), "Anna and John");
  assert.equal(namesPhrase(["Anna", "the harvest", "a safe journey home"]), "Anna, the harvest, and a safe journey home");
  // An entry with its own comma would run into the next one.
  assert.equal(namesPhrase(["Anna, my sister", "John"]), "Anna, my sister; and John");
  assert.equal(namesPhrase(["Anna, my sister", "John", "Mary"]), "Anna, my sister; John; and Mary");
  // The prayer goes on after the list, so a stop typed at the end of an entry is dropped.
  assert.equal(namesPhrase(["a son born!", "the harvest."]), "a son born and the harvest");
  assert.equal(namesPhrase(["...", "Anna"]), "Anna");
  assert.equal(namesPhrase(["..."]), "");
});
