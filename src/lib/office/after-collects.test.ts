import assert from "node:assert/strict";
import { test } from "node:test";
import * as Lit from "../../data/litany.ts";
import * as Lit1662 from "../../data/litany-1662.ts";
import * as L1662 from "../../data/liturgy-1662.ts";
import { afterCollects, namesPhrase } from "./after-collects.ts";
import { occasionalSlotKey, rubricPrinter, type Block } from "./blocks.ts";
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

test("occasionalSlotKey formats per-book, per-date, per-office keys", () => {
  assert.equal(occasionalSlotKey("1928", "2026-12-28", "mp"), "1928:2026-12-28:mp");
  assert.equal(occasionalSlotKey("1662", "2027-02-17", "ep"), "1662:2027-02-17:ep");
});

test("1928 prayers mode places pickers and checked occasional prayers in canonical rubrical order", () => {
  const settings = sanitizeSettings({
    prayerBook: "1928",
    afterCollects: "prayers",
    showRubrics: true,
  });

  // Deliberately unsorted, duplicated, and mixed with invalid/cross-book IDs.
  const selectedIds = [
    "1928-prisoners",
    "1928-rain",
    "1928-convention",
    "1928-congress",
    "1928-rain",
    "1662-rain",
    "not-a-prayer",
    "1928-tg-journey",
    "1928-tg-fruits",
  ];

  for (const office of ["mp", "ep"] as const) {
    const block = afterCollects(office, settings, "ruler", rubricPrinter(true), {
      occasionalIds: selectedIds,
    });
    if (block.kind !== "section") {
      throw new Error(`expected section block, got ${block.kind}`);
    }

    const top = block.blocks;
    const clergyIdx = top.findIndex(
      (b) => b.kind === "section" && headings(b).includes("A Prayer for the Clergy and People"),
    );
    const prayersPickerIdx = top.findIndex(
      (b) => b.kind === "occasional-picker" && b.slot === "prayers",
    );
    const prayersSectionIdx = top.findIndex(
      (b) => b.kind === "section" && b.id === "occasional-prayers",
    );
    const allCondIdx = top.findIndex(
      (b) => b.kind === "section" && headings(b).includes("A Prayer for all Conditions of Men"),
    );
    const genTgIdx = top.findIndex(
      (b) => b.kind === "section" && headings(b).includes("A General Thanksgiving"),
    );
    const tgPickerIdx = top.findIndex(
      (b) => b.kind === "occasional-picker" && b.slot === "thanksgivings",
    );
    const tgSectionIdx = top.findIndex(
      (b) => b.kind === "section" && b.id === "occasional-thanksgivings",
    );
    const chrysostomIdx = top.findIndex(
      (b) => b.kind === "section" && headings(b).includes("A Prayer of St. Chrysostom"),
    );

    assert.ok(clergyIdx >= 0, `${office}: clergy`);
    assert.equal(prayersPickerIdx, clergyIdx + 1, `${office}: prayers picker after clergy`);
    assert.equal(
      prayersSectionIdx,
      prayersPickerIdx + 1,
      `${office}: prayers section after picker`,
    );
    assert.equal(allCondIdx, prayersSectionIdx + 1, `${office}: all conditions after prayers`);
    assert.equal(genTgIdx, allCondIdx + 1, `${office}: general thanksgiving after all conditions`);
    assert.equal(tgPickerIdx, genTgIdx + 1, `${office}: thanksgivings picker after general tg`);
    assert.equal(tgSectionIdx, tgPickerIdx + 1, `${office}: thanksgivings section after picker`);
    assert.equal(chrysostomIdx, tgSectionIdx + 1, `${office}: chrysostom after thanksgivings`);

    const prayersPicker = top[prayersPickerIdx]!;
    if (prayersPicker.kind !== "occasional-picker") {
      throw new Error(`expected occasional-picker, got ${prayersPicker.kind}`);
    }
    assert.equal(prayersPicker.title, "Additional Prayers");
    assert.equal(prayersPicker.options.length, 36);
    assert.deepEqual(prayersPicker.selected, [
      "1928-congress",
      "1928-convention",
      "1928-rain",
      "1928-prisoners",
    ]);

    const tgPicker = top[tgPickerIdx]!;
    if (tgPicker.kind !== "occasional-picker") {
      throw new Error(`expected occasional-picker, got ${tgPicker.kind}`);
    }
    assert.equal(tgPicker.title, "Additional Thanksgivings");
    assert.equal(tgPicker.options.length, 10);
    assert.deepEqual(tgPicker.selected, ["1928-tg-fruits", "1928-tg-journey"]);

    const prayersSection = top[prayersSectionIdx]!;
    if (prayersSection.kind !== "section") {
      throw new Error(`expected section, got ${prayersSection.kind}`);
    }
    assert.equal(prayersSection.blocks.length, 4, `${office}: each checked prayer in own section`);
    for (const entry of prayersSection.blocks) {
      if (entry.kind !== "section") {
        throw new Error(`expected inner section wrapper, got ${entry.kind}`);
      }
      assert.equal(entry.id, undefined);
    }
    assert.deepEqual(headings(prayersSection), [
      "A Prayer for Congress",
      "A Prayer to be used at the Meetings of Convention",
      "For Rain",
      "For Prisoners",
    ]);
    // rubricBefore precedes Congress heading (not closing); rubricAfter follows Convention
    // with closing: true so print keeps it attached to its own prayer.
    const congressSection = prayersSection.blocks[0]!;
    if (congressSection.kind !== "section") {
      throw new Error(`expected congress section, got ${congressSection.kind}`);
    }
    const firstBlock = congressSection.blocks[0]!;
    if (firstBlock.kind !== "rubric") {
      throw new Error(`expected rubricBefore, got ${firstBlock.kind}`);
    }
    assert.equal(firstBlock.text, "To be used during their Session.");
    assert.equal(firstBlock.closing, undefined);

    const convSection = prayersSection.blocks[1]!;
    if (convSection.kind !== "section") {
      throw new Error(`expected convention section, got ${convSection.kind}`);
    }
    const convRubric = convSection.blocks.at(-1);
    if (!convRubric || convRubric.kind !== "rubric") {
      throw new Error(`expected trailing convention rubric, got ${convRubric?.kind}`);
    }
    assert.match(convRubric.text, /General or Diocesan Convention/);
    assert.equal(convRubric.closing, true);

    // Hiding rubrics omits rubricBefore and rubricAfter while keeping prayers.
    const hidden = afterCollects(
      office,
      { ...settings, showRubrics: false },
      "ruler",
      rubricPrinter(false),
      { occasionalIds: selectedIds },
    );
    assert.deepEqual(rubrics(hidden), []);
    assert.ok(headings(hidden).includes("A Prayer for Congress"));
    assert.ok(headings(hidden).includes("For Rain"));
  }
});

