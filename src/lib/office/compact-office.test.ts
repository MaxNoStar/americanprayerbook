import assert from "node:assert/strict";
import { test } from "node:test";
import { psalmsFor30Day } from "../../data/psalter-30.ts";
import { namesPhrase, officeParts, officePsalms } from "./compact-office.ts";
import { sanitizeSettings } from "./settings.ts";

// Everything an extra could be turned on by, so the shorter office has to turn it off.
const everything = sanitizeSettings({
  extraPrayers: true,
  hymns: true,
  devotionalKalendar: true,
  marianAnthems: true,
  officeReading: "both",
});
const short = (close?: "grace" | "reflect" | "prayers") =>
  sanitizeSettings({ ...everything, compactOffice: true, ...(close ? { compactClose: close } : {}) });

test("with the shorter office off, each office is the book as it stands", () => {
  for (const office of ["mp", "ep"] as const) {
    const p = officeParts(office, everything);
    assert.equal(p.compact, false);
    assert.equal(p.penitence, true);
    assert.equal(p.longExhortation, true);
    assert.equal(p.passToVersicles, false);
    assert.equal(p.openingLordsPrayer, true);
    assert.equal(p.prayersLordsPrayer, false);
    assert.equal(p.antiphon, true);
    assert.equal(p.psalmLimit, null);
    assert.equal(p.gloriaInExcelsis, true);
    assert.equal(p.singleLesson, false);
    assert.equal(p.hymns, true);
    assert.equal(p.reading, true);
    assert.equal(p.suffrages, office);
    assert.equal(p.devotion, true);
    assert.equal(p.fixedCollects, "all");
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
  const p = officeParts("mp", plain);
  assert.equal(p.longExhortation, false);
  assert.equal(p.hymns, false);
  assert.equal(p.devotion, false);
  assert.equal(p.marianAnthem, false);
  assert.equal(p.reading, true);
  assert.equal(p.fixedCollects, "all");
});

test("the shorter office passes to the opening versicles, defers the Lord’s Prayer, and omits additions", () => {
  for (const office of ["mp", "ep"] as const) {
    const p = officeParts(office, short());
    assert.equal(p.compact, true);
    assert.equal(p.penitence, false);
    assert.equal(p.longExhortation, false);
    assert.equal(p.passToVersicles, true);
    assert.equal(p.openingLordsPrayer, false);
    assert.equal(p.prayersLordsPrayer, true);
    assert.equal(p.antiphon, false, "the Venite is said without its antiphon");
    assert.equal(p.psalmLimit, 1);
    assert.equal(p.gloriaInExcelsis, false);
    assert.equal(p.singleLesson, true);
    assert.equal(p.hymns, false);
    assert.equal(p.reading, false);
    assert.equal(p.devotion, false);
    assert.equal(p.fixedCollects, "office");
    assert.equal(p.marianAnthem, false);
    assert.equal(p.afterCollects, false);
  }
});

test("both shorter offices use the two Morning Prayer suffrages", () => {
  assert.equal(officeParts("mp", short()).suffrages, "mp");
  assert.equal(officeParts("ep", short()).suffrages, "mp");
});

test("before the Grace: nothing is the default, with reflection or reflection and the two prayers optional", () => {
  const defaultClose = officeParts("mp", short());
  assert.equal(defaultClose.reflection, false, "nothing before the Grace is the default");
  assert.equal(defaultClose.closingPrayers, false);
  const grace = officeParts("mp", short("grace"));
  assert.equal(grace.reflection, false);
  assert.equal(grace.closingPrayers, false);
  const reflect = officeParts("ep", short("reflect"));
  assert.equal(reflect.reflection, true);
  assert.equal(reflect.closingPrayers, false);
  const prayers = officeParts("mp", short("prayers"));
  assert.equal(prayers.reflection, true);
  assert.equal(prayers.closingPrayers, true);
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
