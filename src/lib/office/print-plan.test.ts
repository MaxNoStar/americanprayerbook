import assert from "node:assert/strict";
import { test } from "node:test";
import type { LoadedVerse } from "./bible.ts";
import { FIRST_CHOICES, type Block } from "./blocks.ts";
import {
  buildPrintDocuments,
  buildPrintSlots,
  clampPrintDays,
  collectAsyncNeeds,
  defaultPrintOptions,
  formatPrintTitle,
  lessonNeedKey,
  PRINT_MAX_DAYS,
  PRINT_MIN_DAYS,
  psalmNeedKey,
  type PrintDocumentSpec,
  type PrintSlot,
} from "./print-plan.ts";
import {
  preloadOfficeContent,
  type PreloadDeps,
  type PreloadProgress,
  type PsalmGroup,
} from "./print-preload.ts";
import type { Reading } from "./readings.ts";
import { rubric1662Preset, sanitizeSettings } from "./settings.ts";

const on = (y: number, m: number, d: number) => new Date(y, m - 1, d);

function flattenBlocks(blocks: readonly Block[]): Block[] {
  const out: Block[] = [];
  for (const block of blocks) {
    out.push(block);
    if (block.kind === "section") out.push(...flattenBlocks(block.blocks));
  }
  return out;
}

function makeReading(id: string): Reading {
  return {
    id,
    author: "St. Ambrose",
    authorNote: "Bishop of Milan",
    work: "Exposition of the Gospel of Luke",
    locator: "Book I",
    title: `Reading ${id}`,
    scripture: "Luke 1",
    uses: [],
    tradition: "both",
    year: 1900,
    translator: "",
    edition: "Public domain edition",
    sourceUrl: "",
    source: "Public domain",
    parts: [{ n: 1, title: "", paragraphs: ["Text of the reading."] }],
  };
}

function makeSpec(slot: PrintSlot, blocks: Block[]): PrintDocumentSpec {
  return {
    slot,
    document: {
      heading: { day: "Test Day", eve: null, saint: null, observance: null, color: "green" },
      blocks,
    },
  };
}

test("clampPrintDays and defaultPrintOptions handle bounds, rounding, and non-finite inputs", () => {
  assert.equal(PRINT_MIN_DAYS, 2);
  assert.equal(PRINT_MAX_DAYS, 14);

  assert.equal(clampPrintDays(2), 2);
  assert.equal(clampPrintDays(7), 7);
  assert.equal(clampPrintDays(14), 14);
  assert.equal(clampPrintDays(1), 2);
  assert.equal(clampPrintDays(0), 2);
  assert.equal(clampPrintDays(-5), 2);
  assert.equal(clampPrintDays(15), 14);
  assert.equal(clampPrintDays(999), 14);
  assert.equal(clampPrintDays(3.4), 3);
  assert.equal(clampPrintDays(3.6), 4);
  assert.equal(clampPrintDays(Number.NaN), 7);
  assert.equal(clampPrintDays(Number.POSITIVE_INFINITY), 7);
  assert.equal(clampPrintDays(Number.NEGATIVE_INFINITY), 7);

  assert.deepEqual(defaultPrintOptions(true), {
    scope: "current",
    days: 7,
    rangeOffices: "both",
    layout: "standard",
    ink: "rubric",
    showRubrics: true,
  });
  assert.deepEqual(defaultPrintOptions(false), {
    scope: "current",
    days: 7,
    rangeOffices: "both",
    layout: "standard",
    ink: "rubric",
    showRubrics: false,
  });
});

