import assert from "node:assert/strict";
import { test } from "node:test";
import { EMBER_PRAYERS_1662, RUBRICS_1662 } from "./liturgy-1662.ts";
import {
  OCCASIONAL_1662_ROYAL,
  OCCASIONAL_1662_US,
  OCCASIONAL_1928,
  occasionalCatalog,
  type OccasionalPrayer,
} from "./occasional-prayers.ts";

function distinctTitles(entries: readonly OccasionalPrayer[]): Set<string> {
  return new Set(entries.map((p) => p.title));
}

test("1928 and 1662 catalogs match exact Prayer Book counts and structure", () => {
  const prayers1928 = OCCASIONAL_1928.filter((p) => p.kind === "prayers");
  const tg1928 = OCCASIONAL_1928.filter((p) => p.kind === "thanksgivings");
  assert.equal(OCCASIONAL_1928.length, 46);
  assert.equal(prayers1928.length, 36);
  assert.equal(distinctTitles(prayers1928).size, 33);
  assert.equal(tg1928.length, 10);
  assert.equal(distinctTitles(tg1928).size, 10);

  for (const [label, list] of [
    ["1662 Royal", OCCASIONAL_1662_ROYAL],
    ["1662 US", OCCASIONAL_1662_US],
  ] as const) {
    const prayers = list.filter((p) => p.kind === "prayers");
    const tg = list.filter((p) => p.kind === "thanksgivings");
    assert.equal(list.length, 17, label);
    assert.equal(prayers.length, 10, label);
    assert.equal(distinctTitles(prayers).size, 8, label);
    assert.equal(tg.length, 7, label);
    assert.equal(distinctTitles(tg).size, 6, label);
  }
});

test("occasionalCatalog selects the right book and state-prayer list", () => {
  assert.equal(occasionalCatalog("1928"), OCCASIONAL_1928);
  assert.equal(occasionalCatalog("1928", "us"), OCCASIONAL_1928);
  assert.equal(occasionalCatalog("1928", "royal"), OCCASIONAL_1928);
  assert.equal(occasionalCatalog("1662"), OCCASIONAL_1662_US);
  assert.equal(occasionalCatalog("1662", "us"), OCCASIONAL_1662_US);
  assert.equal(occasionalCatalog("1662", "royal"), OCCASIONAL_1662_ROYAL);
});

test("1662 US replaces High Court of Parliament in-place with verbatim 1789/1928 Congress prayer", () => {
  assert.equal(OCCASIONAL_1662_ROYAL.length, OCCASIONAL_1662_US.length);
  const diffs: number[] = [];
  for (let i = 0; i < OCCASIONAL_1662_ROYAL.length; i++) {
    if (OCCASIONAL_1662_ROYAL[i] !== OCCASIONAL_1662_US[i]) {
      diffs.push(i);
    }
  }
  assert.deepEqual(diffs, [9]);

  const parliament = OCCASIONAL_1662_ROYAL[9]!;
  const congress1662 = OCCASIONAL_1662_US[9]!;
  const congress1928 = OCCASIONAL_1928.find((p) => p.id === "1928-congress");
  assert.ok(congress1928);

  assert.equal(parliament.id, "1662-parliament");
  assert.equal(parliament.title, "A Prayer for the High Court of Parliament");
  assert.equal(parliament.rubricBefore, "To be read during their Session.");
  assert.match(parliament.text, /most religious and gracious King/);
  assert.match(parliament.text, /our Sovereign and his Kingdoms/);
  assert.match(parliament.text, /These and all other necessaries/);

  assert.equal(congress1662.id, "1662-congress");
  assert.equal(congress1662.title, "A Prayer for Congress");
  assert.equal(congress1662.rubricBefore, "To be used during their Session.");
  assert.equal(congress1662.text, congress1928.text);
});

test("1662 Ember Week entries reuse exact EMBER_PRAYERS_1662 texts and carry autoTag", () => {
  assert.equal(
    OCCASIONAL_1928.filter((p) => p.autoTag !== undefined).length,
    0,
    "1928 carries no ember-1662 autoTag",
  );

  for (const list of [OCCASIONAL_1662_ROYAL, OCCASIONAL_1662_US]) {
    const tagged = list.filter((p) => p.autoTag === "ember-1662");
    assert.deepEqual(
      tagged.map((p) => p.id),
      ["1662-ember-1", "1662-ember-2"],
    );
    assert.equal(tagged[0]!.text, EMBER_PRAYERS_1662[0]!.text);
    assert.equal(tagged[1]!.text, EMBER_PRAYERS_1662[1]!.text);
    assert.equal(tagged[0]!.rubricBefore, RUBRICS_1662.emberWeeks);
    assert.equal(tagged[1]!.rubricBefore, RUBRICS_1662.emberWeeks);
  }
});

