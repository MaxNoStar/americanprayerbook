import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LIST_MAX_ITEMS,
  LIST_MAX_LENGTH,
  matchesRubric1928,
  rubric1928Preset,
  sanitizeList,
  sanitizeSettings,
} from "./settings.ts";

test("unknown preference values fall back instead of being trusted", () => {
  // A stale lectionary used to fall through resolveOffice's if/else chain to
  // the 1662 tables rather than the 1928 default.
  assert.equal(sanitizeSettings({ lectionary: "1979" }).lectionary, "1928");
  assert.equal(sanitizeSettings({ psalter: "60day" }).psalter, "30day");
  assert.equal(sanitizeSettings({ translation: "esv" }).translation, "kjv");
  assert.equal(sanitizeSettings({ fontSize: "huge" }).fontSize, "md");
  assert.equal(sanitizeSettings({ creed: "athanasian" }).creed, "apostles");
  assert.equal(sanitizeSettings({ readingTradition: "broad" }).readingTradition, "traditional");
  assert.equal(sanitizeSettings({ rsvpTheme: "neon" }).rsvpTheme, "parchment");
  assert.equal(sanitizeSettings({ rosaryView: "flat" }).rosaryView, "beads");
  assert.equal(sanitizeSettings({ rosaryColor: "gold" }).rosaryColor, "blue");
  assert.equal(sanitizeSettings({ rosaryFinish: "glass" }).rosaryFinish, "marble");
  assert.equal(sanitizeSettings({ rosaryMetal: "iron" }).rosaryMetal, "silver");
});

test("recognised values are kept", () => {
  const s = sanitizeSettings({
    lectionary: "1662",
    translation: "web",
    fontSize: "lg",
    psalmText: "bible",
    afterCollects: "litany",
    readingTradition: "anglo-catholic",
    showRubrics: false,
    hymns: false,
    layReader: true,
    rosaryView: "classic",
    rosaryColor: "garnet",
    rosaryFinish: "wood",
    rosaryMetal: "brass",
  });
  assert.equal(s.lectionary, "1662");
  assert.equal(s.translation, "web");
  assert.equal(s.fontSize, "lg");
  assert.equal(s.psalmText, "bible");
  assert.equal(s.afterCollects, "litany");
  assert.equal(s.readingTradition, "anglo-catholic");
  assert.equal(s.showRubrics, false);
  assert.equal(s.hymns, false);
  assert.equal(s.layReader, true);
  assert.equal(s.rosaryView, "classic");
  assert.equal(s.rosaryColor, "garnet");
  assert.equal(s.rosaryFinish, "wood");
  assert.equal(s.rosaryMetal, "brass");
});

test("booleans are not coerced from strings or numbers", () => {
  assert.equal(sanitizeSettings({ showRubrics: "false" }).showRubrics, true);
  assert.equal(sanitizeSettings({ hymns: 0 }).hymns, true);
  assert.equal(sanitizeSettings({ layReader: "true" }).layReader, false);
});

test("reading speed is clamped to the range the reader offers", () => {
  assert.equal(sanitizeSettings({ rsvpWpm: 10 }).rsvpWpm, 100);
  assert.equal(sanitizeSettings({ rsvpWpm: 99999 }).rsvpWpm, 500);
  assert.equal(sanitizeSettings({ rsvpWpm: 320 }).rsvpWpm, 320);
  assert.equal(sanitizeSettings({ rsvpWpm: Number.NaN }).rsvpWpm, 300);
  assert.equal(sanitizeSettings({ rsvpWpm: "400" }).rsvpWpm, 300);
});

test("junk, null and missing input all give the defaults", () => {
  for (const input of [null, undefined, {}, { nonsense: true }, []]) {
    const s = sanitizeSettings(input);
    assert.equal(s.lectionary, "1928");
    assert.equal(s.translation, "kjv");
    assert.equal(s.rsvpWpm, 300);
    // The office is said as a Priest says it unless a lay reader is chosen.
    assert.equal(s.layReader, false);
    assert.equal(s.rosaryView, "beads");
    assert.equal(s.rosaryColor, "blue");
    assert.equal(s.rosaryFinish, "marble");
    assert.equal(s.rosaryMetal, "silver");
  }
});

test("the shorter office is off unless chosen, and ends with the Grace by default", () => {
  const d = sanitizeSettings({});
  assert.equal(d.compactOffice, false);
  assert.equal(d.compactClose, "grace");
  assert.deepEqual(d.intercessions, []);
  assert.deepEqual(d.thanksgivings, []);
  const s = sanitizeSettings({ compactOffice: true, compactClose: "reflect" });
  assert.equal(s.compactOffice, true);
  assert.equal(s.compactClose, "reflect");
  assert.equal(sanitizeSettings({ compactClose: "prayers" }).compactClose, "prayers");
  assert.equal(sanitizeSettings({ compactOffice: "yes" }).compactOffice, false);
  assert.equal(sanitizeSettings({ compactClose: "litany" }).compactClose, "grace");
});