test("buildPrintSlots handles current, day, and range scopes and normalizes to local midnight", () => {
  const late = new Date(2026, 11, 27, 22, 45, 30, 500);

  const curMp = buildPrintSlots(late, "mp", { scope: "current", days: 7, rangeOffices: "both" });
  assert.equal(curMp.length, 1);
  assert.equal(curMp[0]!.dateIso, "2026-12-27");
  assert.equal(curMp[0]!.office, "mp");
  assert.equal(curMp[0]!.date.getHours(), 0);
  assert.equal(curMp[0]!.date.getMinutes(), 0);
  assert.equal(curMp[0]!.date.getSeconds(), 0);
  assert.equal(curMp[0]!.date.getMilliseconds(), 0);

  const curEp = buildPrintSlots(late, "ep", { scope: "current", days: 7, rangeOffices: "both" });
  assert.deepEqual(
    curEp.map((s) => `${s.dateIso}:${s.office}`),
    ["2026-12-27:ep"],
  );

  // "day" always emits Morning Prayer followed by Evening Prayer regardless of currentOffice.
  const fullDay = buildPrintSlots(late, "ep", { scope: "day", days: 7, rangeOffices: "mp" });
  assert.deepEqual(
    fullDay.map((s) => `${s.dateIso}:${s.office}`),
    ["2026-12-27:mp", "2026-12-27:ep"],
  );

  const rangeBoth = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "range",
    days: 3,
    rangeOffices: "both",
  });
  assert.deepEqual(
    rangeBoth.map((s) => `${s.dateIso}:${s.office}`),
    [
      "2026-12-27:mp",
      "2026-12-27:ep",
      "2026-12-28:mp",
      "2026-12-28:ep",
      "2026-12-29:mp",
      "2026-12-29:ep",
    ],
  );

  const rangeMp = buildPrintSlots(on(2026, 12, 27), "ep", {
    scope: "range",
    days: 3,
    rangeOffices: "mp",
  });
  assert.deepEqual(
    rangeMp.map((s) => `${s.dateIso}:${s.office}`),
    ["2026-12-27:mp", "2026-12-28:mp", "2026-12-29:mp"],
  );

  const rangeEp = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "range",
    days: 3,
    rangeOffices: "ep",
  });
  assert.deepEqual(
    rangeEp.map((s) => `${s.dateIso}:${s.office}`),
    ["2026-12-27:ep", "2026-12-28:ep", "2026-12-29:ep"],
  );

  // Range day clamping: below min -> 2, above max -> 14, NaN -> 7.
  assert.equal(
    buildPrintSlots(on(2026, 6, 1), "mp", { scope: "range", days: 1, rangeOffices: "mp" }).length,
    2,
  );
  assert.equal(
    buildPrintSlots(on(2026, 6, 1), "mp", { scope: "range", days: 30, rangeOffices: "mp" }).length,
    14,
  );
  assert.equal(
    buildPrintSlots(on(2026, 6, 1), "mp", { scope: "range", days: Number.NaN, rangeOffices: "both" })
      .length,
    14,
  );
});

test("buildPrintSlots preserves local calendar dates across year rollover and US DST transitions", () => {
  // Year rollover 2026 -> 2027.
  const rollover = buildPrintSlots(on(2026, 12, 30), "mp", {
    scope: "range",
    days: 4,
    rangeOffices: "mp",
  });
  assert.deepEqual(
    rollover.map((s) => s.dateIso),
    ["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"],
  );

  // DST spring-forward in America/New_York: 2026-03-08 (23-hour day).
  const springForward = buildPrintSlots(on(2026, 3, 7), "mp", {
    scope: "range",
    days: 4,
    rangeOffices: "both",
  });
  assert.deepEqual(
    springForward.map((s) => `${s.dateIso}:${s.office}`),
    [
      "2026-03-07:mp",
      "2026-03-07:ep",
      "2026-03-08:mp",
      "2026-03-08:ep",
      "2026-03-09:mp",
      "2026-03-09:ep",
      "2026-03-10:mp",
      "2026-03-10:ep",
    ],
  );
  for (const slot of springForward) {
    assert.equal(slot.date.getHours(), 0, `${slot.dateIso} ${slot.office} local midnight`);
    assert.equal(slot.date.getMinutes(), 0);
  }

  // DST fall-back in America/New_York: 2026-11-01 (25-hour day).
  const fallBack = buildPrintSlots(on(2026, 11, 1), "mp", {
    scope: "range",
    days: 3,
    rangeOffices: "both",
  });
  assert.deepEqual(
    fallBack.map((s) => `${s.dateIso}:${s.office}`),
    [
      "2026-11-01:mp",
      "2026-11-01:ep",
      "2026-11-02:mp",
      "2026-11-02:ep",
      "2026-11-03:mp",
      "2026-11-03:ep",
    ],
  );
  for (const slot of fallBack) {
    assert.equal(slot.date.getHours(), 0, `${slot.dateIso} ${slot.office} local midnight`);
    assert.equal(slot.date.getMinutes(), 0);
  }
});

