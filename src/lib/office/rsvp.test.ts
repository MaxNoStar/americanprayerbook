import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clampWpm,
  nextVerseIndex,
  orpIndex,
  pauseFor,
  prevVerseIndex,
  splitOrp,
  tokenizeVerses,
  verseKey,
  wordDelayMs,
} from "./rsvp.ts";

test("ORP sits just left of centre on typical words", () => {
  assert.equal(orpIndex("I"), 0);
  assert.equal(orpIndex("the"), 1);
  assert.equal(orpIndex("beginning"), 2);
  assert.equal(orpIndex("righteousness"), 3);
});

test("punctuation and long words dwell longer", () => {
  assert.ok(pauseFor("world.") > pauseFor("world"));
  assert.ok(pauseFor("Lord,") > 1);
  assert.ok(pauseFor("righteousness") > pauseFor("the"));
});

test("tokenizeVerses keeps verse numbers and splits on spaces", () => {
  const words = tokenizeVerses([
    { book: "jhn", chapter: 3, verse: 16, text: "For God so loved the world," },
    { book: "jhn", chapter: 3, verse: 17, text: "For God sent not his Son." },
  ]);
  assert.equal(words[0]?.verse, 16);
  assert.equal(words[words.length - 1]?.verse, 17);
  assert.ok(words.some((w) => w.text === "world,"));
  const loved = words.find((w) => w.text === "loved");
  assert.ok(loved);
  const bits = splitOrp(loved!);
  assert.equal(bits.before + bits.orp + bits.after, "loved");
  assert.equal(bits.orp.length, 1);
  assert.deepEqual(tokenizeVerses([]), []);
});

test("WPM is clamped and delay scales with speed", () => {
  assert.equal(clampWpm(80), 150);
  assert.equal(clampWpm(900), 700);
  const word = tokenizeVerses([{ book: "gen", chapter: 1, verse: 1, text: "God" }])[0]!;
  assert.ok(wordDelayMs(word, 200) > wordDelayMs(word, 400));
});

test("verse skip lands on the first word of a verse", () => {
  const words = tokenizeVerses([
    { book: "jhn", chapter: 3, verse: 16, text: "For God so loved" },
    { book: "jhn", chapter: 3, verse: 17, text: "For God sent" },
    { book: "jhn", chapter: 3, verse: 18, text: "He that believeth" },
  ]);
  const v16 = words.findIndex((w) => w.verse === 16);
  const v17 = words.findIndex((w) => w.verse === 17);
  const v18 = words.findIndex((w) => w.verse === 18);
  assert.equal(verseKey(words[v17]!), "jhn:3:17");
  assert.equal(prevVerseIndex(words, v17 + 1), v17);
  assert.equal(prevVerseIndex(words, v17), v16);
  assert.equal(nextVerseIndex(words, v16), v17);
  assert.equal(nextVerseIndex(words, v17), v18);
  assert.equal(nextVerseIndex(words, words.length - 1), words.length - 1);
  assert.equal(prevVerseIndex(words, 0), 0);
});

test("verse skip treats a new chapter as a new verse even when the number repeats", () => {
  const words = tokenizeVerses([
    { book: "psa", chapter: 23, verse: 6, text: "Surely goodness" },
    { book: "psa", chapter: 24, verse: 1, text: "The earth is" },
  ]);
  const second = words.findIndex((w) => w.chapter === 24);
  assert.ok(second > 0);
  assert.equal(nextVerseIndex(words, 0), second);
  assert.equal(prevVerseIndex(words, second), 0);
});