test("1928 litany, penitential, and both modes emit zero occasional pickers or prayers", () => {
  for (const mode of ["litany", "penitential", "both"] as const) {
    const settings = sanitizeSettings({ prayerBook: "1928", afterCollects: mode });
    for (const office of ["mp", "ep"] as const) {
      const block = afterCollects(office, settings, "ruler", rubricPrinter(true), {
        occasionalIds: ["1928-rain", "1928-tg-fruits"],
      });
      const flat = flatten(block);
      assert.equal(
        flat.some((b) => b.kind === "occasional-picker"),
        false,
        `${office} ${mode}: no picker`,
      );
      assert.equal(headings(block).includes("For Rain"), false, `${office} ${mode}: no prayer`);
      assert.equal(
        headings(block).some((h) => h.includes("Fruits of the Earth")),
        false,
        `${office} ${mode}: no thanksgiving`,
      );
    }
  }
});

test("1662 prayers mode swaps Parliament/Congress, orders canonically, and deduplicates Ember prayers", () => {
  // Royal mode: canonical order places "after any of the former" before Parliament.
  const royal = sanitizeSettings({
    prayerBook: "1662",
    statePrayers: "royal",
    afterCollects: "prayers",
    showRubrics: true,
  });
  const royalBlock = afterCollects("mp", royal, "ruler", rubricPrinter(true), {
    isEmberDay: false,
    occasionalIds: [
      "1662-parliament",
      "1662-after-former",
      "1662-ember-1",
      "1662-rain",
      "1662-congress", // ignored in Royal mode
      "1662-tg-plague-2",
    ],
  });
  if (royalBlock.kind !== "section") {
    throw new Error(`expected section, got ${royalBlock.kind}`);
  }
  const royalPrayersPicker = royalBlock.blocks.find(
    (b) => b.kind === "occasional-picker" && b.slot === "prayers",
  );
  if (!royalPrayersPicker || royalPrayersPicker.kind !== "occasional-picker") {
    throw new Error("expected royal prayers occasional-picker");
  }
  assert.deepEqual(royalPrayersPicker.selected, [
    "1662-rain",
    "1662-ember-1",
    "1662-after-former",
    "1662-parliament",
  ]);
  assert.equal(
    royalPrayersPicker.options.some((o) => o.includedToday === true),
    false,
    "non-Ember day marks no option includedToday",
  );
  const royalSection = royalBlock.blocks.find(
    (b) => b.kind === "section" && b.id === "occasional-prayers",
  );
  if (!royalSection || royalSection.kind !== "section") {
    throw new Error("expected #occasional-prayers section");
  }
  assert.deepEqual(headings(royalSection), [
    "For Rain",
    "In the Ember Weeks",
    "A Prayer that may be said after any of the former",
    "A Prayer for the High Court of Parliament",
  ]);

  // US Civil mode on an Ember Day: Ember options are marked includedToday and never doubled;
  // Congress replaces Parliament; Parliament ID is ignored.
  const us = sanitizeSettings({
    prayerBook: "1662",
    statePrayers: "us",
    afterCollects: "prayers",
    showRubrics: true,
  });
  const emberBlock = afterCollects("mp", us, "ruler", rubricPrinter(true), {
    isEmberDay: true,
    occasionalIds: ["1662-ember-1", "1662-ember-2", "1662-congress", "1662-parliament"],
  });
  if (emberBlock.kind !== "section") {
    throw new Error(`expected section, got ${emberBlock.kind}`);
  }
  const emberPickerIdx = emberBlock.blocks.findIndex(
    (b) => b.kind === "occasional-picker" && b.slot === "prayers",
  );
  const autoEmber2Idx = emberBlock.blocks.findIndex(
    (b) => b.kind === "section" && headings(b).includes("Or this"),
  );
  assert.ok(autoEmber2Idx >= 0 && emberPickerIdx === autoEmber2Idx + 1);
  const emberPicker = emberBlock.blocks[emberPickerIdx]!;
  if (emberPicker.kind !== "occasional-picker") {
    throw new Error(`expected occasional-picker, got ${emberPicker.kind}`);
  }
  assert.deepEqual(
    emberPicker.options.filter((o) => o.includedToday === true).map((o) => o.id),
    ["1662-ember-1", "1662-ember-2"],
  );
  assert.deepEqual(emberPicker.selected, ["1662-congress"]);
  // Auto Ember headings appear exactly once (not duplicated inside #occasional-prayers).
  assert.equal(headings(emberBlock).filter((h) => h === "In the Ember Weeks").length, 1);
  assert.equal(headings(emberBlock).filter((h) => h === "Or this").length, 1);
  assert.equal(headings(emberBlock).filter((h) => h === "A Prayer for Congress").length, 1);

  // 1662 EP always uses prayers mode even if settings.afterCollects is "litany".
  const epWithLitanySetting = afterCollects(
    "ep",
    { ...us, afterCollects: "litany" },
    "ruler",
    rubricPrinter(true),
    { occasionalIds: ["1662-rain"] },
  );
  assert.equal(
    flatten(epWithLitanySetting).filter((b) => b.kind === "occasional-picker").length,
    2,
  );
  assert.ok(headings(epWithLitanySetting).includes("For Rain"));

  // 1662 MP coerces "penitential" -> "prayers" (emits pickers) and "litany"/"both" -> "litany" (omits pickers).
  const mpPenitential = afterCollects(
    "mp",
    { ...us, afterCollects: "penitential" },
    "ruler",
    rubricPrinter(true),
    { occasionalIds: ["1662-rain"] },
  );
  assert.equal(
    flatten(mpPenitential).filter((b) => b.kind === "occasional-picker").length,
    2,
  );
  assert.ok(headings(mpPenitential).includes("For Rain"));

  for (const mode of ["litany", "both"] as const) {
    const mpLitany = afterCollects(
      "mp",
      { ...us, afterCollects: mode },
      "ruler",
      rubricPrinter(true),
      { isEmberDay: true, occasionalIds: ["1662-rain", "1662-tg-rain"] },
    );
    assert.equal(
      flatten(mpLitany).some((b) => b.kind === "occasional-picker"),
      false,
      `1662 MP ${mode}: no picker`,
    );
    assert.equal(headings(mpLitany).includes("For Rain"), false, `1662 MP ${mode}: no prayer`);
    assert.ok(
      headings(mpLitany).includes("In the Ember Weeks"),
      `1662 MP ${mode}: keeps automatic Ember prayers`,
    );
  }
});
