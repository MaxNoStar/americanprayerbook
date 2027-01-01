import assert from "node:assert/strict";
import { test } from "node:test";
import * as L1662 from "../../data/liturgy-1662.ts";
import type { LoadedVerse } from "./bible.ts";
import { FIRST_CHOICES, occasionalSlotKey, type Block } from "./blocks.ts";
import {
  buildPrintDocuments,
  buildPrintSlots,
  clampPrintDays,
  collectAsyncNeeds,
  countPrintOccasional,
  defaultPrintOptions,
  formatLitanyDates,
  formatPrintTitle,
  getLitanySlots,
  isLitanyDay,
  isLitanySlot,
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
    includeLitany: false,
    layout: "standard",
    ink: "rubric",
    showRubrics: true,
  });
  assert.deepEqual(defaultPrintOptions(false), {
    scope: "current",
    days: 7,
    rangeOffices: "both",
    includeLitany: false,
    layout: "standard",
    ink: "rubric",
    showRubrics: false,
  });
  assert.deepEqual(defaultPrintOptions(true, true), {
    scope: "current",
    days: 7,
    rangeOffices: "both",
    includeLitany: true,
    layout: "standard",
    ink: "rubric",
    showRubrics: true,
  });
  assert.deepEqual(defaultPrintOptions(false, true), {
    scope: "current",
    days: 7,
    rangeOffices: "both",
    includeLitany: true,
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

function hasSection(spec: PrintDocumentSpec, id: string): boolean {
  return flattenBlocks(spec.document.blocks).some((b) => b.kind === "section" && b.id === id);
}

function headingsOf(spec: PrintDocumentSpec): string[] {
  return flattenBlocks(spec.document.blocks)
    .filter((b): b is Extract<Block, { kind: "heading" }> => b.kind === "heading")
    .map((b) => b.text);
}

function petitionsText(spec: PrintDocumentSpec): string {
  return flattenBlocks(spec.document.blocks)
    .filter((b): b is Extract<Block, { kind: "petitions" }> => b.kind === "petitions")
    .flatMap((b) => b.rows.map((r) => r.v))
    .join("\n");
}

test("isLitanyDay, isLitanySlot, getLitanySlots, and formatLitanyDates follow 1928 and 1662 rules", () => {
  // Sun Dec 27, 2026 through Sat Jan 2, 2027.
  const weekDays = [
    [on(2026, 12, 27), true], // Sun
    [on(2026, 12, 28), false], // Mon
    [on(2026, 12, 29), false], // Tue
    [on(2026, 12, 30), true], // Wed
    [on(2026, 12, 31), false], // Thu
    [on(2027, 1, 1), true], // Fri
    [on(2027, 1, 2), false], // Sat
  ] as const;
  for (const [date, expected] of weekDays) {
    assert.equal(isLitanyDay(date), expected, date.toDateString());
  }

  // 7-day range (both): Sun, Wed, Fri MP only in both 1928 and 1662.
  const weekBoth = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "range",
    days: 7,
    rangeOffices: "both",
  });
  for (const book of ["1928", "1662"] as const) {
    const litanySlots = getLitanySlots(weekBoth, book);
    assert.deepEqual(
      litanySlots.map((s) => `${s.dateIso}:${s.office}`),
      ["2026-12-27:mp", "2026-12-30:mp", "2027-01-01:mp"],
      `${book} 7-day both`,
    );
    assert.equal(isLitanySlot(weekBoth[0]!, weekBoth, book), true, `${book} Sun MP`);
    assert.equal(isLitanySlot(weekBoth[1]!, weekBoth, book), false, `${book} Sun EP with MP`);
    assert.equal(isLitanySlot(weekBoth[2]!, weekBoth, book), false, `${book} Mon MP`);
  }

  // 7-day range (mp): Sun, Wed, Fri MP in both books.
  const weekMp = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "range",
    days: 7,
    rangeOffices: "mp",
  });
  for (const book of ["1928", "1662"] as const) {
    assert.deepEqual(
      getLitanySlots(weekMp, book).map((s) => `${s.dateIso}:${s.office}`),
      ["2026-12-27:mp", "2026-12-30:mp", "2027-01-01:mp"],
      `${book} 7-day mp`,
    );
  }

  // 7-day range (ep): 1928 appoints Litany on Sun/Wed/Fri EP; 1662 appoints ZERO Litanies at EP.
  const weekEp = buildPrintSlots(on(2026, 12, 27), "ep", {
    scope: "range",
    days: 7,
    rangeOffices: "ep",
  });
  assert.deepEqual(
    getLitanySlots(weekEp, "1928").map((s) => `${s.dateIso}:${s.office}`),
    ["2026-12-27:ep", "2026-12-30:ep", "2027-01-01:ep"],
  );
  assert.deepEqual(getLitanySlots(weekEp, "1662"), []);

  // Single-office Sun EP: eligible in 1928, ineligible in 1662.
  const sunEpOnly = buildPrintSlots(on(2026, 12, 27), "ep", {
    scope: "current",
    days: 7,
    rangeOffices: "both",
  });
  assert.equal(getLitanySlots(sunEpOnly, "1928").length, 1);
  assert.equal(getLitanySlots(sunEpOnly, "1662").length, 0);

  // 2-day Mon-Tue range has zero Litany slots in both books.
  const monTue = buildPrintSlots(on(2026, 12, 28), "mp", {
    scope: "range",
    days: 2,
    rangeOffices: "both",
  });
  assert.deepEqual(getLitanySlots(monTue, "1928"), []);
  assert.deepEqual(getLitanySlots(monTue, "1662"), []);

  // 14-day range (Sun Dec 27, 2026 through Sat Jan 9, 2027) has 6 Litany slots.
  const fortnight = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "range",
    days: 14,
    rangeOffices: "both",
  });
  const fortnightLitany = getLitanySlots(fortnight, "1928");
  assert.deepEqual(
    fortnightLitany.map((s) => `${s.dateIso}:${s.office}`),
    [
      "2026-12-27:mp",
      "2026-12-30:mp",
      "2027-01-01:mp",
      "2027-01-03:mp",
      "2027-01-06:mp",
      "2027-01-08:mp",
    ],
  );
  assert.equal(getLitanySlots(fortnight, "1662").length, 6);

  // formatLitanyDates: 0, 1, duplicate dateIso, 2, 3, and 6 dates.
  assert.equal(formatLitanyDates([]), "");
  assert.equal(formatLitanyDates([fortnightLitany[0]!]), "Sun Dec 27");
  assert.equal(
    formatLitanyDates([
      { date: on(2026, 12, 27), dateIso: "2026-12-27", office: "mp" },
      { date: on(2026, 12, 27), dateIso: "2026-12-27", office: "ep" },
    ]),
    "Sun Dec 27",
  );
  assert.equal(
    formatLitanyDates(fortnightLitany.slice(0, 2)),
    "Sun Dec 27 and Wed Dec 30",
  );
  assert.equal(
    formatLitanyDates(fortnightLitany.slice(0, 3)),
    "Sun Dec 27, Wed Dec 30, and Fri Jan 1",
  );
  assert.equal(
    formatLitanyDates(fortnightLitany),
    "Sun Dec 27, Wed Dec 30, Fri Jan 1, Sun Jan 3, Wed Jan 6, and Fri Jan 8",
  );
});