test("excluded texts are absent and Or this alternatives carry (I)/(II) labels and hints", () => {
  for (const list of [OCCASIONAL_1928, OCCASIONAL_1662_ROYAL, OCCASIONAL_1662_US]) {
    for (const p of list) {
      assert.doesNotMatch(p.title, /all Conditions of [Mm]en|General Thanksgiving|Bidding Prayer/i);
      assert.doesNotMatch(p.label, /all Conditions of [Mm]en|General Thanksgiving|Bidding Prayer/i);
      assert.doesNotMatch(p.text, /all sorts and conditions of men|Father of all mercies/i);
    }
  }
  for (const p of OCCASIONAL_1928) {
    assert.doesNotMatch(
      p.title,
      /Quiet Confidence|Mental Darkness|Birthday|Grace before Meat|For Guidance/i,
    );
  }

  const expected1928Alts = [
    "For Missions (I)",
    "For Missions (II)",
    "For Holy Orders (I)",
    "For Holy Orders (II)",
    "For Fruitful Seasons (I)",
    "For Fruitful Seasons (II)",
  ];
  assert.deepEqual(
    OCCASIONAL_1928.filter((p) => /\(I+\)$/.test(p.label)).map((p) => p.label),
    expected1928Alts,
  );
  for (const p of OCCASIONAL_1928.filter((e) => /\(I+\)$/.test(e.label))) {
    assert.ok(p.hint && p.hint.trim().length > 0, `${p.id} has hint`);
  }

  const expected1662Alts = [
    "In the time of Dearth and Famine (I)",
    "In the time of Dearth and Famine (II)",
    "In the Ember Weeks (I)",
    "In the Ember Weeks (II)",
    "For Deliverance from the Plague (I)",
    "For Deliverance from the Plague (II)",
  ];
  assert.deepEqual(
    OCCASIONAL_1662_ROYAL.filter((p) => /\(I+\)$/.test(p.label)).map((p) => p.label),
    expected1662Alts,
  );
  for (const p of OCCASIONAL_1662_ROYAL.filter((e) => /\(I+\)$/.test(e.label))) {
    assert.ok(p.hint && p.hint.trim().length > 0, `${p.id} has hint`);
  }
});

test("every occasional prayer obeys BCP drop-cap, curly apostrophe, Amen., and verbatim invariants", () => {
  for (const [name, list] of [
    ["1928", OCCASIONAL_1928],
    ["1662-royal", OCCASIONAL_1662_ROYAL],
    ["1662-us", OCCASIONAL_1662_US],
  ] as const) {
    const seen = new Set<string>();
    for (const p of list) {
      const where = `${name}:${p.id}`;
      assert.ok(!seen.has(p.id), `${where} duplicate id`);
      seen.add(p.id);
      assert.ok(p.title.trim().length > 0, `${where} empty title`);
      assert.ok(p.label.trim().length > 0, `${where} empty label`);
      assert.match(p.text, /^(O )?[A-Z]{2,}[,\s]/, `${where} drop-cap opening`);
      assert.ok(p.text.endsWith(" Amen."), `${where} ends with Amen.`);
      assert.doesNotMatch(p.text, /\s{2,}|\n/, `${where} stray whitespace`);

      for (const field of [p.title, p.label, p.hint, p.rubricBefore, p.rubricAfter, p.text]) {
        if (field === undefined) continue;
        assert.ok(field.trim().length > 0, `${where} blank optional field`);
        assert.doesNotMatch(field, /'/, `${where} straight apostrophe`);
      }
    }
  }

  // Spot-check verbatim markers and smoke-test anchors.
  const rain1928 = OCCASIONAL_1928.find((p) => p.id === "1928-rain");
  assert.ok(rain1928);
  assert.equal(rain1928.title, "For Rain");
  assert.equal(rain1928.label, "For Rain");
  assert.equal(rain1928.hint, undefined);
  assert.match(rain1928.text, /moderate rain and showers/);

  const sick1928 = OCCASIONAL_1928.find((p) => p.id === "1928-sick-person");
  assert.match(sick1928?.text ?? "", /\[N\.\]/);

  const prisoners1928 = OCCASIONAL_1928.find((p) => p.id === "1928-prisoners");
  assert.match(prisoners1928?.text ?? "", /\[especially those who are condemned to die\]/);

  const journey1928 = OCCASIONAL_1928.find((p) => p.id === "1928-tg-journey");
  assert.match(journey1928?.text ?? "", /\(or of his way\)/);

  const convention1928 = OCCASIONAL_1928.find((p) => p.id === "1928-convention");
  assert.match(
    convention1928?.rubricAfter ?? "",
    /now assembled \[or about to assemble\] in thy Name and Presence/,
  );

  // Pin 1662 Sealed Book heading ("Plague or Sickness", not "of Sickness").
  const plague1662 = OCCASIONAL_1662_ROYAL.find((p) => p.id === "1662-plague");
  assert.ok(plague1662);
  assert.equal(plague1662.title, "In the time of any common Plague or Sickness");
  assert.equal(plague1662.label, "In the time of any common Plague or Sickness");
});