test("formatPrintTitle covers empty, single office, full day, and multi-day ranges", () => {
  assert.equal(formatPrintTitle([]), "The Daily Office");

  const mpSlot = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "current",
    days: 7,
    rangeOffices: "both",
  });
  assert.equal(formatPrintTitle(mpSlot), "Morning Prayer — 2026-12-27");

  const epSlot = buildPrintSlots(on(2026, 12, 27), "ep", {
    scope: "current",
    days: 7,
    rangeOffices: "both",
  });
  assert.equal(formatPrintTitle(epSlot), "Evening Prayer — 2026-12-27");

  const daySlots = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "day",
    days: 7,
    rangeOffices: "both",
  });
  assert.equal(formatPrintTitle(daySlots), "Daily Office — 2026-12-27");

  const rangeSlots = buildPrintSlots(on(2026, 12, 30), "mp", {
    scope: "range",
    days: 4,
    rangeOffices: "both",
  });
  assert.equal(formatPrintTitle(rangeSlots), "Daily Office — 2026-12-30 to 2027-01-02");
});

test("buildPrintDocuments composes 1928 and 1662 offices and honors showRubrics override", () => {
  const slots = buildPrintSlots(on(2026, 12, 2), "mp", {
    scope: "day",
    days: 7,
    rangeOffices: "both",
  });

  // 1928 Book of Common Prayer.
  const settings1928 = { ...sanitizeSettings({}), showRubrics: true };
  const docs1928WithRubrics = buildPrintDocuments(slots, settings1928, FIRST_CHOICES, true);
  assert.equal(docs1928WithRubrics.length, 2);
  assert.deepEqual(
    docs1928WithRubrics.map((d) => {
      const title = d.document.blocks.find((b) => b.kind === "title");
      return title?.kind === "title" ? title.text : "";
    }),
    ["Daily Morning Prayer", "Daily Evening Prayer"],
  );
  assert.ok(flattenBlocks(docs1928WithRubrics[0]!.document.blocks).some((b) => b.kind === "rubric"));

  const docs1928NoRubrics = buildPrintDocuments(slots, settings1928, FIRST_CHOICES, false);
  assert.equal(settings1928.showRubrics, true, "caller settings object is not mutated");
  for (const spec of docs1928NoRubrics) {
    const flat = flattenBlocks(spec.document.blocks);
    assert.ok(!flat.some((b) => b.kind === "rubric"), "rubrics suppressed in 1928 print");
    assert.ok(!flat.some((b) => b.kind === "note"), "notes suppressed in 1928 print");
  }

  // 1662 Book of Common Prayer.
  const settings1662 = {
    ...sanitizeSettings({}),
    ...rubric1662Preset("1662"),
    showRubrics: true,
  };
  const docs1662WithRubrics = buildPrintDocuments(slots, settings1662, FIRST_CHOICES, true);
  assert.equal(docs1662WithRubrics.length, 2);
  assert.deepEqual(
    docs1662WithRubrics.map((d) => {
      const title = d.document.blocks.find((b) => b.kind === "title");
      return title?.kind === "title" ? title.text : "";
    }),
    ["The Order for Morning Prayer", "The Order for Evening Prayer"],
  );
  assert.ok(flattenBlocks(docs1662WithRubrics[0]!.document.blocks).some((b) => b.kind === "rubric"));

  const docs1662NoRubrics = buildPrintDocuments(slots, settings1662, FIRST_CHOICES, false);
  for (const spec of docs1662NoRubrics) {
    const flat = flattenBlocks(spec.document.blocks);
    assert.ok(!flat.some((b) => b.kind === "rubric"), "rubrics suppressed in 1662 print");
    assert.ok(!flat.some((b) => b.kind === "note"), "notes suppressed in 1662 print");
  }
});