test("buildPrintDocuments schedules inline Litany across 1928 and 1662 ranges without leaking settings", () => {
  const settings1928 = sanitizeSettings({ prayerBook: "1928", afterCollects: "prayers" });
  const settings1662 = {
    ...sanitizeSettings({}),
    ...rubric1662Preset("1662"),
    afterCollects: "prayers" as const,
  };

  // 7-day range (both): Sun/Wed/Fri MP get Litany; Mon/Tue/Thu/Sat MP and all EP get Prayers.
  const weekBoth = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "range",
    days: 7,
    rangeOffices: "both",
  });
  const expectedLitanyBoth = new Set(["2026-12-27:mp", "2026-12-30:mp", "2027-01-01:mp"]);
  for (const [label, settings] of [
    ["1928", settings1928],
    ["1662", settings1662],
  ] as const) {
    const withLitany = buildPrintDocuments(weekBoth, settings, FIRST_CHOICES, true, true);
    assert.equal(withLitany.length, 14);
    for (const spec of withLitany) {
      const key = `${spec.slot.dateIso}:${spec.slot.office}`;
      const expectLitany = expectedLitanyBoth.has(key);
      assert.equal(hasSection(spec, "litany"), expectLitany, `${label} ${key} #litany`);
      assert.equal(
        headingsOf(spec).includes("A General Thanksgiving"),
        !expectLitany,
        `${label} ${key} General Thanksgiving`,
      );
      assert.equal(
        headingsOf(spec).includes("A Prayer of St. Chrysostom"),
        true,
        `${label} ${key} Chrysostom`,
      );
    }

    const withoutLitany = buildPrintDocuments(weekBoth, settings, FIRST_CHOICES, true, false);
    assert.equal(
      withoutLitany.filter((spec) => hasSection(spec, "litany")).length,
      0,
      `${label} includeLitany=false emits zero Litanies`,
    );
  }

  // 7-day range (mp): both books emit Litany on Sun/Wed/Fri MP only.
  const weekMp = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "range",
    days: 7,
    rangeOffices: "mp",
  });
  for (const [label, settings] of [
    ["1928", settings1928],
    ["1662", settings1662],
  ] as const) {
    const docs = buildPrintDocuments(weekMp, settings, FIRST_CHOICES, true, true);
    assert.deepEqual(
      docs.filter((d) => hasSection(d, "litany")).map((d) => `${d.slot.dateIso}:${d.slot.office}`),
      ["2026-12-27:mp", "2026-12-30:mp", "2027-01-01:mp"],
      `${label} mp range`,
    );
  }

  // 7-day range (ep): 1928 emits Litany on Sun/Wed/Fri EP; 1662 emits ZERO Litanies.
  const weekEp = buildPrintSlots(on(2026, 12, 27), "ep", {
    scope: "range",
    days: 7,
    rangeOffices: "ep",
  });
  const docs1928Ep = buildPrintDocuments(weekEp, settings1928, FIRST_CHOICES, true, true);
  assert.deepEqual(
    docs1928Ep
      .filter((d) => hasSection(d, "litany"))
      .map((d) => `${d.slot.dateIso}:${d.slot.office}`),
    ["2026-12-27:ep", "2026-12-30:ep", "2027-01-01:ep"],
  );
  const docs1662Ep = buildPrintDocuments(weekEp, settings1662, FIRST_CHOICES, true, true);
  assert.equal(
    docs1662Ep.filter((d) => hasSection(d, "litany")).length,
    0,
    "1662 EP-only range emits zero Litanies",
  );

  // 2-day Mon-Tue range: 0 Litany offices even with includeLitany=true.
  const monTue = buildPrintSlots(on(2026, 12, 28), "mp", {
    scope: "range",
    days: 2,
    rangeOffices: "both",
  });
  for (const settings of [settings1928, settings1662]) {
    const docs = buildPrintDocuments(monTue, settings, FIRST_CHOICES, true, true);
    assert.equal(docs.filter((d) => hasSection(d, "litany")).length, 0);
  }

  // 14-day range: 6 Litany slots (all Sun/Wed/Fri MP) in both books.
  const fortnight = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "range",
    days: 14,
    rangeOffices: "both",
  });
  for (const [label, settings] of [
    ["1928", settings1928],
    ["1662", settings1662],
  ] as const) {
    const docs = buildPrintDocuments(fortnight, settings, FIRST_CHOICES, true, true);
    assert.equal(docs.length, 28);
    assert.equal(
      docs.filter((d) => hasSection(d, "litany")).length,
      6,
      `${label} 14-day range has 6 Litanies`,
    );
  }
});

