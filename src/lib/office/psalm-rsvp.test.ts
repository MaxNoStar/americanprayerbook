import assert from "node:assert/strict";
import { test } from "node:test";
import { GLORIA_PATRI } from "../../data/liturgy.ts";
import { psalmRsvp } from "./psalm-rsvp.ts";
import { tokenizeVerses } from "./rsvp.ts";

const psalm = (n: number, count: number) => ({
  heading: `Psalm ${n}`,
  verses: Array.from({ length: count }, (_, i) => ({
    book: "psa",
    chapter: n,
    verse: i + 1,
    text: `Verse ${i + 1} of Psalm ${n}.`,
  })),
});

test("each psalm is read on its own, and ends with the Gloria Patri", () => {
  const groups = [psalm(1, 6), psalm(2, 12)];
  const targets = groups.map(psalmRsvp);

  assert.equal(targets.length, 2);
  assert.deepEqual(
    targets.map((t) => t.title),
    ["Psalm 1", "Psalm 2"],
  );
  for (const [i, target] of targets.entries()) {
    assert.equal(target.subtitle, "The Psalms");
    // The psalm itself, whole, and nothing of the other.
    assert.deepEqual(target.verses.slice(0, -1), groups[i].verses);
    const last = target.verses.at(-1);
    assert.equal(last?.text, GLORIA_PATRI);
    assert.equal(last?.chapter, groups[i].verses[0].chapter);
  }
});

test("the reader shows where it is: a verse, then the Gloria Patri", () => {
  const target = psalmRsvp({ heading: "Psalm 119:1–8", verses: psalm(119, 8).verses });
  const words = tokenizeVerses(target.verses);
  assert.equal(target.placeLabel(words[0]), "v. 1");
  assert.equal(target.placeLabel(words.at(-1)!), "Gloria Patri");
  assert.equal(words.at(-1)?.text, "Amen.");
});

test("a psalm that could not be found is given no Gloria to read alone", () => {
  assert.deepEqual(psalmRsvp({ heading: "Psalm 151", verses: [] }).verses, []);
});
