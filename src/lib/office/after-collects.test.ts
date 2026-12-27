import assert from "node:assert/strict";
import { test } from "node:test";
import * as L1662 from "../../data/liturgy-1662.ts";
import { afterCollects, namesPhrase } from "./after-collects.ts";
import { rubricPrinter, type Block } from "./blocks.ts";
import { sanitizeSettings } from "./settings.ts";

function flatten(block: Block): Block[] {
  return block.kind === "section" ? block.blocks.flatMap(flatten) : [block];
}

function headings(block: Block): string[] {
  return flatten(block)
    .filter((b): b is Extract<Block, { kind: "heading" }> => b.kind === "heading")
    .map((b) => b.text);
}

function rubrics(block: Block): string[] {
  return flatten(block)
    .filter((b): b is Extract<Block, { kind: "rubric" }> => b.kind === "rubric")
    .map((b) => b.text);
}

test("a prayer list is said as one phrase within the brackets", () => {
  assert.equal(namesPhrase([]), "");
  assert.equal(namesPhrase(["Anna"]), "Anna");
  assert.equal(namesPhrase(["Anna", "John"]), "Anna and John");
  assert.equal(
    namesPhrase(["Anna", "the harvest", "a safe journey home"]),
    "Anna, the harvest, and a safe journey home",
  );
  // An entry with its own comma or semicolon would run into the next one.
  assert.equal(namesPhrase(["Anna, my sister", "John"]), "Anna, my sister; and John");
  assert.equal(namesPhrase(["Anna, my sister", "John", "Mary"]), "Anna, my sister; John; and Mary");
  assert.equal(namesPhrase(["Anna; my sister", "John"]), "Anna; my sister; and John");
  // The prayer goes on after the list, so a stop typed at the end of an entry is dropped.
  assert.equal(namesPhrase(["a son born!", "the harvest."]), "a son born and the harvest");
  assert.equal(namesPhrase(["...", "Anna"]), "Anna");
  assert.equal(namesPhrase(["..."]), "");
});

test("1662 US Civil afterCollects omits Prayer for Congress and uses the US rubric", () => {
  const settings = sanitizeSettings({ prayerBook: "1662", statePrayers: "us", showRubrics: true });

  const mp = afterCollects("mp", settings, "ruler", rubricPrinter(true));
  assert.deepEqual(rubrics(mp), [L1662.RUBRICS_1662.afterCollectsMpUs]);
  assert.doesNotMatch(rubrics(mp)[0]!, /five Prayers/i);
  assert.deepEqual(headings(mp), [
    "A Prayer for The President of the United States, and all in Civil Authority",
    "A Prayer for the Clergy and People",
    "A Collect or Prayer for all Conditions of men",
    "A General Thanksgiving",
    "A Prayer of St. Chrysostom",
  ]);
  assert.equal(headings(mp).includes("A Prayer for Congress"), false);

  const ep = afterCollects("ep", settings, "ruler", rubricPrinter(true));
  assert.deepEqual(rubrics(ep), [L1662.RUBRICS_1662.afterCollectsEpUs]);
  assert.doesNotMatch(rubrics(ep)[0]!, /five Prayers/i);
  assert.deepEqual(headings(ep), [
    "A Prayer for The President of the United States, and all in Civil Authority",
    "A Prayer for the Clergy and People",
    "A Collect or Prayer for all Conditions of men",
    "A General Thanksgiving",
    "A Prayer of St. Chrysostom",
  ]);
  assert.equal(headings(ep).includes("A Prayer for Congress"), false);
});

test("1662 Royal afterCollects keeps King, Royal Family, and the verbatim five Prayers rubric", () => {
  const settings = sanitizeSettings({
    prayerBook: "1662",
    statePrayers: "royal",
    showRubrics: true,
  });

  const mp = afterCollects("mp", settings, "ruler", rubricPrinter(true));
  assert.deepEqual(rubrics(mp), [L1662.RUBRICS_1662.afterCollectsMp]);
  assert.match(rubrics(mp)[0]!, /five Prayers/);
  assert.deepEqual(headings(mp), [
    "A Prayer for the King’s Majesty",
    "A Prayer for the Royal Family",
    "A Prayer for the Clergy and People",
    "A Collect or Prayer for all Conditions of men",
    "A General Thanksgiving",
    "A Prayer of St. Chrysostom",
  ]);

  const ep = afterCollects("ep", settings, "ruler", rubricPrinter(true));
  assert.deepEqual(rubrics(ep), [L1662.RUBRICS_1662.afterCollectsEp]);
  assert.match(rubrics(ep)[0]!, /five Prayers/);
  assert.deepEqual(headings(ep), [
    "A Prayer for the King’s Majesty",
    "A Prayer for the Royal Family",
    "A Prayer for the Clergy and People",
    "A Collect or Prayer for all Conditions of men",
    "A General Thanksgiving",
    "A Prayer of St. Chrysostom",
  ]);
});