test("buildPrintDocuments preserves 1662 Ember prayers, Royal vs US Litany intercessions, and Ash Wednesday rubrics", () => {
  // 1662 Ember Wednesday (2027-02-17) Full day with includeLitany=true in Royal and US Civil modes.
  const emberDaySlots = buildPrintSlots(on(2027, 2, 17), "mp", {
    scope: "day",
    days: 7,
    rangeOffices: "both",
  });
  for (const statePrayers of ["us", "royal"] as const) {
    const settings = {
      ...sanitizeSettings({}),
      ...rubric1662Preset("1662"),
      statePrayers,
      afterCollects: "prayers" as const,
    };
    const [mp, ep] = buildPrintDocuments(emberDaySlots, settings, FIRST_CHOICES, true, true);
    assert.ok(mp && ep);

    assert.equal(hasSection(mp, "litany"), true, `${statePrayers} Ember Wed MP has Litany`);
    assert.equal(hasSection(ep, "litany"), false, `${statePrayers} Ember Wed EP has Prayers`);

    const mpFlat = flattenBlocks(mp.document.blocks);
    const litanyIdx = mpFlat.findIndex((b) => b.kind === "section" && b.id === "litany");
    const emberRubricIdx = mpFlat.findIndex(
      (b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.emberWeeks,
    );
    const ember1Idx = mpFlat.findIndex(
      (b) => b.kind === "heading" && b.text === "In the Ember Weeks",
    );
    const ember2Idx = mpFlat.findIndex((b) => b.kind === "heading" && b.text === "Or this");
    const chrysostomIdx = mpFlat.findIndex(
      (b) => b.kind === "heading" && b.text === "A Prayer of St. Chrysostom",
    );
    assert.ok(litanyIdx >= 0 && emberRubricIdx > litanyIdx);
    assert.ok(ember1Idx > emberRubricIdx && ember2Idx > ember1Idx && chrysostomIdx > ember2Idx);

    const mpPetitions = petitionsText(mp);
    if (statePrayers === "royal") {
      assert.match(mpPetitions, /CHARLES our most gracious King and Governour/);
      assert.doesNotMatch(mpPetitions, /President/);
    } else {
      assert.match(mpPetitions, /The President of the United States/);
      assert.doesNotMatch(mpPetitions, /King CHARLES/);
    }

    assert.ok(headingsOf(ep).includes("In the Ember Weeks"));
    assert.ok(headingsOf(ep).includes("Or this"));
  }

  // 1662 Ash Wednesday (2027-02-10): Litany + Commination rubric at MP, neither at EP.
  const ashDaySlots = buildPrintSlots(on(2027, 2, 10), "mp", {
    scope: "day",
    days: 7,
    rangeOffices: "both",
  });
  const settings1662 = {
    ...sanitizeSettings({}),
    ...rubric1662Preset("1662"),
    afterCollects: "prayers" as const,
  };
  const [ashMp, ashEp] = buildPrintDocuments(ashDaySlots, settings1662, FIRST_CHOICES, true, true);
  assert.ok(ashMp && ashEp);
  assert.equal(hasSection(ashMp, "litany"), true);
  assert.equal(hasSection(ashMp, "penitential"), false);
  assert.ok(
    flattenBlocks(ashMp.document.blocks).some(
      (b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.ashWednesdayCommination,
    ),
  );
  assert.equal(hasSection(ashEp, "litany"), false);
  assert.equal(
    flattenBlocks(ashEp.document.blocks).some(
      (b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.ashWednesdayCommination,
    ),
    false,
  );
});

test("buildPrintDocuments handles 1928 Ash Wednesday, stale screen afterCollects, and single-day WYSIWYG", () => {
  // 1928 Ash Wednesday (Wed 2027-02-10): Current preserves both/penitential; 7-day range does not leak them.
  const ashCurrent = buildPrintSlots(on(2027, 2, 10), "mp", {
    scope: "current",
    days: 7,
    rangeOffices: "both",
  });
  const ashBothSettings = sanitizeSettings({ prayerBook: "1928", afterCollects: "both" });
  const ashBothCurrent = buildPrintDocuments(
    ashCurrent,
    ashBothSettings,
    FIRST_CHOICES,
    true,
    true,
  );
  assert.equal(hasSection(ashBothCurrent[0]!, "litany"), true);
  assert.equal(hasSection(ashBothCurrent[0]!, "penitential"), true);

  const ashPenSettings = sanitizeSettings({ prayerBook: "1928", afterCollects: "penitential" });
  const ashPenCurrent = buildPrintDocuments(ashCurrent, ashPenSettings, FIRST_CHOICES, true, false);
  assert.equal(hasSection(ashPenCurrent[0]!, "litany"), false);
  assert.equal(hasSection(ashPenCurrent[0]!, "penitential"), true);

  const ashRange = buildPrintSlots(on(2027, 2, 10), "mp", {
    scope: "range",
    days: 7,
    rangeOffices: "both",
  });
  for (const screenSettings of [ashBothSettings, ashPenSettings]) {
    const withLitany = buildPrintDocuments(ashRange, screenSettings, FIRST_CHOICES, true, true);
    assert.deepEqual(
      withLitany
        .filter((d) => hasSection(d, "litany"))
        .map((d) => `${d.slot.dateIso}:${d.slot.office}`),
      ["2027-02-10:mp", "2027-02-12:mp", "2027-02-14:mp"],
    );
    assert.equal(
      withLitany.filter((d) => hasSection(d, "penitential")).length,
      0,
      "7-day range never leaks Penitential Office onto Thu-Tue",
    );

    const withoutLitany = buildPrintDocuments(ashRange, screenSettings, FIRST_CHOICES, true, false);
    assert.equal(withoutLitany.filter((d) => hasSection(d, "litany")).length, 0);
    assert.equal(withoutLitany.filter((d) => hasSection(d, "penitential")).length, 0);
  }

  // Stale settings.afterCollects: "litany" on multi-day with includeLitany=false produces Prayers
  // on every office without mutating caller settings.
  const staleLitany = sanitizeSettings({ prayerBook: "1928", afterCollects: "litany" });
  const weekBoth = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "range",
    days: 7,
    rangeOffices: "both",
  });
  const staleDocs = buildPrintDocuments(weekBoth, staleLitany, FIRST_CHOICES, true, false);
  assert.equal(staleLitany.afterCollects, "litany", "caller settings not mutated");
  assert.equal(staleDocs.filter((d) => hasSection(d, "litany")).length, 0);
  for (const spec of staleDocs) {
    assert.equal(headingsOf(spec).includes("A General Thanksgiving"), true);
  }

  // Non-Litany single-day Tue MP with screen afterCollects="litany" preserves WYSIWYG when includeLitany=false.
  const tueMp = buildPrintSlots(on(2026, 12, 29), "mp", {
    scope: "current",
    days: 7,
    rangeOffices: "both",
  });
  const tueOff = buildPrintDocuments(tueMp, staleLitany, FIRST_CHOICES, true, false);
  assert.equal(hasSection(tueOff[0]!, "litany"), true);
  const tueOn = buildPrintDocuments(tueMp, staleLitany, FIRST_CHOICES, true, true);
  assert.equal(hasSection(tueOn[0]!, "litany"), true);

  // Litany-day single-office Sun MP with screen afterCollects="litany" turns Litany off when includeLitany=false.
  const sunMp = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "current",
    days: 7,
    rangeOffices: "both",
  });
  const sunOff = buildPrintDocuments(sunMp, staleLitany, FIRST_CHOICES, true, false);
  assert.equal(hasSection(sunOff[0]!, "litany"), false);
  assert.equal(headingsOf(sunOff[0]!).includes("A General Thanksgiving"), true);
  assert.equal(staleLitany.afterCollects, "litany", "caller settings still not mutated");

  // Litany-day single-office Sun MP with screen afterCollects="prayers" turns Litany on when includeLitany=true.
  const plainPrayers = sanitizeSettings({ prayerBook: "1928", afterCollects: "prayers" });
  const sunOn = buildPrintDocuments(sunMp, plainPrayers, FIRST_CHOICES, true, true);
  assert.equal(hasSection(sunOn[0]!, "litany"), true);
  assert.equal(plainPrayers.afterCollects, "prayers");
});

