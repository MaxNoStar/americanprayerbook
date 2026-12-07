import assert from "node:assert/strict";
import { test } from "node:test";
import { GLORIA_PATRI } from "../../data/liturgy.ts";
import { psalmRsvp } from "./psalm-rsvp.ts";

const psalm = (n: number, count: number) => ({
  heading: `Psalm ${n}`,
  verses: Array.from({ length: count }, (_, i) => ({
    book: "psa",
    chapter: n,
    verse: i + 1,
    text: `Verse ${i + 1} of Psalm ${n}.`,
  })),
});

test("each psalm is read on its own: its own verses, and no Gloria Patri", () => {
  const groups = [psalm(1, 6), psalm(2, 12)];
  const targets = groups.map(psalmRsvp);

  assert.equal(targets.length, 2);
  assert.deepEqual(
    targets.map((t) => t.title),
    ["Psalm 1", "Psalm 2"],
  );
  for (const [i, target] of targets.entries()) {
    assert.equal(target.subtitle, "The Psalms");
    assert.deepEqual(target.verses, groups[i].verses);
    assert.ok(!target.verses.some((v) => v.text === GLORIA_PATRI));
  }
});