test("collectAsyncNeeds collects readings from nested sections and deduplicates psalms and lessons", () => {
  // Key helpers distinguish psalm ranges, psalm text, and translation.
  assert.notEqual(
    psalmNeedKey([{ psalm: 119, from: 1, to: 32 }], "kjv", "bcp1928"),
    psalmNeedKey([{ psalm: 119, from: 33, to: 72 }], "kjv", "bcp1928"),
  );
  assert.notEqual(
    psalmNeedKey([{ psalm: 1 }], "kjv", "bcp1928"),
    psalmNeedKey([{ psalm: 1 }], "kjv", "bible"),
  );
  assert.notEqual(
    psalmNeedKey([{ psalm: 1 }], "kjv", "bible"),
    psalmNeedKey([{ psalm: 1 }], "web", "bible"),
  );
  assert.equal(lessonNeedKey("  Isaiah 2:6-19  ", "kjv"), lessonNeedKey("Isaiah 2:6-19", "kjv"));
  assert.notEqual(lessonNeedKey("Isaiah 2:6-19", "kjv"), lessonNeedKey("Isaiah 2:6-19", "web"));

  // Real Advent I Sunday with officeReading: "both" emits readings inside #reading sections.
  const adventSlots = buildPrintSlots(on(2026, 11, 29), "mp", {
    scope: "day",
    days: 7,
    rangeOffices: "both",
  });
  const adventDocs = buildPrintDocuments(
    adventSlots,
    { ...sanitizeSettings({}), officeReading: "both", readingTradition: "traditional" },
    FIRST_CHOICES,
    true,
  );
  const adventNeeds = collectAsyncNeeds(adventDocs);
  assert.equal(adventNeeds.psalms.length, 2);
  assert.equal(adventNeeds.lessons.length, 4);
  assert.deepEqual(adventNeeds.readings, ["ambrose-advent-1", "chrysostom-ep-advent-1"]);

  // Real 30-day psalter deduplication: July 31 repeats July 30 (Day 30) psalms.
  const day30And31Slots = buildPrintSlots(on(2026, 7, 30), "mp", {
    scope: "range",
    days: 2,
    rangeOffices: "both",
  });
  const day30And31Docs = buildPrintDocuments(
    day30And31Slots,
    { ...sanitizeSettings({}), psalter: "30day", useProperPsalms: false },
    FIRST_CHOICES,
    true,
  );
  const day30And31Needs = collectAsyncNeeds(day30And31Docs);
  assert.equal(day30And31Docs.length, 4);
  assert.equal(day30And31Needs.psalms.length, 2, "Day 31 reuses Day 30 MP and EP psalms");

  // Synthetic nested sections, duplicate items, and blank references.
  const slotA: PrintSlot = { date: on(2026, 5, 1), dateIso: "2026-05-01", office: "mp" };
  const slotB: PrintSlot = { date: on(2026, 5, 1), dateIso: "2026-05-01", office: "ep" };
  const syntheticDocs: PrintDocumentSpec[] = [
    makeSpec(slotA, [
      { kind: "psalms", psalms: [{ psalm: 1 }], translation: "kjv", psalmText: "bcp1928" },
      { kind: "psalms", psalms: [], translation: "kjv", psalmText: "bcp1928" },
      { kind: "lesson", id: "first", heading: "First", reference: "Genesis 1", translation: "kjv" },
      { kind: "lesson", id: "blank", heading: "Blank", reference: "   ", translation: "kjv" },
      {
        kind: "section",
        id: "outer",
        blocks: [
          {
            kind: "section",
            id: "reading",
            blocks: [{ kind: "reading", id: "reading-a", why: "gospel" }],
          },
        ],
      },
    ]),
    makeSpec(slotB, [
      { kind: "psalms", psalms: [{ psalm: 1 }], translation: "kjv", psalmText: "bcp1928" },
      { kind: "lesson", id: "first", heading: "First", reference: " Genesis 1 ", translation: "kjv" },
      { kind: "lesson", id: "second", heading: "Second", reference: "John 1", translation: "kjv" },
      {
        kind: "section",
        id: "reading",
        blocks: [
          { kind: "reading", id: "reading-a", why: "gospel" },
          { kind: "reading", id: "reading-b", why: "psalm" },
        ],
      },
    ]),
  ];

  const syntheticNeeds = collectAsyncNeeds(syntheticDocs);
  assert.equal(syntheticNeeds.psalms.length, 1);
  assert.deepEqual(
    syntheticNeeds.lessons.map((l) => l.reference),
    ["Genesis 1", "John 1"],
  );
  assert.deepEqual(syntheticNeeds.readings, ["reading-a", "reading-b"]);
});