test("prayer lists keep only real names, trimmed, once each, within bounds", () => {
  assert.deepEqual(sanitizeList(["  Anna ", "", "  ", 7, null, "Anna", "the  harvest"]), ["Anna", "the harvest"]);
  assert.deepEqual(sanitizeList("Anna"), []);
  assert.deepEqual(sanitizeList({ 0: "Anna" }), []);
  assert.equal(sanitizeList(["x".repeat(500)])[0]!.length, LIST_MAX_LENGTH);
  const many = Array.from({ length: 80 }, (_, i) => `name ${i}`);
  assert.equal(sanitizeList(many).length, LIST_MAX_ITEMS);
  const s = sanitizeSettings({ thanksgivings: ["a safe journey"], intercessions: "not a list" });
  assert.deepEqual(s.thanksgivings, ["a safe journey"]);
  assert.deepEqual(s.intercessions, []);
});

test("the 1928 office defaults apply 1928 tables and full office without overriding in-office or personal choices", () => {
  const custom = sanitizeSettings({
    translation: "web",
    lectionary: "1662",
    psalter: "30day",
    psalmText: "bible",
    propers: "1662",
    useProperPsalms: false,
    devotionalKalendar: true,
    officeReading: "both",
    readingTradition: "anglo-catholic",
    showRubrics: false,
    extraPrayers: false,
    marianAnthems: true,
    hymns: true,
    layReader: true,
    compactOffice: true,
    compactClose: "prayers",
    intercessions: ["Anna"],
    thanksgivings: ["the harvest"],
    creed: "nicene",
    afterCollects: "litany",
    theme: "dark",
    fontSize: "lg",
    rsvpWpm: 450,
    rsvpTheme: "lamp",
    rosaryView: "classic",
    rosaryColor: "garnet",
    rosaryFinish: "wood",
    rosaryMetal: "brass",
  });

  for (const psalter of ["1928", "30day"] as const) {
    const applied = { ...custom, ...rubric1928Preset(psalter) };
    assert.equal(matchesRubric1928(applied, psalter), true);
    assert.equal(matchesRubric1928(applied, psalter === "1928" ? "30day" : "1928"), false);
    assert.equal(applied.lectionary, "1928");
    assert.equal(applied.psalter, psalter);
    assert.equal(applied.psalmText, "bcp1928");
    assert.equal(applied.propers, "1928");
    assert.equal(applied.useProperPsalms, true);
    assert.equal(applied.devotionalKalendar, false);
    assert.equal(applied.officeReading, "off");
    assert.equal(applied.marianAnthems, false);
    assert.equal(applied.hymns, false);
    assert.equal(applied.compactOffice, false);
    // Choices permitted by the 1928 rubrics and personal/display choices are preserved.
    assert.equal(applied.translation, "web");
    assert.equal(applied.creed, "nicene");
    assert.equal(applied.afterCollects, "litany");
    assert.equal(applied.extraPrayers, false);
    assert.equal(applied.showRubrics, false);
    assert.equal(applied.layReader, true);
    assert.equal(applied.readingTradition, "anglo-catholic");
    assert.equal(applied.compactClose, "prayers");
    assert.deepEqual(applied.intercessions, ["Anna"]);
    assert.deepEqual(applied.thanksgivings, ["the harvest"]);
    assert.equal(applied.theme, "dark");
    assert.equal(applied.fontSize, "lg");
    assert.equal(applied.rsvpWpm, 450);
    assert.equal(applied.rsvpTheme, "lamp");
    assert.equal(applied.rosaryView, "classic");
    assert.equal(applied.rosaryColor, "garnet");
    assert.equal(applied.rosaryFinish, "wood");
    assert.equal(applied.rosaryMetal, "brass");
    // Changing an in-office 1928 choice keeps the preset matched.
    assert.equal(matchesRubric1928({ ...applied, creed: "apostles" }, psalter), true);
    assert.equal(matchesRubric1928({ ...applied, afterCollects: "both" }, psalter), true);
    // Changing any table, full-office, or optional-addition setting moves off the preset.
    assert.equal(matchesRubric1928({ ...applied, hymns: true }, psalter), false);
    assert.equal(matchesRubric1928({ ...applied, devotionalKalendar: true }, psalter), false);
    assert.equal(matchesRubric1928({ ...applied, compactOffice: true }, psalter), false);
    assert.equal(matchesRubric1928({ ...applied, lectionary: "1662" }, psalter), false);
  }
  // App defaults include devotional kalendar and hymns, so they do not match either strict preset.
  const defaults = sanitizeSettings({});
  assert.equal(matchesRubric1928(defaults, "1928"), false);
  assert.equal(matchesRubric1928(defaults, "30day"), false);
});
