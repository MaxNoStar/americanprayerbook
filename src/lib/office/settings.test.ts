import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isCustomTables,
  LIST_MAX_ITEMS,
  LIST_MAX_LENGTH,
  matchesRubric1662,
  matchesRubric1928,
  prayerBookPatch,
  restoreTablesPatch,
  rubric1662Preset,
  rubric1928Preset,
  sanitizeList,
  sanitizeSettings,
} from "./settings.ts";
import { THEME_IDS } from "./themes.ts";

test("unknown preference values fall back instead of being trusted", () => {
  // A stale lectionary used to fall through resolveOffice's if/else chain to
  // the 1662 tables rather than the 1928 default.
  assert.equal(sanitizeSettings({ prayerBook: "1979" }).prayerBook, "1928");
  assert.equal(sanitizeSettings({ lectionary: "1979" }).lectionary, "1928");
  assert.equal(sanitizeSettings({ psalter: "60day" }).psalter, "30day");
  assert.equal(sanitizeSettings({ translation: "esv" }).translation, "kjv");
  assert.equal(sanitizeSettings({ fontSize: "huge" }).fontSize, "md");
  assert.equal(sanitizeSettings({ creed: "athanasian" }).creed, "apostles");
  assert.equal(sanitizeSettings({ statePrayers: "parliament" }).statePrayers, "us");
  assert.equal(sanitizeSettings({ readingTradition: "broad" }).readingTradition, "traditional");
  assert.equal(sanitizeSettings({ theme: "sepia" }).theme, "auto");
  assert.equal(sanitizeSettings({ rsvpTheme: "neon" }).rsvpTheme, "parchment");
  assert.equal(sanitizeSettings({ rosaryView: "flat" }).rosaryView, "beads");
  assert.equal(sanitizeSettings({ rosaryColor: "gold" }).rosaryColor, "blue");
  assert.equal(sanitizeSettings({ rosaryFinish: "glass" }).rosaryFinish, "marble");
  assert.equal(sanitizeSettings({ rosaryMetal: "iron" }).rosaryMetal, "silver");
});

test("recognised values are kept", () => {
  const s = sanitizeSettings({
    prayerBook: "1662",
    lectionary: "1662",
    translation: "web",
    fontSize: "lg",
    psalmText: "bible",
    afterCollects: "litany",
    statePrayers: "royal",
    readingTradition: "anglo-catholic",
    showRubrics: false,
    hymns: false,
    layReader: true,
    rosaryView: "classic",
    rosaryColor: "garnet",
    rosaryFinish: "wood",
    rosaryMetal: "brass",
  });
  assert.equal(s.prayerBook, "1662");
  assert.equal(s.lectionary, "1662");
  assert.equal(s.translation, "web");
  assert.equal(s.fontSize, "lg");
  assert.equal(s.psalmText, "bible");
  assert.equal(s.afterCollects, "litany");
  assert.equal(s.statePrayers, "royal");
  assert.equal(s.readingTradition, "anglo-catholic");
  assert.equal(s.showRubrics, false);
  assert.equal(s.hymns, false);
  assert.equal(s.layReader, true);
  assert.equal(s.rosaryView, "classic");
  assert.equal(s.rosaryColor, "garnet");
  assert.equal(s.rosaryFinish, "wood");
  assert.equal(s.rosaryMetal, "brass");
});

test("all six reading themes are accepted and unknown theme values fall back to auto", () => {
  for (const theme of THEME_IDS) {
    assert.equal(sanitizeSettings({ theme }).theme, theme);
  }
  for (const invalid of ["sepia", "sage", "slate", "DARK", "", 42, null]) {
    assert.equal(sanitizeSettings({ theme: invalid }).theme, "auto");
  }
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
    assert.equal(s.prayerBook, "1928");
    assert.equal(s.lectionary, "1928");
    assert.equal(s.translation, "kjv");
    assert.equal(s.statePrayers, "us");
    assert.equal(s.theme, "auto");
    assert.equal(s.rsvpWpm, 300);
    // The office is said as a Priest says it unless a lay reader is chosen.
    assert.equal(s.layReader, false);
    assert.equal(s.rosaryView, "beads");
    assert.equal(s.rosaryColor, "blue");
    assert.equal(s.rosaryFinish, "marble");
    assert.equal(s.rosaryMetal, "silver");
    assert.deepEqual(s.intercessions, []);
    assert.deepEqual(s.thanksgivings, []);
  }
});