test("preloadOfficeContent handles empty documents cleanly", async () => {
  const progress: PreloadProgress[] = [];
  let called = 0;
  const deps: PreloadDeps = {
    loadPsalms: async () => {
      called += 1;
      return [];
    },
    loadLesson: async () => {
      called += 1;
      return [];
    },
    loadReading: async () => {
      called += 1;
      return null;
    },
  };

  const result = await preloadOfficeContent([], deps, (p) => progress.push(p));
  assert.equal(called, 0);
  assert.equal(result.totalCount, 0);
  assert.equal(result.missingCount, 0);
  assert.equal(result.psalms.size, 0);
  assert.equal(result.lessons.size, 0);
  assert.equal(result.readings.size, 0);
  assert.equal(result.failedPsalms.size, 0);
  assert.equal(result.failedLessons.size, 0);
  assert.equal(result.failedReadings.size, 0);
  assert.deepEqual(progress, [{ done: 0, total: 0 }]);
});

test("preloadOfficeContent deduplicates fetches and reports monotonic progress", async () => {
  const slot1: PrintSlot = { date: on(2026, 7, 30), dateIso: "2026-07-30", office: "mp" };
  const slot2: PrintSlot = { date: on(2026, 7, 31), dateIso: "2026-07-31", office: "mp" };
  const docs: PrintDocumentSpec[] = [
    makeSpec(slot1, [
      { kind: "psalms", psalms: [{ psalm: 23 }], translation: "kjv", psalmText: "bcp1928" },
      { kind: "lesson", id: "first", heading: "First", reference: "Genesis 1", translation: "kjv" },
      { kind: "section", id: "reading", blocks: [{ kind: "reading", id: "r-1", why: "psalm" }] },
    ]),
    makeSpec(slot2, [
      { kind: "psalms", psalms: [{ psalm: 23 }], translation: "kjv", psalmText: "bcp1928" },
      { kind: "lesson", id: "first", heading: "First", reference: "Genesis 1", translation: "kjv" },
      { kind: "lesson", id: "second", heading: "Second", reference: "John 1", translation: "kjv" },
      { kind: "section", id: "reading", blocks: [{ kind: "reading", id: "r-1", why: "psalm" }] },
    ]),
  ];

  const psalmCalls: string[] = [];
  const lessonCalls: string[] = [];
  const readingCalls: string[] = [];
  const progress: PreloadProgress[] = [];

  const deps: PreloadDeps = {
    loadPsalms: async (refs, translation, psalmText = "bible"): Promise<PsalmGroup[]> => {
      psalmCalls.push(psalmNeedKey(refs, translation, psalmText));
      return [
        {
          heading: "Psalm 23",
          latin: "Dominus regit me",
          verses: [{ book: "psa", chapter: 23, verse: 1, text: "The LORD is my shepherd." }],
        },
      ];
    },
    loadLesson: async (reference, translation): Promise<LoadedVerse[]> => {
      lessonCalls.push(lessonNeedKey(reference, translation));
      return [{ book: "gen", chapter: 1, verse: 1, text: `Text for ${reference}` }];
    },
    loadReading: async (id): Promise<Reading | null> => {
      readingCalls.push(id);
      return makeReading(id);
    },
  };

  const result = await preloadOfficeContent(docs, deps, (p) => progress.push(p));

  assert.equal(psalmCalls.length, 1);
  assert.equal(lessonCalls.length, 2);
  assert.equal(readingCalls.length, 1);

  assert.equal(result.totalCount, 4);
  assert.equal(result.missingCount, 0);
  assert.equal(result.failedPsalms.size, 0);
  assert.equal(result.failedLessons.size, 0);
  assert.equal(result.failedReadings.size, 0);

  const pKey = psalmNeedKey([{ psalm: 23 }], "kjv", "bcp1928");
  assert.equal(result.psalms.get(pKey)?.[0]?.heading, "Psalm 23");
  assert.equal(result.lessons.get(lessonNeedKey("Genesis 1", "kjv"))?.length, 1);
  assert.equal(result.lessons.get(lessonNeedKey("John 1", "kjv"))?.length, 1);
  assert.equal(result.readings.get("r-1")?.id, "r-1");

  assert.deepEqual(progress, [
    { done: 0, total: 4 },
    { done: 1, total: 4 },
    { done: 2, total: 4 },
    { done: 3, total: 4 },
    { done: 4, total: 4 },
  ]);
});

