import assert from "node:assert/strict";
import { test } from "node:test";
import { sanitizeSettings } from "./settings.ts";

test("unknown preference values fall back instead of being trusted", () => {
  // A stale lectionary used to fall through resolveOffice's if/else chain to
  // the 1662 tables rather than the 1928 default.
  assert.equal(sanitizeSettings({ lectionary: "1979" }).lectionary, "1928");
  assert.equal(sanitizeSettings({ psalter: "60day" }).psalter, "30day");
  assert.equal(sanitizeSettings({ translation: "esv" }).translation, "kjv");
  assert.equal(sanitizeSettings({ fontSize: "huge" }).fontSize, "md");
  assert.equal(sanitizeSettings({ creed: "athanasian" }).creed, "apostles");
  assert.equal(sanitizeSettings({ rsvpTheme: "neon" }).rsvpTheme, "parchment");
});

test("recognised values are kept", () => {
  const s = sanitizeSettings({
    lectionary: "1662",
    translation: "web",
    fontSize: "lg",
    psalmText: "bible",
    afterCollects: "litany",
    showRubrics: false,
    hymns: false,
    layReader: true,
  });
  assert.equal(s.lectionary, "1662");
  assert.equal(s.translation, "web");
  assert.equal(s.fontSize, "lg");
  assert.equal(s.psalmText, "bible");
  assert.equal(s.afterCollects, "litany");
  assert.equal(s.showRubrics, false);
  assert.equal(s.hymns, false);
  assert.equal(s.layReader, true);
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
  }
});