test("removed shorter-office keys are dropped by sanitizeSettings", () => {
  const s = sanitizeSettings({ compactOffice: true, compactClose: "prayers", lectionary: "1662" });
  assert.equal("compactOffice" in s, false);
  assert.equal("compactClose" in s, false);
  assert.equal(s.lectionary, "1662");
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
    prayerBook: "1662",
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
    statePrayers: "royal",
    marianAnthems: true,
    hymns: true,
    layReader: true,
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
    assert.equal(applied.prayerBook, "1928");
    assert.equal(applied.lectionary, "1928");
    assert.equal(applied.psalter, psalter);
    assert.equal(applied.psalmText, "bcp1928");
    assert.equal(applied.propers, "1928");
    assert.equal(applied.useProperPsalms, true);
    assert.equal(applied.devotionalKalendar, false);
    assert.equal(applied.officeReading, "off");
    assert.equal(applied.marianAnthems, false);
    assert.equal(applied.hymns, false);
    // Choices permitted by the 1928 rubrics and personal/display choices are preserved.
    assert.equal(applied.translation, "web");
    assert.equal(applied.statePrayers, "royal");
    assert.equal(applied.creed, "nicene");
    assert.equal(applied.afterCollects, "litany");
    assert.equal(applied.extraPrayers, false);
    assert.equal(applied.showRubrics, false);
    assert.equal(applied.layReader, true);
    assert.equal(applied.readingTradition, "anglo-catholic");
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
    assert.equal(matchesRubric1928({ ...applied, statePrayers: "us" }, psalter), true);
    // Changing any table or optional-addition setting moves off the preset.
    assert.equal(matchesRubric1928({ ...applied, prayerBook: "1662" }, psalter), false);
    assert.equal(matchesRubric1928({ ...applied, hymns: true }, psalter), false);
    assert.equal(matchesRubric1928({ ...applied, devotionalKalendar: true }, psalter), false);
    assert.equal(matchesRubric1928({ ...applied, lectionary: "1662" }, psalter), false);
  }
  // App defaults include devotional kalendar and hymns, so they do not match either strict preset.
  const defaults = sanitizeSettings({});
  assert.equal(matchesRubric1928(defaults, "1928"), false);
  assert.equal(matchesRubric1928(defaults, "30day"), false);
});