test("preloadOfficeContent distinguishes rejected fetches from empty/null results and counts all missing items", async () => {
  const slot: PrintSlot = { date: on(2026, 8, 1), dateIso: "2026-08-01", office: "mp" };
  const docs: PrintDocumentSpec[] = [
    makeSpec(slot, [
      { kind: "psalms", psalms: [{ psalm: 1 }], translation: "kjv", psalmText: "bcp1928" },
      { kind: "psalms", psalms: [{ psalm: 2 }], translation: "kjv", psalmText: "bcp1928" },
      { kind: "psalms", psalms: [{ psalm: 3 }], translation: "kjv", psalmText: "bcp1928" },
      { kind: "psalms", psalms: [{ psalm: 4 }], translation: "kjv", psalmText: "bcp1928" },
      { kind: "lesson", id: "l1", heading: "Ok", reference: "Genesis 1", translation: "kjv" },
      { kind: "lesson", id: "l2", heading: "Fail", reference: "Exodus 1", translation: "kjv" },
      { kind: "lesson", id: "l3", heading: "Empty", reference: "Tobit 1", translation: "kjv" },
      {
        kind: "section",
        id: "reading",
        blocks: [
          { kind: "reading", id: "ok-reading", why: "gospel" },
          { kind: "reading", id: "fail-reading", why: "psalm" },
          { kind: "reading", id: "null-reading", why: "lesson" },
        ],
      },
    ]),
  ];

  const deps: PreloadDeps = {
    loadPsalms: async (refs): Promise<PsalmGroup[]> => {
      const n = refs[0]?.psalm;
      if (n === 1) {
        return [
          {
            heading: "Psalm 1",
            verses: [{ book: "psa", chapter: 1, verse: 1, text: "Blessed is the man." }],
          },
        ];
      }
      if (n === 2) throw new Error("503 offline");
      if (n === 3) return [{ heading: "Psalm 3", verses: [] }];
      return [];
    },
    loadLesson: async (reference): Promise<LoadedVerse[]> => {
      if (reference === "Genesis 1") {
        return [{ book: "gen", chapter: 1, verse: 1, text: "In the beginning." }];
      }
      if (reference === "Exodus 1") throw new Error("503 offline");
      return [];
    },
    loadReading: async (id): Promise<Reading | null> => {
      if (id === "ok-reading") return makeReading(id);
      if (id === "fail-reading") throw new Error("503 offline");
      return null;
    },
  };

  const progress: PreloadProgress[] = [];
  const result = await preloadOfficeContent(docs, deps, (p) => progress.push(p));

  const psOk = psalmNeedKey([{ psalm: 1 }], "kjv", "bcp1928");
  const psFail = psalmNeedKey([{ psalm: 2 }], "kjv", "bcp1928");
  const psEmptyVerses = psalmNeedKey([{ psalm: 3 }], "kjv", "bcp1928");
  const psEmptyGroups = psalmNeedKey([{ psalm: 4 }], "kjv", "bcp1928");
  const lesOk = lessonNeedKey("Genesis 1", "kjv");
  const lesFail = lessonNeedKey("Exodus 1", "kjv");
  const lesEmpty = lessonNeedKey("Tobit 1", "kjv");

  assert.equal(result.totalCount, 10);
  // 3 rejected (ps2, Exodus 1, fail-reading) + 4 empty/null (ps3, ps4, Tobit 1, null-reading).
  assert.equal(result.missingCount, 7);

  // Rejected fetches populate failed* sets and are omitted from content maps.
  assert.deepEqual([...result.failedPsalms], [psFail]);
  assert.equal(result.psalms.has(psFail), false);
  assert.equal(result.psalms.has(psOk), true);
  assert.equal(result.psalms.has(psEmptyVerses), true);
  assert.equal(result.psalms.has(psEmptyGroups), true);

  assert.deepEqual([...result.failedLessons], [lesFail]);
  assert.equal(result.lessons.has(lesFail), false);
  assert.equal(result.lessons.has(lesOk), true);
  assert.deepEqual(result.lessons.get(lesEmpty), []);

  assert.deepEqual([...result.failedReadings], ["fail-reading"]);
  assert.equal(result.readings.has("fail-reading"), false);
  assert.equal(result.readings.get("ok-reading")?.id, "ok-reading");
  assert.equal(result.readings.has("null-reading"), true);
  assert.equal(result.readings.get("null-reading"), null);

  assert.equal(progress.at(-1)?.done, 10);
  assert.equal(progress.at(-1)?.total, 10);
});
