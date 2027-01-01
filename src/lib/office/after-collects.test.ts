import assert from "node:assert/strict";
import { test } from "node:test";
import * as Lit from "../../data/litany.ts";
import * as Lit1662 from "../../data/litany-1662.ts";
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

test("1928 and 1662 Litany end rubrics emit closing: true and omit when rubrics are hidden", () => {
  const settings1928 = sanitizeSettings({
    prayerBook: "1928",
    afterCollects: "litany",
    showRubrics: true,
  });
  const block1928 = afterCollects("mp", settings1928, "ruler", rubricPrinter(true));
  const rubrics1928 = flatten(block1928).filter(
    (b): b is Extract<Block, { kind: "rubric" }> => b.kind === "rubric",
  );
  const end1928 = rubrics1928.find((b) => b.text === Lit.LITANY_END_RUBRIC);
  assert.ok(end1928);
  assert.equal(end1928.closing, true);
  assert.equal(
    rubrics1928.find((b) => b.text === Lit.LITANY_RUBRIC)?.closing,
    undefined,
  );
  const hidden1928 = afterCollects(
    "mp",
    { ...settings1928, showRubrics: false },
    "ruler",
    rubricPrinter(false),
  );
  assert.deepEqual(rubrics(hidden1928), []);

  const settings1662 = sanitizeSettings({
    prayerBook: "1662",
    afterCollects: "litany",
    showRubrics: true,
  });
  const block1662 = afterCollects("mp", settings1662, "ruler", rubricPrinter(true));
  const rubrics1662 = flatten(block1662).filter(
    (b): b is Extract<Block, { kind: "rubric" }> => b.kind === "rubric",
  );
  const end1662 = rubrics1662.find((b) => b.text === Lit1662.LITANY_1662_END_RUBRIC);
  assert.ok(end1662);
  assert.equal(end1662.closing, true);
  assert.equal(
    rubrics1662.find((b) => b.text === Lit1662.LITANY_1662_RUBRIC)?.closing,
    undefined,
  );
  const hidden1662 = afterCollects(
    "mp",
    { ...settings1662, showRubrics: false },
    "ruler",
    rubricPrinter(false),
  );
  assert.deepEqual(rubrics(hidden1662), []);
});

test("1662 Ember Day Litany emits Ember Week prayers after #litany and before St. Chrysostom", () => {
  for (const statePrayers of ["us", "royal"] as const) {
    const settings = sanitizeSettings({
      prayerBook: "1662",
      statePrayers,
      afterCollects: "litany",
      showRubrics: true,
    });
    const block = afterCollects("mp", settings, "ruler", rubricPrinter(true), {
      isEmberDay: true,
    });
    if (block.kind !== "section") {
      throw new Error(`expected section block, got ${block.kind}`);
    }

    const top = block.blocks;
    const litanyIdx = top.findIndex((b) => b.kind === "section" && b.id === "litany");
    const emberRubricIdx = top.findIndex(
      (b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.emberWeeks,
    );
    const ember1Idx = top.findIndex(
      (b) => b.kind === "section" && headings(b).includes("In the Ember Weeks"),
    );
    const ember2Idx = top.findIndex(
      (b) => b.kind === "section" && headings(b).includes("Or this"),
    );
    const chrysostomIdx = top.findIndex(
      (b) => b.kind === "section" && headings(b).includes("A Prayer of St. Chrysostom"),
    );

    assert.ok(litanyIdx >= 0, `${statePrayers}: #litany present`);
    assert.ok(emberRubricIdx > litanyIdx, `${statePrayers}: Ember rubric follows #litany`);
    assert.ok(ember1Idx > emberRubricIdx, `${statePrayers}: first Ember prayer follows rubric`);
    assert.ok(ember2Idx > ember1Idx, `${statePrayers}: second Ember prayer follows first`);
    assert.ok(chrysostomIdx > ember2Idx, `${statePrayers}: Chrysostom follows Ember prayers`);

    assert.deepEqual(headings(block), [
      "The Litany",
      "In the Ember Weeks",
      "Or this",
      "A Prayer of St. Chrysostom",
    ]);
    const saidTexts = flatten(block)
      .filter((b): b is Extract<Block, { kind: "said" }> => b.kind === "said")
      .map((b) => b.text);
    for (const emberPrayer of L1662.EMBER_PRAYERS_1662) {
      assert.ok(saidTexts.includes(emberPrayer.text), `${statePrayers}: ${emberPrayer.title}`);
    }

    // With rubrics hidden, the Ember rubric is omitted while both Ember prayers remain in order.
    const hidden = afterCollects(
      "mp",
      { ...settings, showRubrics: false },
      "ruler",
      rubricPrinter(false),
      { isEmberDay: true },
    );
    assert.deepEqual(rubrics(hidden), []);
    assert.deepEqual(headings(hidden), [
      "The Litany",
      "In the Ember Weeks",
      "Or this",
      "A Prayer of St. Chrysostom",
    ]);

    // On a non-Ember Litany morning, Ember prayers are not emitted.
    const ordinary = afterCollects("mp", settings, "ruler", rubricPrinter(true), {
      isEmberDay: false,
    });
    assert.deepEqual(headings(ordinary), ["The Litany", "A Prayer of St. Chrysostom"]);
    assert.equal(rubrics(ordinary).includes(L1662.RUBRICS_1662.emberWeeks), false);
  }
});
