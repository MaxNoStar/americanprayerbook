import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Homily, HomilyMeta } from "../../data/homilies.ts";
import { homilyToVerses, partParagraphs, roman, splitSentences } from "./homilies.ts";
import { nextVerseIndex, tokenizeVerses } from "./rsvp.ts";

function loadManifest(): HomilyMeta[] {
  return JSON.parse(
    readFileSync(new URL("../../../public/homilies/manifest.json", import.meta.url), "utf8"),
  ) as HomilyMeta[];
}

function loadHomilyFile(id: string): Homily {
  return JSON.parse(
    readFileSync(new URL(`../../../public/homilies/${id}.json`, import.meta.url), "utf8"),
  ) as Homily;
}

test("the two Books of Homilies are twelve and twenty-one", () => {
  const catalog = loadManifest();
  assert.equal(catalog.length, 33);
  assert.equal(catalog.filter((h) => h.book === 1).length, 12);
  assert.equal(catalog.filter((h) => h.book === 2).length, 21);
  assert.equal(catalog[0]!.id, "1-01");
  assert.equal(catalog[12]!.id, "2-01");
  assert.equal(catalog[32]!.id, "2-21");
  assert.match(catalog[0]!.title, /Holy Scripture/);
  assert.match(catalog[24]!.title, /Passion/);
  assert.match(catalog[32]!.title, /Rebellion/);
});

test("Passion is one homily in two parts, and Rogation keeps the perambulation exhortation", () => {
  const passion = loadHomilyFile("2-13");
  assert.equal(passion.parts.length, 2);
  assert.match(passion.parts[0]!.paragraphs[0]!, /well-beloved in Christ/);
  assert.ok(passion.parts[1]!.paragraphs.length >= 2);
  const rogation = loadHomilyFile("2-17");
  assert.equal(rogation.parts.length, 4);
  assert.match(rogation.parts[3]!.title, /Exhortation/);
  const rebellion = loadHomilyFile("2-21");
  assert.equal(rebellion.parts.length, 6);
  const last = rebellion.parts[5]!.paragraphs.join(" ");
  assert.match(last, /Thanksgiving for the Suppression/i);
});

test("homily text has no long s and begins as the 1687 books do", () => {
  const first = loadHomilyFile("1-01");
  const blob = first.parts.flatMap((p) => p.paragraphs).join("\n");
  assert.equal(blob.includes("\u017f"), false);
  assert.match(first.parts[0]!.paragraphs[0]!, /^UNto a Christian Man/);
  assert.match(blob, /Jesus Christ/);
});

test("splitSentences keeps St. and Matt. together and breaks at a full stop", () => {
  const bits = splitSentences(
    "See St. Augustine. Therefore as many as be desirous must read Matt. 4. And then they shall live.",
  );
  assert.equal(bits.length, 3);
  assert.match(bits[0]!, /St\. Augustine\.$/);
  assert.match(bits[1]!, /Matt\. 4\.$/);
  assert.match(bits[2]!, /shall live\.$/);
});

test("homily RSVP units skip by sentence and keep the part number", () => {
  const homily = loadHomilyFile("2-03");
  const verses = homilyToVerses(homily);
  assert.ok(verses.length > homily.parts[0]!.paragraphs.length);
  assert.ok(verses.every((v) => v.book === "2-03"));
  const words = tokenizeVerses(verses);
  assert.ok(words.length > 50);
  const second = nextVerseIndex(words, 0);
  assert.ok(second > 0);
  assert.equal(words[second]!.verse, verses[1]!.verse);
});

test("each homily has parts matching the catalog, in the 1687 English", () => {
  const catalog = loadManifest();
  for (const meta of catalog) {
    const h = loadHomilyFile(meta.id);
    assert.equal(h.parts.length, meta.parts);
    for (const part of h.parts) {
      assert.equal("modern" in part, false, meta.id);
      assert.ok(part.paragraphs.every((p) => p.trim().length > 0), meta.id);
    }
  }
  const first = loadHomilyFile("1-01");
  assert.match(partParagraphs(first.parts[0]!)[0]!, /^UNto a Christian Man/);
  const verses = homilyToVerses(first, 1);
  assert.ok(verses.length > 5);
  assert.match(verses[0]!.text, /Christian Man/);
});

test("roman numerals match the Articles jump bar", () => {
  assert.equal(roman(1), "I");
  assert.equal(roman(9), "IX");
  assert.equal(roman(21), "XXI");
  assert.equal(roman(35), "XXXV");
});