test("the 1662 office defaults apply 1662 tables and full office without overriding personal choices", () => {
  const custom = sanitizeSettings({
    prayerBook: "1928",
    translation: "web",
    lectionary: "1928",
    psalter: "1928",
    psalmText: "bible",
    propers: "1928",
    useProperPsalms: false,
    devotionalKalendar: true,
    officeReading: "both",
    readingTradition: "anglo-catholic",
    showRubrics: false,
    extraPrayers: false,
    statePrayers: "royal",
    marianAnthems: true,
    hymns: true,
    layReader: true,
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

  for (const lectionary of ["1662", "1871"] as const) {
    const applied = { ...custom, ...rubric1662Preset(lectionary) };
    assert.equal(matchesRubric1662(applied, lectionary), true);
    assert.equal(matchesRubric1662(applied, lectionary === "1662" ? "1871" : "1662"), false);
    assert.equal(matchesRubric1928(applied, "30day"), false);
    assert.equal(matchesRubric1928(applied, "1928"), false);
    assert.equal(applied.prayerBook, "1662");
    assert.equal(applied.lectionary, lectionary);
    assert.equal(applied.psalter, "30day");
    assert.equal(applied.psalmText, "bcp1928");
    assert.equal(applied.propers, "1662");
    assert.equal(applied.useProperPsalms, true);
    assert.equal(applied.devotionalKalendar, false);
    assert.equal(applied.officeReading, "off");
    assert.equal(applied.marianAnthems, false);
    assert.equal(applied.hymns, false);
    // State prayers, in-office choices, and personal/display choices are preserved.
    assert.equal(applied.translation, "web");
    assert.equal(applied.statePrayers, "royal");
    assert.equal(applied.creed, "nicene");
    assert.equal(applied.afterCollects, "litany");
    assert.equal(applied.extraPrayers, false);
    assert.equal(applied.showRubrics, false);
    assert.equal(applied.layReader, true);
    assert.equal(applied.readingTradition, "anglo-catholic");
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
    // Changing state prayers or personal/in-office choices keeps the preset matched.
    assert.equal(matchesRubric1662({ ...applied, statePrayers: "us" }, lectionary), true);
    assert.equal(matchesRubric1662({ ...applied, creed: "apostles" }, lectionary), true);
    assert.equal(matchesRubric1662({ ...applied, afterCollects: "both" }, lectionary), true);
    // Changing any table or optional-addition setting moves off the preset.
    assert.equal(matchesRubric1662({ ...applied, prayerBook: "1928" }, lectionary), false);
    assert.equal(matchesRubric1662({ ...applied, lectionary: "1928" }, lectionary), false);
    assert.equal(matchesRubric1662({ ...applied, psalter: "1928" }, lectionary), false);
    assert.equal(matchesRubric1662({ ...applied, psalmText: "bible" }, lectionary), false);
    assert.equal(matchesRubric1662({ ...applied, propers: "1928" }, lectionary), false);
    assert.equal(matchesRubric1662({ ...applied, useProperPsalms: false }, lectionary), false);
    assert.equal(matchesRubric1662({ ...applied, hymns: true }, lectionary), false);
    assert.equal(matchesRubric1662({ ...applied, devotionalKalendar: true }, lectionary), false);
    assert.equal(matchesRubric1662({ ...applied, officeReading: "mp" }, lectionary), false);
    assert.equal(matchesRubric1662({ ...applied, marianAnthems: true }, lectionary), false);
  }
  const defaults = sanitizeSettings({});
  assert.equal(matchesRubric1662(defaults, "1662"), false);
  assert.equal(matchesRubric1662(defaults, "1871"), false);
});

test("switching Prayer Books pairs the matching tables without wiping personal choices", () => {
  assert.deepEqual(prayerBookPatch("1662"), {
    prayerBook: "1662",
    lectionary: "1662",
    psalter: "30day",
    propers: "1662",
    useProperPsalms: true,
  });
  assert.deepEqual(prayerBookPatch("1928"), {
    prayerBook: "1928",
    lectionary: "1928",
    propers: "1928",
    useProperPsalms: true,
  });

  const base = sanitizeSettings({
    prayerBook: "1928",
    translation: "web",
    lectionary: "1928",
    psalter: "1928",
    psalmText: "bible",
    propers: "1928",
    useProperPsalms: false,
    devotionalKalendar: true,
    officeReading: "both",
    readingTradition: "anglo-catholic",
    showRubrics: false,
    extraPrayers: false,
    statePrayers: "royal",
    marianAnthems: true,
    hymns: true,
    layReader: true,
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

  const to1662 = { ...base, ...prayerBookPatch("1662") };
  assert.equal(to1662.prayerBook, "1662");
  assert.equal(to1662.lectionary, "1662");
  assert.equal(to1662.psalter, "30day");
  assert.equal(to1662.propers, "1662");
  assert.equal(to1662.useProperPsalms, true);
  assert.equal(to1662.hymns, true);
  assert.equal(to1662.devotionalKalendar, true);
  assert.equal(to1662.officeReading, "both");
  assert.equal(to1662.translation, "web");
  assert.equal(to1662.psalmText, "bible");
  assert.equal(to1662.statePrayers, "royal");
  assert.deepEqual(to1662.intercessions, ["Anna"]);
  assert.deepEqual(to1662.thanksgivings, ["the harvest"]);
  assert.equal(to1662.theme, "dark");
  assert.equal(to1662.fontSize, "lg");
  assert.equal(to1662.layReader, true);
  assert.equal(to1662.showRubrics, false);

  const backTo1928 = { ...to1662, psalter: "1928" as const, useProperPsalms: false };
  const switched1928 = { ...backTo1928, ...prayerBookPatch("1928") };
  assert.equal(switched1928.prayerBook, "1928");
  assert.equal(switched1928.lectionary, "1928");
  assert.equal(switched1928.psalter, "1928");
  assert.equal(switched1928.propers, "1928");
  assert.equal(switched1928.useProperPsalms, true);
  assert.equal(switched1928.hymns, true);
  assert.equal(switched1928.devotionalKalendar, true);
  assert.equal(switched1928.officeReading, "both");
  assert.equal(switched1928.statePrayers, "royal");
  assert.equal(switched1928.translation, "web");
  assert.equal(switched1928.layReader, true);
  assert.equal(switched1928.showRubrics, false);
});

test("isCustomTables and restoreTablesPatch detect and restore custom tables for 1928 and 1662", () => {
  // 1928 standard configurations
  const s1928 = sanitizeSettings({});
  assert.equal(isCustomTables(s1928), false);
  assert.equal(isCustomTables({ ...s1928, psalter: "1928", useProperPsalms: true }), false);
  // Lectionary psalter already includes proper psalms, so useProperPsalms: false is not custom.
  assert.equal(isCustomTables({ ...s1928, psalter: "1928", useProperPsalms: false }), false);
  // Psalm text and optional additions do not count as custom tables.
  assert.equal(
    isCustomTables({
      ...s1928,
      psalmText: "bible",
      devotionalKalendar: true,
      hymns: true,
      marianAnthems: true,
      officeReading: "both",
    }),
    false,
  );

  // 1928 custom table combinations
  assert.equal(isCustomTables({ ...s1928, psalter: "30day", useProperPsalms: false }), true);
  assert.equal(isCustomTables({ ...s1928, lectionary: "1662" }), true);
  assert.equal(isCustomTables({ ...s1928, lectionary: "1871" }), true);
  assert.equal(isCustomTables({ ...s1928, propers: "1662" }), true);

  // Restoring 1928 tables preserves psalter and optional additions.
  const custom1928 = sanitizeSettings({
    prayerBook: "1928",
    lectionary: "1662",
    psalter: "1928",
    propers: "1662",
    useProperPsalms: false,
    devotionalKalendar: true,
    hymns: true,
    marianAnthems: true,
    officeReading: "both",
    psalmText: "bible",
  });
  const patch1928 = restoreTablesPatch(custom1928);
  assert.deepEqual(patch1928, { lectionary: "1928", propers: "1928", useProperPsalms: true });
  const restored1928 = { ...custom1928, ...patch1928 };
  assert.equal(isCustomTables(restored1928), false);
  assert.equal(restored1928.psalter, "1928");
  assert.equal(restored1928.devotionalKalendar, true);
  assert.equal(restored1928.hymns, true);
  assert.equal(restored1928.marianAnthems, true);
  assert.equal(restored1928.officeReading, "both");
  assert.equal(restored1928.psalmText, "bible");

  // 1662 standard configurations (both 1662 and 1871 lessons are standard)
  const s1662 = sanitizeSettings({ ...prayerBookPatch("1662") });
  assert.equal(isCustomTables(s1662), false);
  assert.equal(isCustomTables({ ...s1662, lectionary: "1871" }), false);
  assert.equal(
    isCustomTables({
      ...s1662,
      psalmText: "bible",
      devotionalKalendar: true,
      hymns: true,
      marianAnthems: true,
      officeReading: "both",
    }),
    false,
  );

  // 1662 custom table combinations
  assert.equal(isCustomTables({ ...s1662, lectionary: "1928" }), true);
  assert.equal(isCustomTables({ ...s1662, psalter: "1928" }), true);
  assert.equal(isCustomTables({ ...s1662, propers: "1928" }), true);
  assert.equal(isCustomTables({ ...s1662, useProperPsalms: false }), true);

  // Restoring 1662 tables preserves 1871 lessons when active and leaves optional additions untouched.
  const custom1662Keep1871 = sanitizeSettings({
    prayerBook: "1662",
    lectionary: "1871",
    psalter: "1928",
    propers: "1928",
    useProperPsalms: false,
    devotionalKalendar: true,
    hymns: true,
    marianAnthems: true,
    officeReading: "both",
  });
  const patch1662Keep1871 = restoreTablesPatch(custom1662Keep1871);
  assert.deepEqual(patch1662Keep1871, {
    lectionary: "1871",
    psalter: "30day",
    propers: "1662",
    useProperPsalms: true,
  });
  const restored1662Keep1871 = { ...custom1662Keep1871, ...patch1662Keep1871 };
  assert.equal(isCustomTables(restored1662Keep1871), false);
  assert.equal(restored1662Keep1871.lectionary, "1871");
  assert.equal(restored1662Keep1871.devotionalKalendar, true);
  assert.equal(restored1662Keep1871.hymns, true);
  assert.equal(restored1662Keep1871.marianAnthems, true);
  assert.equal(restored1662Keep1871.officeReading, "both");

  // Restoring 1662 tables when American lectionary was chosen resets lessons to 1662.
  const custom1662From1928 = sanitizeSettings({
    prayerBook: "1662",
    lectionary: "1928",
    psalter: "1928",
    propers: "1928",
    useProperPsalms: false,
    hymns: true,
    officeReading: "ep",
  });
  const patch1662From1928 = restoreTablesPatch(custom1662From1928);
  assert.deepEqual(patch1662From1928, {
    lectionary: "1662",
    psalter: "30day",
    propers: "1662",
    useProperPsalms: true,
  });
  const restored1662From1928 = { ...custom1662From1928, ...patch1662From1928 };
  assert.equal(isCustomTables(restored1662From1928), false);
  assert.equal(restored1662From1928.hymns, true);
  assert.equal(restored1662From1928.officeReading, "ep");
});