function renderedOccasionalCount(docs: readonly PrintDocumentSpec[]): number {
  let total = 0;
  for (const spec of docs) {
    for (const block of flattenBlocks(spec.document.blocks)) {
      if (block.kind === "occasional-picker") {
        total += block.selected.length;
      }
    }
  }
  return total;
}

test("buildPrintDocuments and countPrintOccasional resolve per-slot occasional prayers and match rendered counts", () => {
  // 2-day Sun Dec 27 (Litany day) + Mon Dec 28 (ordinary day), both MP & EP.
  const slots = buildPrintSlots(on(2026, 12, 27), "mp", {
    scope: "range",
    days: 2,
    rangeOffices: "both",
  });
  const settings1928 = sanitizeSettings({ prayerBook: "1928", afterCollects: "prayers" });

  const bySlot1928: Record<string, readonly string[]> = {
    [occasionalSlotKey("1928", "2026-12-27", "mp")]: [
      "1928-rain",
      "1928-rain", // duplicate
      "1928-tg-fruits",
      "1662-rain", // cross-book
      "unknown-id",
    ],
    [occasionalSlotKey("1928", "2026-12-27", "ep")]: ["1928-fair-weather"],
    [occasionalSlotKey("1928", "2026-12-28", "mp")]: ["1928-country", "1928-tg-plenty"],
  };

  // Without Litany: all 3 slots render (2 + 1 + 2 = 5); Mon EP stays isolated with 0.
  const docsNoLitany = buildPrintDocuments(
    slots,
    settings1928,
    FIRST_CHOICES,
    true,
    false,
    bySlot1928,
  );
  assert.equal(countPrintOccasional(slots, settings1928, false, bySlot1928), 5);
  assert.equal(renderedOccasionalCount(docsNoLitany), 5);
  assert.ok(headingsOf(docsNoLitany[0]!).includes("For Rain"));
  assert.equal(headingsOf(docsNoLitany[1]!).includes("For Rain"), false);
  assert.ok(headingsOf(docsNoLitany[1]!).includes("For Fair Weather"));
  assert.ok(headingsOf(docsNoLitany[2]!).includes("For our Country"));
  assert.equal(hasSection(docsNoLitany[3]!, "occasional-prayers"), false);
  assert.equal(hasSection(docsNoLitany[3]!, "occasional-thanksgivings"), false);

  // With Litany: Sun MP switches to Litany (dropping its 2 prayers), leaving 1 + 2 = 3.
  const docsWithLitany = buildPrintDocuments(
    slots,
    settings1928,
    FIRST_CHOICES,
    true,
    true,
    bySlot1928,
  );
  assert.equal(countPrintOccasional(slots, settings1928, true, bySlot1928), 3);
  assert.equal(renderedOccasionalCount(docsWithLitany), 3);
  assert.equal(hasSection(docsWithLitany[0]!, "litany"), true);
  assert.equal(hasSection(docsWithLitany[0]!, "occasional-prayers"), false);
  assert.equal(hasSection(docsWithLitany[0]!, "occasional-thanksgivings"), false);

  // 1928 single-office Penitential / Both suppress occasional prayers completely.
  const ashSingle = buildPrintSlots(on(2027, 2, 10), "mp", {
    scope: "current",
    days: 7,
    rangeOffices: "both",
  });
  const ashBySlot = { [occasionalSlotKey("1928", "2027-02-10", "mp")]: ["1928-rain"] };
  for (const [mode, includeLitany] of [
    ["penitential", false],
    ["both", true],
  ] as const) {
    const s = sanitizeSettings({ prayerBook: "1928", afterCollects: mode });
    const docs = buildPrintDocuments(ashSingle, s, FIRST_CHOICES, true, includeLitany, ashBySlot);
    assert.equal(countPrintOccasional(ashSingle, s, includeLitany, ashBySlot), 0, mode);
    assert.equal(renderedOccasionalCount(docs), 0, mode);
  }

  // 1662 Ember Week: Mon Feb 15 (non-Ember) counts 1662-ember-1; Wed Feb 17 (Ember Day) skips
  // 1662-ember-1 and skips Parliament in US mode; Wed MP Litany drops occasional prayers while EP keeps them.
  const emberRange = buildPrintSlots(on(2027, 2, 15), "mp", {
    scope: "range",
    days: 3,
    rangeOffices: "both",
  });
  const settings1662Us = {
    ...sanitizeSettings({}),
    ...rubric1662Preset("1662"),
    statePrayers: "us" as const,
    afterCollects: "prayers" as const,
  };
  const bySlot1662: Record<string, readonly string[]> = {
    [occasionalSlotKey("1662", "2027-02-15", "mp")]: ["1662-ember-1", "1662-congress"],
    [occasionalSlotKey("1662", "2027-02-17", "mp")]: [
      "1662-ember-1",
      "1662-rain",
      "1662-parliament",
    ],
    [occasionalSlotKey("1662", "2027-02-17", "ep")]: [
      "1662-ember-1",
      "1662-congress",
      "1662-tg-rain",
    ],
  };

  // Without Litany: Mon MP (2) + Wed MP (1: rain only) + Wed EP (2: congress + tg-rain) = 5.
  const docs1662NoLit = buildPrintDocuments(
    emberRange,
    settings1662Us,
    FIRST_CHOICES,
    true,
    false,
    bySlot1662,
  );
  assert.equal(countPrintOccasional(emberRange, settings1662Us, false, bySlot1662), 5);
  assert.equal(renderedOccasionalCount(docs1662NoLit), 5);

  // With Litany: Wed MP takes Litany (0), leaving Mon MP (2) + Wed EP (2) = 4.
  const docs1662Lit = buildPrintDocuments(
    emberRange,
    settings1662Us,
    FIRST_CHOICES,
    true,
    true,
    bySlot1662,
  );
  assert.equal(countPrintOccasional(emberRange, settings1662Us, true, bySlot1662), 4);
  assert.equal(renderedOccasionalCount(docs1662Lit), 4);

  // 1662 single-office EP always renders prayers even if screen afterCollects is "litany";
  // 1662 single-office MP coerces "penitential" -> "prayers" and renders occasional prayers.
  const epSlot = buildPrintSlots(on(2026, 12, 29), "ep", {
    scope: "current",
    days: 7,
    rangeOffices: "both",
  });
  const epMap = { [occasionalSlotKey("1662", "2026-12-29", "ep")]: ["1662-rain"] };
  const s1662Litany = { ...settings1662Us, afterCollects: "litany" as const };
  const epDocs = buildPrintDocuments(epSlot, s1662Litany, FIRST_CHOICES, true, true, epMap);
  assert.equal(countPrintOccasional(epSlot, s1662Litany, true, epMap), 1);
  assert.equal(renderedOccasionalCount(epDocs), 1);

  const mpSlot = buildPrintSlots(on(2026, 12, 29), "mp", {
    scope: "current",
    days: 7,
    rangeOffices: "both",
  });
  const mpMap = { [occasionalSlotKey("1662", "2026-12-29", "mp")]: ["1662-rain"] };
  const s1662Pen = { ...settings1662Us, afterCollects: "penitential" as const };
  const mpDocs = buildPrintDocuments(mpSlot, s1662Pen, FIRST_CHOICES, true, false, mpMap);
  assert.equal(countPrintOccasional(mpSlot, s1662Pen, false, mpMap), 1);
  assert.equal(renderedOccasionalCount(mpDocs), 1);

  // Empty / undefined maps return 0 cleanly.
  assert.equal(countPrintOccasional(slots, settings1928, false, undefined), 0);
  assert.equal(countPrintOccasional([], settings1928, false, bySlot1928), 0);
});
