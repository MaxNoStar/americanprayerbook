import assert from "node:assert/strict";
import { test } from "node:test";
import { COLLECTS_1662 } from "../../data/collects-1662.ts";
import { getCollect } from "../../data/collects.ts";
import lect1871 from "../../data/lectionary-1871.json" with { type: "json" };
import * as Lit1662 from "../../data/litany-1662.ts";
import * as L1662 from "../../data/liturgy-1662.ts";
import { PROPERS_1662 } from "../../data/propers-1662.ts";
import { afterCollects } from "./after-collects.ts";
import { FIRST_CHOICES, rubricPrinter, type Block, type OfficeChoices } from "./blocks.ts";
import { eveOf, HOLY_DAYS_1662, liturgicalDay, officeCollects } from "./calendar.ts";
import { resolveOffice } from "./lectionary.ts";
import { isAthanasianCreedDay, isBenedictusExcluded } from "./office-1662.ts";
import { officeDocument } from "./office-document.ts";
import { formatPsalmRef } from "./scripture.ts";
import { rubric1662Preset, sanitizeSettings } from "./settings.ts";
import type { DayOffice, OfficeId, Settings } from "./types.ts";

const on = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const DAILY_1871 = lect1871 as Record<string, DayOffice>;

function flatten(blocks: readonly Block[]): Block[] {
  const out: Block[] = [];
  for (const b of blocks) {
    out.push(b);
    if (b.kind === "section") out.push(...flatten(b.blocks));
  }
  return out;
}

const words = (text: string, n: number) => {
  const all = text.split(/\s+/);
  return all.length > n ? `${all.slice(0, n).join(" ")}…` : text;
};

const count = (rows: readonly unknown[]) => (rows.length > 1 ? ` (${rows.length})` : "");

function line(block: Block): string[] {
  switch (block.kind) {
    case "section":
      return [...(block.id ? [`#${block.id}`] : []), ...block.blocks.flatMap(line)];
    case "rubric":
      return [`¶ ${words(block.text, 5)}`];
    case "said":
      return [`  ${words(block.text, 3)}`];
    case "dialogue":
      return [`V: ${words(block.rows[0]!.min, 5)}${count(block.rows)}`];
    case "petitions":
      return [`V: ${words(block.rows[0]!.v, 5)}${count(block.rows)}`];
    case "turns":
    case "verses":
      return [`  ${words(block.lines[0]!, 3)}${count(block.lines)}`];
    case "canticle":
      return [`Canticle: ${block.title}${block.gloria ? ", with the Gloria Patri" : ""}`];
    case "collects":
      return block.collects.map((c) => `Collect: ${c.title}`);
    case "bracketed":
      return [`  ${words(block.prayer.before, 3)} [${block.names || "*"}]`];
    case "hymn":
      return [`Hymn ${block.hymn.n}${block.rubric ? `: ${block.rubric}` : ""}`];
    case "choice":
      return [`<${block.options.map((o) => (o.id === block.value ? o.id.toUpperCase() : o.id)).join(" ")}>`];
    case "occasional-picker":
      return [`[picker:${block.slot} ${block.selected.length}/${block.options.length}]`];
    case "psalms":
      return [`Psalms: ${block.psalms.map(formatPsalmRef).join("; ")}`];
    case "lesson":
      return [`${block.heading}: ${block.reference}`];
    case "reading":
      return [`Reading: ${block.id} (${block.why})`];
    default:
      return [`${block.kind === "heading" ? "" : `${block.kind}: `}${words(block.text, 5)}`];
  }
}

function doc1662(
  date: Date,
  id: OfficeId,
  settings: Partial<Settings> = {},
  choices: Partial<OfficeChoices> = {},
  occasionalIds: readonly string[] = [],
) {
  return officeDocument(
    date,
    id,
    { ...sanitizeSettings({}), ...rubric1662Preset("1662"), ...settings },
    { ...FIRST_CHOICES, ...choices },
    occasionalIds,
  );
}

const outline1662 = (...args: Parameters<typeof doc1662>) => doc1662(...args).blocks.flatMap(line);

// Wednesday 2 December 2026: feria in Advent I, Day 2 of the 30-day psalter.
const FERIA = on(2026, 12, 2);
const ASH_WEDNESDAY = on(2027, 2, 10);
const GOOD_FRIDAY = on(2027, 3, 26);
const EASTER = on(2027, 3, 28);

test("1662 Morning Prayer on a feria emits the full historic 1662 order", () => {
  const doc = doc1662(FERIA, "mp");
  const flat = flatten(doc.blocks);

  assert.deepEqual(doc.blocks.flatMap(line), [
    "title: The Order for Morning Prayer",
    "¶ At the beginning of Morning…",
    "  When the wicked…",
    "source: Ezek. xviii. 27.",
    "¶ Then shall the Minister say,",
    "  DEARLY beloved brethren,…",
    "¶ A general Confession to be…",
    "  ALMIGHTY and most…",
    "¶ The Absolution, or Remission of…",
    "  ALMIGHTY God, the…",
    "¶ The people shall answer here,…",
    "¶ Then the Minister shall kneel,…",
    "  OUR Father, which…",
    "¶ Then likewise he shall say,",
    "V: O Lord, open thou our… (2)",
    "¶ Here all standing up, the…",
    "V: Glory be to the Father,… (2)",
    "¶ Then shall be said or…",
    "Canticle: Venite, exultemus Domino, with the Gloria Patri",
    "¶ Then shall follow the Psalms…",
    "Psalms: Psalm 9; Psalm 10; Psalm 11",
    "¶ Then shall be read distinctly…",
    "The First Lesson: Isaiah 16",
    "<TE-DEUM benedicite>",
    "Canticle: Te Deum laudamus",
    "The Second Lesson: Acts 3",
    "<BENEDICTUS jubilate>",
    "Canticle: Benedictus, with the Gloria Patri",
    "¶ Then shall be sung or…",
    "  I BELIEVE in…",
    "¶ And after that, these Prayers…",
    "V: The Lord be with you.",
    "bidding: Let us pray.",
    "  Lord, have mercy… (3)",
    "¶ Then the Minister, Clerks, and…",
    "  OUR Father, which…",
    "¶ Then the Priest standing up…",
    "V: O Lord, shew thy mercy… (6)",
    "¶ Then shall follow three Collects;…",
    "#prayers",
    "The Collect of the Day",
    "Collect: The First Sunday in Advent",
    "The Second Collect, for Peace",
    "  O GOD, who…",
    "The Third Collect, for Grace",
    "  O LORD, our…",
    "¶ In Quires and Places where…",
    "¶ Then these Prayers following are…",
    "<PRAYERS litany>",
    "A Prayer for The President…",
    "<RULER governor>",
    "  O LORD, our…",
    "A Prayer for the Clergy…",
    "  ALMIGHTY and everlasting…",
    "[picker:prayers 0/10]",
    "A Collect or Prayer for…",
    "  O GOD, the… [*]",
    "note: This to be said when…",
    "A General Thanksgiving",
    "  ALMIGHTY God, Father… [*]",
    "note: This to be said when…",
    "[picker:thanksgivings 0/7]",
    "A Prayer of St. Chrysostom",
    "  ALMIGHTY God, who…",
    "2 Cor. xiii.",
    "  THE grace of…",
    "end: Here endeth the Order of…",
  ]);

  // First Lord's Prayer has the doxology; second (after the Lesser Litany) does not.
  const lordsPrayers = flat.filter(
    (b): b is Extract<Block, { kind: "said" }> => b.kind === "said" && b.text.startsWith("OUR Father, which"),
  );
  assert.equal(lordsPrayers.length, 2);
  assert.match(lordsPrayers[0]!.text, /For thine is the kingdom/);
  assert.doesNotMatch(lordsPrayers[1]!.text, /For thine is the kingdom/);

  // 1662 authentic wording spot checks.
  const saidTexts = flat
    .filter((b): b is Extract<Block, { kind: "said" }> => b.kind === "said")
    .map((b) => b.text)
    .join("\n");
  assert.match(saidTexts, /dissemble nor cloke/);
  assert.match(saidTexts, /Christ Jesu our Lord/);
  assert.match(saidTexts, /holy Catholick Church/);
  assert.equal(
    flat.some((b) => b.kind === "dialogue" && b.rows.some((r) => r.min === "O God, make speed to save us.")),
    true,
  );
  // Venite has all 11 verses of Coverdale Psalm 95.
  const venite = flat.find(
    (b): b is Extract<Block, { kind: "canticle" }> => b.kind === "canticle" && b.title === "Venite, exultemus Domino",
  );
  assert.equal(venite?.lines.length, 11);
  assert.equal(venite?.gloria, true);
  // No Nicene Creed choice in 1662.
  assert.ok(!flat.some((b) => b.kind === "choice" && b.name === "creed"));
});

test("1662 Evening Prayer omits Venite, Gloria in excelsis, and Litany/Penitential choice", () => {
  const doc = doc1662(FERIA, "ep");
  const flat = flatten(doc.blocks);
  const lines = doc.blocks.flatMap(line);

  assert.equal(lines[0], "title: The Order for Evening Prayer");
  assert.equal(lines.at(-1), "end: Here endeth the Order of…");
  assert.ok(!flat.some((b) => b.kind === "canticle" && b.title === "Venite, exultemus Domino"));
  assert.ok(!flat.some((b) => b.kind === "canticle" && b.title === "Gloria in excelsis"));
  assert.ok(!flat.some((b) => b.kind === "choice" && b.name === "afterCollects"));
  assert.ok(!flat.some((b) => b.kind === "choice" && b.name === "creed"));
  assert.ok(!flat.some((b) => b.kind === "choice" && b.name === "creed1662"));
  assert.ok(!flat.some((b) => b.kind === "choice" && b.name === "president"));
  assert.ok(lines.includes("<MAGNIFICAT cantate>"));
  assert.ok(lines.includes("<NUNC deus>"));
  assert.ok(lines.includes("The Second Collect at Evening…"));
  assert.ok(lines.includes("The Third Collect, for Aid…"));
  assert.ok(lines.includes("2 Cor. xiii."));
});

test("1662 always says the full exhortation regardless of extraPrayers", () => {
  for (const office of ["mp", "ep"] as const) {
    const lines = outline1662(FERIA, office, { extraPrayers: false });
    assert.ok(lines.includes("  DEARLY beloved brethren,…"));
    assert.ok(lines.includes("  ALMIGHTY and most…"));
  }
});

test("1662 lay reader replaces Absolution (omitting post-Absolution Amen rubric) and Salutation", () => {
  const flat = flatten(doc1662(FERIA, "mp", { layReader: true }).blocks);
  assert.ok(flat.some((b) => b.kind === "said" && b.text.startsWith("GRANT, we beseech thee, merciful Lord")));
  assert.ok(!flat.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.postAbsolutionAmen));
  assert.ok(
    flat.some(
      (b) => b.kind === "dialogue" && b.rows.some((r) => r.min === "O Lord, hear our prayer."),
    ),
  );
  assert.ok(!flat.some((b) => b.kind === "dialogue" && b.rows.some((r) => r.min === "The Lord be with you.")));
});

test("hiding rubrics in 1662 removes rubrics, notes, and hymn rubrics, and nothing else", () => {
  for (const date of [FERIA, on(2026, 12, 19), on(2026, 12, 25), ASH_WEDNESDAY, EASTER]) {
    for (const id of ["mp", "ep"] as const) {
      for (const after of ["prayers", "litany"] as const) {
        const shown = outline1662(date, id, { marianAnthems: true, hymns: true, afterCollects: after });
        const hidden = outline1662(date, id, {
          marianAnthems: true,
          hymns: true,
          afterCollects: after,
          showRubrics: false,
        });
        assert.deepEqual(
          hidden,
          shown.filter((l) => !/^(¶|note:) /.test(l)).map((l) => l.replace(/^(Hymn \w+): .*/, "$1")),
          `${date.toDateString()} ${id} ${after}`,
        );
      }
    }
  }
});

test("1662 Benedicite ends with Ananias, Azarias, and Misael and keeps Gloria Patri", () => {
  const flat = flatten(doc1662(FERIA, "mp", {}, { mpCanticle: "benedicite" }).blocks);
  const benedicite = flat.find(
    (b): b is Extract<Block, { kind: "canticle" }> => b.kind === "canticle" && b.title === "Benedicite, omnia opera",
  );
  assert.ok(benedicite);
  assert.equal(benedicite.lines.length, 32);
  assert.equal(benedicite.gloria, true);
  assert.match(benedicite.lines.at(-1)!, /O Ananias, Azarias, and Misael/);
});

test("all 13 Athanasian Creed days are appointed at 1662 Morning Prayer only, never at Evening Prayer or weekdays", () => {
  // In civil year 2026, none of the 9 fixed Athanasian feasts collide with a Sunday,
  // Ash Wednesday, or Holy Week, so all 13 feasts are kept.
  const expected2026 = [
    "2026-01-06", // Epiphany
    "2026-02-24", // St. Matthias
    "2026-04-05", // Easter Day
    "2026-05-14", // Ascension Day
    "2026-05-24", // Whitsunday
    "2026-05-31", // Trinity Sunday
    "2026-06-24", // St. John Baptist
    "2026-07-25", // St. James
    "2026-08-24", // St. Bartholomew
    "2026-09-21", // St. Matthew
    "2026-10-28", // SS. Simon and Jude
    "2026-11-30", // St. Andrew
    "2026-12-25", // Christmas Day
  ];
  const found2026: string[] = [];
  for (let d = on(2026, 1, 1); d < on(2027, 1, 1); d.setDate(d.getDate() + 1)) {
    const day = liturgicalDay(d, "1662");
    if (isAthanasianCreedDay(day)) found2026.push(day.date);
  }
  assert.deepEqual(found2026, expected2026);

  // Every appointed day renders Quicunque Vult (42 verses) at MP by default, allows switching to Apostles',
  // and NEVER renders Quicunque Vult at EP.
  for (const iso of expected2026) {
    const [y, m, d] = iso.split("-").map(Number);
    const date = on(y!, m!, d!);
    const mpFlat = flatten(doc1662(date, "mp").blocks);
    assert.ok(mpFlat.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.athanasianCreed), iso);
    assert.ok(
      mpFlat.some((b) => b.kind === "choice" && b.name === "creed1662" && b.value === "athanasian"),
      iso,
    );
    assert.ok(mpFlat.some((b) => b.kind === "heading" && b.text === "The Creed of Saint Athanasius"), iso);
    assert.ok(mpFlat.some((b) => b.kind === "subtitle" && b.text === "Quicunque Vult"), iso);
    const verses = mpFlat.find((b): b is Extract<Block, { kind: "verses" }> => b.kind === "verses");
    assert.equal(verses?.lines.length, 42, iso);

    // Switching the ephemeral choice to "apostles" renders the 1662 Apostles' Creed.
    const mpApostles = flatten(doc1662(date, "mp", {}, { creed1662: "apostles" }).blocks);
    assert.ok(
      mpApostles.some((b) => b.kind === "said" && b.text === L1662.APOSTLES_CREED_1662),
      `${iso} switched to apostles`,
    );
    assert.ok(!mpApostles.some((b) => b.kind === "verses"), `${iso} no verses when apostles selected`);

    // Evening Prayer NEVER says the Athanasian Creed.
    const epFlat = flatten(doc1662(date, "ep").blocks);
    assert.ok(!epFlat.some((b) => b.kind === "choice" && b.name === "creed1662"), `${iso} ep`);
    assert.ok(!epFlat.some((b) => b.kind === "verses"), `${iso} ep verses`);
    assert.ok(epFlat.some((b) => b.kind === "said" && b.text === L1662.APOSTLES_CREED_1662), `${iso} ep`);
  }

  // Negative checks: weekdays in Easter, Ascension, Whitsun, Trinity, Christmas, and Epiphany weeks,
  // plus non-appointed red-letter feasts (Purification, Annunciation, All Saints).
  const nonAthanasian = [
    on(2027, 3, 29), // Easter Monday
    on(2027, 3, 30), // Easter Tuesday
    on(2027, 3, 31), // Easter Wednesday
    on(2027, 5, 7), // Friday after Ascension
    on(2027, 5, 8), // Saturday after Ascension
    on(2027, 5, 17), // Whit Monday
    on(2027, 5, 18), // Whit Tuesday
    on(2027, 5, 24), // Monday after Trinity
    on(2026, 12, 26), // St. Stephen (Christmas octave)
    on(2026, 12, 29), // Christmas weekday
    on(2027, 1, 7), // Epiphany weekday
    on(2027, 2, 2), // Purification
    on(2026, 3, 25), // Annunciation
    on(2027, 11, 1), // All Saints
  ];
  for (const date of nonAthanasian) {
    assert.equal(isAthanasianCreedDay(liturgicalDay(date, "1662")), false, date.toDateString());
    const flat = flatten(doc1662(date, "mp").blocks);
    assert.ok(!flat.some((b) => b.kind === "choice" && b.name === "creed1662"), date.toDateString());
  }
});

test("US vs Royal state prayers switch suffrages, closing prayers, and 1662 Litany", () => {
  // US civil prayers (default)
  const usMp = flatten(doc1662(FERIA, "mp", { statePrayers: "us" }).blocks);
  const usEp = flatten(doc1662(FERIA, "ep", { statePrayers: "us" }).blocks);
  for (const blocks of [usMp, usEp]) {
    assert.ok(
      blocks.some((b) => b.kind === "dialogue" && b.rows.some((r) => r.min === "O Lord, save the State.")),
    );
    assert.ok(
      blocks.some(
        (b) =>
          b.kind === "heading" &&
          b.text === "A Prayer for The President of the United States, and all in Civil Authority",
      ),
    );
    assert.ok(!blocks.some((b) => b.kind === "heading" && b.text === "A Prayer for Congress"));
    assert.ok(!blocks.some((b) => b.kind === "heading" && b.text.includes("King")));
    assert.ok(blocks.some((b) => b.kind === "rubric" && b.text.startsWith("Then these Prayers following")));
    assert.ok(!blocks.some((b) => b.kind === "rubric" && b.text.startsWith("Then these five Prayers following")));
  }
  assert.ok(usMp.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.afterCollectsMpUs));
  assert.ok(usEp.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.afterCollectsEpUs));

  const usLitany = flatten(doc1662(FERIA, "mp", { statePrayers: "us", afterCollects: "litany" }).blocks);
  const usPetitions = usLitany
    .filter((b): b is Extract<Block, { kind: "petitions" }> => b.kind === "petitions")
    .flatMap((b) => b.rows.map((r) => r.v))
    .join("\n");
  assert.equal(Lit1662.litanyIntercessions1662("us").length, 17);
  assert.match(usPetitions, /The President of the United States/);
  assert.match(usPetitions, /Christian Rulers and Magistrates/);
  assert.doesNotMatch(usPetitions, /King CHARLES/);
  assert.ok(usLitany.some((b) => b.kind === "heading" && b.text === "A Prayer of St. Chrysostom"));

  // Historic 1662 Restoration Royal prayers
  const royalMp = flatten(doc1662(FERIA, "mp", { statePrayers: "royal" }).blocks);
  const royalEp = flatten(doc1662(FERIA, "ep", { statePrayers: "royal" }).blocks);
  for (const blocks of [royalMp, royalEp]) {
    assert.ok(
      blocks.some((b) => b.kind === "dialogue" && b.rows.some((r) => r.min === "O Lord, save the King.")),
    );
    assert.ok(blocks.some((b) => b.kind === "heading" && b.text === "A Prayer for the King’s Majesty"));
    assert.ok(blocks.some((b) => b.kind === "heading" && b.text === "A Prayer for the Royal Family"));
    assert.ok(blocks.some((b) => b.kind === "said" && b.text.includes("King CHARLES")));
    assert.ok(blocks.some((b) => b.kind === "said" && b.text.includes("Queen Catherine")));
    assert.ok(!blocks.some((b) => b.kind === "heading" && b.text === "A Prayer for Congress"));
    assert.ok(!blocks.some((b) => b.kind === "choice" && b.name === "president"));
    assert.ok(
      blocks.some((b) => b.kind === "rubric" && b.text.startsWith("Then these five Prayers following")),
    );
  }
  assert.ok(royalMp.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.afterCollectsMp));
  assert.ok(royalEp.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.afterCollectsEp));

  const royalLitany = flatten(
    doc1662(FERIA, "mp", { statePrayers: "royal", afterCollects: "litany" }).blocks,
  );
  const royalPetitions = royalLitany
    .filter((b): b is Extract<Block, { kind: "petitions" }> => b.kind === "petitions")
    .flatMap((b) => b.rows.map((r) => r.v))
    .join("\n");
  assert.equal(Lit1662.litanyIntercessions1662("royal").length, 21);
  assert.match(royalPetitions, /CHARLES our most gracious King and Governour/);
  assert.match(royalPetitions, /Queen Catherine, Mary the Queen-Mother, James Duke of York/);
  assert.match(royalPetitions, /Lords of the Council/);
  assert.doesNotMatch(royalPetitions, /President/);

  // Prayer lists populate 1662 bracketed prayers and suppress asterisked notes.
  const listed = flatten(
    doc1662(FERIA, "mp", { intercessions: ["Anna", "John"], thanksgivings: ["the harvest"] }).blocks,
  );
  const bracketed = listed.filter(
    (b): b is Extract<Block, { kind: "bracketed" }> => b.kind === "bracketed",
  );
  assert.deepEqual(
    bracketed.map((b) => b.names),
    ["Anna and John", "the harvest"],
  );
  assert.ok(!listed.some((b) => b.kind === "note"));
});

test("Day 19 Venite & Cantate, Day 12 Deus, Easter Anthems, and Ash Wednesday / Good Friday Venite", () => {
  // Easter Day: Easter Anthems (8 vv., with Gloria Patri) replace Venite.
  for (const easterDate of [EASTER, on(2076, 4, 19)]) {
    const flat = flatten(doc1662(easterDate, "mp").blocks);
    const anthem = flat.find(
      (b): b is Extract<Block, { kind: "canticle" }> => b.kind === "canticle" && b.title === "Easter Anthems",
    );
    assert.ok(anthem, easterDate.toDateString());
    assert.equal(anthem.lines.length, 8);
    assert.equal(anthem.gloria, true);
    assert.match(anthem.lines[1]!, /^Not with the old leaven/);
    assert.ok(!flat.some((b) => b.kind === "canticle" && b.title === "Venite, exultemus Domino"));
  }

  // Ordinary 19th with 30-day psalter: Venite omitted at MP, Cantate excluded at EP.
  const day19Mp = flatten(doc1662(on(2026, 12, 19), "mp").blocks);
  assert.ok(day19Mp.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.venite19th));
  assert.ok(!day19Mp.some((b) => b.kind === "canticle" && b.title === "Venite, exultemus Domino"));

  const day19Ep = flatten(doc1662(on(2026, 12, 19), "ep", {}, { epCanticle: "cantate" }).blocks);
  assert.ok(day19Ep.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.cantateExcluded));
  assert.ok(!day19Ep.some((b) => b.kind === "choice" && b.name === "epCanticle"));
  assert.ok(day19Ep.some((b) => b.kind === "canticle" && b.title === "Magnificat"));

  // With 1928 psalter on the 19th, Venite and Cantate are not omitted by the 30-day rule.
  const day19LectPs = flatten(doc1662(on(2026, 12, 19), "mp", { psalter: "1928" }).blocks);
  assert.ok(day19LectPs.some((b) => b.kind === "canticle" && b.title === "Venite, exultemus Domino"));

  // Whitsunday on May 19, 2024: Proper Psalms replace 95/98, so Venite & Cantate are kept when useProperPsalms is on,
  // and omitted when useProperPsalms is off.
  const whit19Proper = flatten(doc1662(on(2024, 5, 19), "mp", { useProperPsalms: true }).blocks);
  assert.ok(whit19Proper.some((b) => b.kind === "canticle" && b.title === "Venite, exultemus Domino"));
  const whit19Plain = flatten(doc1662(on(2024, 5, 19), "mp", { useProperPsalms: false }).blocks);
  assert.ok(!whit19Plain.some((b) => b.kind === "canticle" && b.title === "Venite, exultemus Domino"));

  // Ordinary 12th with 30-day psalter: Deus misereatur excluded at EP.
  const day12Ep = flatten(doc1662(on(2026, 12, 12), "ep", {}, { epGospelCanticle: "deus" }).blocks);
  assert.ok(day12Ep.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.deusExcluded));
  assert.ok(!day12Ep.some((b) => b.kind === "choice" && b.name === "epGospelCanticle"));
  assert.ok(day12Ep.some((b) => b.kind === "canticle" && b.title === "Nunc dimittis"));

  // Ash Wednesday and Good Friday keep the Venite in 1662 (unlike 1928), and Ash Wed MP notes Commination.
  for (const date of [ASH_WEDNESDAY, GOOD_FRIDAY]) {
    const flat = flatten(doc1662(date, "mp").blocks);
    assert.ok(
      flat.some((b) => b.kind === "canticle" && b.title === "Venite, exultemus Domino"),
      date.toDateString(),
    );
  }
  for (const after of ["prayers", "litany"] as const) {
    const ashMp = flatten(doc1662(ASH_WEDNESDAY, "mp", { afterCollects: after }).blocks);
    assert.ok(
      ashMp.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.ashWednesdayCommination),
      `Ash Wed MP (${after})`,
    );
  }
  const ashEp = flatten(doc1662(ASH_WEDNESDAY, "ep").blocks);
  assert.ok(!ashEp.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.ashWednesdayCommination));

  // No Venite antiphons and no Thanksgiving canticle in 1662.
  for (const date of [on(2026, 12, 25), on(2026, 11, 26), on(2027, 5, 16)]) {
    const flat = flatten(doc1662(date, "mp").blocks);
    assert.ok(!flat.some((b) => b.kind === "antiphon"), date.toDateString());
    assert.ok(
      flat.some((b) => b.kind === "canticle" && b.title === "Venite, exultemus Domino"),
      date.toDateString(),
    );
  }
});

test("Benedictus is excluded on St. John Baptist’s Day and whenever Luke 1:68–79 is the Second Lesson", () => {
  const feriaDay = liturgicalDay(FERIA, "1662");
  assert.equal(isBenedictusExcluded(feriaDay, "Luke 1"), true);
  assert.equal(isBenedictusExcluded(feriaDay, "Luke 1:39-80"), true);
  assert.equal(isBenedictusExcluded(feriaDay, "Luke 1:46-80"), true);
  assert.equal(isBenedictusExcluded(feriaDay, "Luke 1:67-80"), true);
  assert.equal(isBenedictusExcluded(feriaDay, "Luke 1:68-79"), true);
  assert.equal(isBenedictusExcluded(feriaDay, "Luke 1:1-38"), false);
  assert.equal(isBenedictusExcluded(feriaDay, "Luke 1:57-66"), false);
  assert.equal(isBenedictusExcluded(feriaDay, "Luke 2:1-14"), false);
  assert.equal(isBenedictusExcluded(feriaDay, "Matthew 3"), false);

  // St. John Baptist's Day (Wed 24 June 2026): excluded even though MP2 is Matthew 3.
  const baptist = flatten(doc1662(on(2026, 6, 24), "mp").blocks);
  assert.ok(baptist.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.benedictusExcluded));
  assert.ok(!baptist.some((b) => b.kind === "choice" && b.name === "mpGospelCanticle"));
  assert.ok(baptist.some((b) => b.kind === "canticle" && b.title === "Jubilate Deo"));

  // 1662 lectionary: Feb 18 (Luke 1:39-80), Jun 17 (Luke 1), Oct 15 (Luke 1:39-80) exclude Benedictus.
  for (const date of [on(2026, 2, 18), on(2026, 6, 17), on(2026, 10, 15)]) {
    const flat = flatten(doc1662(date, "mp").blocks);
    assert.ok(
      flat.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.benedictusExcluded),
      date.toDateString(),
    );
    assert.ok(!flat.some((b) => b.kind === "choice" && b.name === "mpGospelCanticle"), date.toDateString());
    assert.ok(flat.some((b) => b.kind === "canticle" && b.title === "Jubilate Deo"), date.toDateString());
  }

  // 1662 lectionary: Feb 17 & Oct 14 (Luke 1:1-38) do NOT exclude Benedictus.
  for (const date of [on(2026, 2, 17), on(2026, 10, 14)]) {
    const flat = flatten(doc1662(date, "mp").blocks);
    assert.ok(flat.some((b) => b.kind === "choice" && b.name === "mpGospelCanticle"), date.toDateString());
  }

  // 1871 lectionary: Mar 25 (Luke 1:46-80 on Annunciation) excludes Benedictus.
  const mar25 = flatten(doc1662(on(2026, 3, 25), "mp", { lectionary: "1871" }).blocks);
  assert.ok(mar25.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.benedictusExcluded));
});

test("1662 collects, Ember Week prayers, 16-vigil fasts, Red-Letter eves, and concurrence", () => {
  // 84 authentic 1662 collects, 24 fixed red-letter feasts (no Transfiguration).
  assert.equal(Object.keys(COLLECTS_1662).length, 84);
  assert.equal(HOLY_DAYS_1662.length, 24);
  assert.ok(!HOLY_DAYS_1662.some((h) => h.id === "transfiguration"));
  assert.equal(getCollect("next-before-advent", "1662").title, "The Twenty-fifth Sunday after Trinity");
  assert.match(getCollect("advent-4", "1662").text, /through the satisfaction of thy Son/);
  assert.match(getCollect("good-friday-3", "1662").text, /Jews, Turks, Infidels, and Hereticks/);

  // Christmas repeat ends Dec 31 (NOT Jan 1); Circumcision serves Jan 2–5 including 2nd Sunday after Christmas.
  assert.deepEqual(liturgicalDay(on(2026, 12, 26), "1662").collects, ["stephen", "christmas"]);
  assert.deepEqual(liturgicalDay(on(2027, 1, 1), "1662").collects, ["circumcision"]);
  assert.deepEqual(liturgicalDay(on(2028, 1, 2), "1662").collects, ["circumcision"]);
  assert.equal(liturgicalDay(on(2028, 1, 2), "1662").weekKey, "christmas-2");

  // Ash Wednesday repeats through Easter Even (including Holy Week), and Holy Mon–Thu use palm-sunday.
  assert.deepEqual(liturgicalDay(on(2027, 3, 22), "1662").collects, ["palm-sunday", "ash-wednesday"]);
  assert.deepEqual(liturgicalDay(on(2027, 3, 26), "1662").collects, [
    "good-friday",
    "good-friday-2",
    "good-friday-3",
    "ash-wednesday",
  ]);
  assert.deepEqual(liturgicalDay(on(2027, 3, 27), "1662").collects, ["easter-even", "ash-wednesday"]);

  // Easter Mon/Tue use easter; Whit Mon/Tue use whitsunday; no Epiphany/All Saints octave repeats.
  assert.deepEqual(liturgicalDay(on(2027, 3, 29), "1662").collects, ["easter"]);
  assert.deepEqual(liturgicalDay(on(2027, 5, 17), "1662").collects, ["whitsunday"]);
  assert.deepEqual(liturgicalDay(on(2027, 1, 11), "1662").collects, ["epiphany-1"]);
  assert.deepEqual(liturgicalDay(on(2027, 11, 3), "1662").collects, ["trinity-23"]);

  // No Transfiguration, Independence Day, or Thanksgiving Day in 1662.
  assert.equal(liturgicalDay(on(2026, 8, 6), "1662").holyDay, null);
  assert.equal(liturgicalDay(on(2026, 7, 4), "1662").sundayName, "The Fourth Sunday after Trinity");
  assert.equal(liturgicalDay(on(2026, 11, 26), "1662").collectId, "next-before-advent");

  // Concurrence without transfer: St. Andrew on Advent I (2025-11-30) and Annunciation on Maundy Thu (2027-03-25) yield.
  assert.equal(liturgicalDay(on(2025, 11, 30), "1662").holyDay, null);
  assert.equal(liturgicalDay(on(2025, 12, 1), "1662").holyDay, null);
  assert.equal(liturgicalDay(on(2027, 3, 25), "1662").holyDay, null);
  assert.equal(liturgicalDay(on(2027, 4, 5), "1662").holyDay, null);

  // Ember Days in 1662 keep Sunday's collect and emit both Ember Week prayers in afterCollects,
  // including after the Litany on Ember Wednesday and Friday mornings.
  const emberWed = on(2027, 2, 17);
  assert.equal(liturgicalDay(emberWed, "1662").isEmberDay, true);
  assert.deepEqual(liturgicalDay(emberWed, "1662").collects, ["lent-1", "ash-wednesday"]);
  for (const after of ["prayers", "litany"] as const) {
    const mpFlat = flatten(doc1662(emberWed, "mp", { afterCollects: after }).blocks);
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
    assert.ok(emberRubricIdx >= 0, `emberWed mp (${after}) rubric`);
    assert.ok(ember1Idx > emberRubricIdx, `emberWed mp (${after}) first Ember prayer`);
    assert.ok(ember2Idx > ember1Idx, `emberWed mp (${after}) second Ember prayer`);
    assert.ok(chrysostomIdx > ember2Idx, `emberWed mp (${after}) before Chrysostom`);
    if (after === "litany") {
      const litanyIdx = mpFlat.findIndex((b) => b.kind === "section" && b.id === "litany");
      const litanyEndIdx = mpFlat.findIndex(
        (b) =>
          b.kind === "rubric" &&
          b.text === Lit1662.LITANY_1662_END_RUBRIC &&
          b.closing === true,
      );
      assert.ok(litanyIdx >= 0, "emberWed mp (litany) includes #litany");
      assert.ok(litanyEndIdx > litanyIdx, "emberWed mp (litany) includes closing rubric");
      assert.ok(
        emberRubricIdx > litanyEndIdx,
        "emberWed mp (litany) places Ember prayers after Litany",
      );
    }
  }
  const emberEpFlat = flatten(doc1662(emberWed, "ep").blocks);
  assert.ok(
    emberEpFlat.some((b) => b.kind === "rubric" && b.text === L1662.RUBRICS_1662.emberWeeks),
    "ep",
  );
  assert.ok(
    emberEpFlat.some((b) => b.kind === "heading" && b.text === "In the Ember Weeks"),
    "ep",
  );
  assert.ok(emberEpFlat.some((b) => b.kind === "heading" && b.text === "Or this"), "ep");
  assert.ok(
    !flatten(doc1662(FERIA, "mp").blocks).some(
      (b) => b.kind === "heading" && b.text === "In the Ember Weeks",
    ),
  );

  // 1662 Vigils & Fasts: Christmas Day alone exempt among Fridays; Rogation fasts; Monday feast shifts vigil to Saturday.
  // Suppressed feasts and non-vigil feast eves do NOT mark fasting Vigils.
  assert.equal(liturgicalDay(on(2026, 12, 25), "1662").isFast, false, "Christmas Friday does not fast");
  assert.equal(liturgicalDay(on(2027, 1, 1), "1662").isFast, true, "Circumcision Friday fasts in 1662");
  assert.equal(liturgicalDay(on(2027, 5, 3), "1662").isFast, true, "Rogation Monday fasts in 1662");
  assert.equal(liturgicalDay(on(2026, 12, 24), "1662").isFast, true, "Christmas Eve vigil fasts");
  assert.equal(liturgicalDay(on(2027, 10, 30), "1662").isFast, true, "Monday All Saints shifts vigil to Saturday");
  assert.equal(liturgicalDay(on(2027, 10, 31), "1662").isFast, false, "Sunday never fasts");
  assert.equal(
    liturgicalDay(on(2026, 10, 31), "1662").isFast,
    false,
    "suppressed Sunday All Saints marks no Vigil fast",
  );
  assert.equal(
    liturgicalDay(on(2008, 3, 24), "1662").isFast,
    false,
    "Easter Monday before yielded Annunciation marks no Vigil fast",
  );
  assert.equal(
    liturgicalDay(on(2026, 12, 31), "1662").isFast,
    false,
    "Circumcision Eve is not a fasting Vigil",
  );
  assert.equal(
    liturgicalDay(on(2027, 1, 5), "1662").isFast,
    false,
    "Epiphany Eve is not a fasting Vigil",
  );
  assert.equal(
    liturgicalDay(on(2026, 9, 28), "1662").isFast,
    false,
    "St. Michael Eve is not a fasting Vigil",
  );

  // 1662 Eve collects: all 24 kept Red-Letter Feasts, Sundays, and Ascension (Transfiguration is Black-Letter).
  assert.equal(eveOf(on(2026, 12, 24), "1662")?.holyDay?.id, "christmas");
  assert.equal(eveOf(on(2026, 10, 27), "1662")?.holyDay?.id, "simon-jude");
  assert.equal(eveOf(on(2027, 10, 31), "1662")?.holyDay?.id, "all-saints");
  assert.deepEqual(officeCollects(on(2026, 12, 24), "ep", "1662").collects, ["christmas"]);

  // All 8 non-vigil Red-Letter Feasts take First Evensong / Eve Collects in 1662 when kept.
  const nonVigilEves: [Date, string][] = [
    [on(2026, 12, 31), "circumcision"], // Thu -> Fri Jan 1 (no Christmas repeat in 1662)
    [on(2027, 1, 5), "epiphany"], // Tue -> Wed Jan 6 Epiphany
    [on(2028, 1, 24), "paul"], // Mon -> Tue Jan 25 St. Paul
    [on(2026, 4, 24), "mark"], // Fri -> Sat Apr 25 St. Mark
    [on(2026, 4, 30), "philip-james"], // Thu -> Fri May 1 SS. Philip & James
    [on(2026, 6, 10), "barnabas"], // Wed -> Thu Jun 11 St. Barnabas
    [on(2026, 9, 28), "michael"], // Mon -> Tue Sep 29 St. Michael
    [on(2028, 10, 17), "luke"], // Tue -> Wed Oct 18 St. Luke
  ];
  for (const [eveDate, id] of nonVigilEves) {
    assert.equal(eveOf(eveDate, "1662")?.holyDay?.id, id, `${eveDate.toDateString()} eveOf`);
    assert.deepEqual(
      officeCollects(eveDate, "ep", "1662").collects,
      [id],
      `${eveDate.toDateString()} collects`,
    );
  }

  // Transfiguration is Black-Letter in 1662 (no Eve); suppressed Sunday feast yields to the Sunday's Eve.
  assert.equal(eveOf(on(2026, 8, 5), "1662"), null, "Transfiguration is Black-Letter in 1662");
  const satBeforeSunAllSaints = eveOf(on(2026, 10, 31), "1662");
  assert.equal(satBeforeSunAllSaints?.holyDay, null);
  assert.equal(satBeforeSunAllSaints?.isSunday, true);

  // 1662 Eve header subtitle, Eve rubric, and Collect on Circumcision Eve and Epiphany Eve.
  const circEveDoc = doc1662(on(2026, 12, 31), "ep");
  assert.equal(circEveDoc.heading.eve, "Eve of the Circumcision");
  assert.equal(doc1662(on(2027, 1, 5), "ep").heading.eve, "Epiphany Eve");
  const circEveFlat = flatten(circEveDoc.blocks);
  assert.ok(
    circEveFlat.some(
      (b) =>
        b.kind === "rubric" &&
        b.text ===
          "Note, that the Collect appointed for every Sunday, or for any Holy-day that hath a Vigil or Eve, shall be said at the Evening Service next before.",
    ),
  );
  const circEveCollects = circEveFlat.find(
    (b): b is Extract<Block, { kind: "collects" }> => b.kind === "collects",
  );
  assert.deepEqual(
    circEveCollects?.collects.map((c) => c.title),
    ["The Circumcision of Christ"],
  );

  // Saturday Red-Letter Holy Day EP before an ordinary Sunday keeps Second Evensong + Sunday commemoration.
  assert.equal(eveOf(on(2026, 7, 25), "1662"), null);
  assert.deepEqual(officeCollects(on(2026, 7, 25), "ep", "1662").collects, ["james", "trinity-8"]);
  assert.deepEqual(officeCollects(on(2024, 12, 28), "ep", "1662").collects, [
    "innocents",
    "christmas",
  ]);
});

test("propers-1662 and 1871 table fixes resolve accurately", () => {
  assert.equal(PROPERS_1662["all-saints"]!.mp.second, "Hebrews 11:33-12:6");
  assert.equal(DAILY_1871["01-01"]!.mp.first, "Genesis 17:9-27");
  assert.equal(DAILY_1871["12-21"]!.mp.second, "John 20:19-24");

  const s1662 = { ...sanitizeSettings({}), ...rubric1662Preset("1662") };
  // 25th Sunday after Trinity (2026-11-22), 26th (2035-11-18), 27th (2035-11-25), 2nd after Christmas (2028-01-02).
  assert.equal(resolveOffice(on(2026, 11, 22), "mp", s1662).first, "Proverbs 15");
  assert.equal(resolveOffice(on(2026, 11, 22), "ep", s1662).first, "Proverbs 16");
  assert.equal(resolveOffice(on(2035, 11, 18), "mp", s1662).first, "Proverbs 17");
  assert.equal(resolveOffice(on(2035, 11, 18), "ep", s1662).first, "Proverbs 19");
  assert.equal(resolveOffice(on(2035, 11, 25), "mp", s1662).first, "Isaiah 65");
  assert.equal(resolveOffice(on(2035, 11, 25), "ep", s1662).first, "Isaiah 66");
  assert.equal(resolveOffice(on(2028, 1, 2), "mp", s1662).first, "Isaiah 41");
  assert.equal(resolveOffice(on(2028, 1, 2), "ep", s1662).first, "Isaiah 43");

  // 1871 preset keeps 1871 Fixed Holy Day lessons on their dates while using 1662 Proper Psalms.
  const s1871 = { ...sanitizeSettings({}), ...rubric1662Preset("1871") };
  const xmas1871 = resolveOffice(on(2026, 12, 25), "mp", s1871);
  assert.equal(xmas1871.first, "Isaiah 9:1-8");
  assert.equal(xmas1871.second, "Luke 2:1-15");
  assert.deepEqual(
    xmas1871.psalms.map((p) => p.psalm),
    [19, 45, 85],
  );
});

test("1928-only choices coerce cleanly in 1662 without mutating stored settings", () => {
  // Canticles: benedictus-es -> te-deum, bonum -> magnificat, benedic -> nunc.
  const mpCoerced = flatten(doc1662(FERIA, "mp", {}, { mpCanticle: "benedictus-es" }).blocks);
  assert.ok(mpCoerced.some((b) => b.kind === "choice" && b.name === "mpCanticle" && b.value === "te-deum"));
  assert.ok(mpCoerced.some((b) => b.kind === "canticle" && b.title === "Te Deum laudamus"));

  const epCoerced = flatten(
    doc1662(FERIA, "ep", {}, { epCanticle: "bonum", epGospelCanticle: "benedic" }).blocks,
  );
  assert.ok(epCoerced.some((b) => b.kind === "choice" && b.name === "epCanticle" && b.value === "magnificat"));
  assert.ok(epCoerced.some((b) => b.kind === "choice" && b.name === "epGospelCanticle" && b.value === "nunc"));

  // afterCollects: "penitential" -> "prayers", "both" -> "litany" without mutating settings.
  const penSettings = { ...sanitizeSettings({}), ...rubric1662Preset("1662"), afterCollects: "penitential" as const };
  const penBlock = afterCollects("mp", penSettings, "ruler", rubricPrinter(true));
  const penFlat = flatten([penBlock]);
  assert.equal(penSettings.afterCollects, "penitential");
  assert.ok(penFlat.some((b) => b.kind === "choice" && b.name === "afterCollects" && b.value === "prayers"));
  assert.ok(!penFlat.some((b) => b.kind === "section" && b.id === "penitential"));

  const bothSettings = { ...sanitizeSettings({}), ...rubric1662Preset("1662"), afterCollects: "both" as const };
  const bothBlock = afterCollects("mp", bothSettings, "ruler", rubricPrinter(true));
  const bothFlat = flatten([bothBlock]);
  assert.equal(bothSettings.afterCollects, "both");
  assert.ok(bothFlat.some((b) => b.kind === "choice" && b.name === "afterCollects" && b.value === "litany"));
  assert.ok(bothFlat.some((b) => b.kind === "section" && b.id === "litany"));
  assert.ok(!bothFlat.some((b) => b.kind === "section" && b.id === "penitential"));

  // Nicene Creed setting is ignored in 1662.
  const niceneIgnored = flatten(doc1662(FERIA, "mp", { creed: "nicene" }).blocks);
  assert.ok(niceneIgnored.some((b) => b.kind === "said" && b.text === L1662.APOSTLES_CREED_1662));
  assert.ok(!niceneIgnored.some((b) => b.kind === "said" && b.text.includes("one substance")));
});

test("full-year 1662 sweep preserves order, valid collects, lessons, and psalms", () => {
  for (const lectionary of ["1662", "1871"] as const) {
    const preset = rubric1662Preset(lectionary);
    for (let date = on(2026, 11, 29); date < on(2027, 11, 28); date.setDate(date.getDate() + 1)) {
      for (const id of ["mp", "ep"] as const) {
        const doc = doc1662(date, id, preset);
        const lines = doc.blocks.flatMap(line);
        const flat = flatten(doc.blocks);
        const where = `${date.toDateString()} ${id} (${lectionary})`;

        const order = [
          `title: ${L1662.OFFICE_TITLES_1662[id]}`,
          "source:",
          "V: O Lord, open thou our… (2)",
          "V: Glory be to the Father,… (2)",
          "Psalms:",
          "The First Lesson:",
          "The Second Lesson:",
          "V: The Lord be with you.",
          "  Lord, have mercy… (3)",
          "V: O Lord, shew thy mercy… (6)",
          "#prayers",
          "Collect:",
          id === "mp" ? "The Second Collect, for Peace" : "The Second Collect at Evening…",
          "A Prayer of St. Chrysostom",
          "2 Cor. xiii.",
          "end: Here endeth the Order of…",
        ];
        const places = order.map((part) => lines.findIndex((l) => l.startsWith(part)));
        assert.ok(!places.includes(-1), `${where}: missing ${order[places.indexOf(-1)]}`);
        assert.deepEqual(places, [...places].sort((a, b) => a - b), where);
        assert.ok(!lines.some((l) => /undefined|^\s*$/.test(l)), `${where}: empty/undefined line`);

        // Every collect emitted is an authentic 1662 collect.
        const collectsBlock = flat.find(
          (b): b is Extract<Block, { kind: "collects" }> => b.kind === "collects",
        );
        assert.ok(collectsBlock && collectsBlock.collects.length >= 1, where);
        for (const c of collectsBlock.collects) {
          assert.ok(COLLECTS_1662[c.id], `${where}: non-1662 collect ${c.id}`);
        }
      }
    }
  }
});

test("1928 defaults and officeDocument output remain unchanged (regression guard)", () => {
  const defaults = sanitizeSettings({});
  assert.equal(defaults.prayerBook, "1928");
  assert.equal(defaults.statePrayers, "us");

  const mp = officeDocument(FERIA, "mp", defaults, FIRST_CHOICES);
  const ep = officeDocument(FERIA, "ep", defaults, FIRST_CHOICES);
  const mpFlat = flatten(mp.blocks);
  const epFlat = flatten(ep.blocks);

  const mpFirst = mpFlat[0];
  const epFirst = epFlat[0];
  const mpLast = mpFlat.at(-1);
  const epLast = epFlat.at(-1);
  assert.equal(mpFirst?.kind === "title" ? mpFirst.text : "", "Daily Morning Prayer");
  assert.equal(epFirst?.kind === "title" ? epFirst.text : "", "Daily Evening Prayer");
  assert.ok(mpFlat.some((b) => b.kind === "choice" && b.name === "creed"));
  assert.ok(
    mpFlat.some((b) => b.kind === "choice" && b.name === "afterCollects" && b.options.length === 4),
  );
  assert.ok(epFlat.some((b) => b.kind === "canticle" && b.title === "Gloria in excelsis"));
  assert.equal(mpLast?.kind === "end" ? mpLast.text : "", "Here endeth the Order of Morning Prayer.");
  assert.equal(epLast?.kind === "end" ? epLast.text : "", "Here endeth the Order of Evening Prayer.");
});

test("1662 optional readings cover Christmas, eves, Easter, proper weekdays, and Second Sunday after Christmas in both traditions", () => {
  const readingBlock1662 = (
    date: Date,
    office: OfficeId,
    readingTradition: Settings["readingTradition"],
    officeReading: Settings["officeReading"] = "both",
  ) =>
    flatten(doc1662(date, office, { officeReading, readingTradition }).blocks).find(
      (b): b is Extract<Block, { kind: "reading" }> => b.kind === "reading",
    );

  // Off by default; respects mp/ep-only modes; placed after the Creed and before the Salutation.
  assert.equal(readingBlock1662(on(2026, 12, 25), "mp", "traditional", "off"), undefined);
  assert.equal(readingBlock1662(on(2026, 12, 25), "ep", "traditional", "mp"), undefined);
  assert.equal(readingBlock1662(on(2026, 12, 25), "mp", "traditional", "ep"), undefined);
  const xmasMpOutline = outline1662(on(2026, 12, 25), "mp", { officeReading: "both" });
  const creedIdx = xmasMpOutline.indexOf("The Creed of Saint Athanasius");
  const readingIdx = xmasMpOutline.indexOf("#reading");
  const salutationIdx = xmasMpOutline.indexOf("V: The Lord be with you.");
  assert.ok(creedIdx >= 0 && readingIdx > creedIdx && salutationIdx > readingIdx);

  for (const trad of ["traditional", "anglo-catholic"] as const) {
    const isTrad = trad === "traditional";

    // Christmas Eve EP (weekday 2026 & Advent IV Sunday 2028)
    for (const eveDate of [on(2026, 12, 24), on(2028, 12, 24)]) {
      assert.deepEqual(
        readingBlock1662(eveDate, "ep", trad),
        {
          kind: "reading",
          id: isTrad ? "calvin-eve-christmas" : "keble-eve-christmas",
          why: "eve",
          connection: "For the Eve of Christmas",
        },
        `1662 Christmas Eve ${eveDate.toDateString()} (${trad})`,
      );
    }

    // Christmas Day MP & EP
    const xmasMp = readingBlock1662(on(2026, 12, 25), "mp", trad);
    const xmasEp = readingBlock1662(on(2026, 12, 25), "ep", trad);
    assert.deepEqual(xmasMp, {
      kind: "reading",
      id: "leo-christmas",
      why: "gospel",
      connection: "For Christmas Day",
    });
    assert.deepEqual(xmasEp, {
      kind: "reading",
      id: isTrad ? "homilies-ep-christmas" : "chrysostom-ep-christmas",
      why: "ep",
      connection: "For Christmas Day · Evening",
    });

    // St. Stephen MP & EP
    assert.deepEqual(readingBlock1662(on(2026, 12, 26), "mp", trad), {
      kind: "reading",
      id: isTrad ? "luther-stephen" : "jerome-stephen",
      why: "gospel",
      connection: "For St. Stephen’s Day",
    });
    assert.deepEqual(readingBlock1662(on(2026, 12, 26), "ep", trad), {
      kind: "reading",
      id: "chrysostom-ep-stephen",
      why: "ep",
      connection: "For St. Stephen’s Day · Evening",
    });

    // Easter Even MP & EP (Eve of Easter)
    assert.deepEqual(readingBlock1662(on(2027, 3, 27), "mp", trad), {
      kind: "reading",
      id: isTrad ? "calvin-easter-even" : "keble-easter-even",
      why: "gospel",
      connection: "For Easter Even",
    });
    assert.deepEqual(readingBlock1662(on(2027, 3, 27), "ep", trad), {
      kind: "reading",
      id: isTrad ? "calvin-eve-easter" : "athanasius-eve-easter",
      why: "eve",
      connection: "For the Eve of Easter",
    });

    // Easter Day MP & EP
    assert.deepEqual(readingBlock1662(EASTER, "mp", trad), {
      kind: "reading",
      id: "gregory-nazianzen-easter",
      why: "gospel",
      connection: "For Easter Day",
    });
    assert.deepEqual(readingBlock1662(EASTER, "ep", trad), {
      kind: "reading",
      id: isTrad ? "homilies-ep-easter" : "newman-ep-easter",
      why: "ep",
      connection: "For Easter Day · Evening",
    });

    // All 8 1662 proper weekdays (Holy Mon–Thu, Easter Mon–Tue, Whit Mon–Tue)
    const weekdays: [Date, string, string, string][] = [
      [on(2027, 3, 22), isTrad ? "calvin-holy-monday" : "andrewes-holy-monday", isTrad ? "calvin-ep-holy-monday" : "keble-ep-holy-monday", "For Monday before Easter"],
      [on(2027, 3, 23), "leo-holy-tuesday", isTrad ? "calvin-ep-holy-tuesday" : "keble-ep-holy-tuesday", "For Tuesday before Easter"],
      [on(2027, 3, 24), isTrad ? "calvin-holy-wednesday" : "keble-holy-wednesday", "chrysostom-ep-holy-wednesday", "For Wednesday before Easter"],
      [on(2027, 3, 25), isTrad ? "calvin-maundy-thursday" : "augustine-maundy-thursday", "chrysostom-ep-maundy-thursday", "For Maundy Thursday"],
      [on(2027, 3, 29), "gregory-great-easter-monday", "chrysostom-ep-easter-monday", "For Monday in Easter Week"],
      [on(2027, 3, 30), isTrad ? "luther-easter-tuesday" : "newman-easter-tuesday", "chrysostom-ep-easter-tuesday", "For Tuesday in Easter Week"],
      [on(2027, 5, 17), "augustine-whit-monday", "chrysostom-ep-whit-monday", "For Monday in Whitsun Week"],
      [on(2027, 5, 18), isTrad ? "luther-whit-tuesday" : "augustine-whit-tuesday", "basil-ep-whit-tuesday", "For Tuesday in Whitsun Week"],
    ];
    for (const [date, mpId, epId, mpConn] of weekdays) {
      assert.deepEqual(
        readingBlock1662(date, "mp", trad),
        { kind: "reading", id: mpId, why: "gospel", connection: mpConn },
        `1662 ${date.toDateString()} MP (${trad})`,
      );
      assert.deepEqual(
        readingBlock1662(date, "ep", trad),
        { kind: "reading", id: epId, why: "ep", connection: `${mpConn} · Evening` },
        `1662 ${date.toDateString()} EP (${trad})`,
      );
    }

    // Second Sunday after Christmas (Jan 2–5) is distinct from Jan 1 Circumcision despite sharing its 1662 Collect.
    for (const [circDate, xmas2Date] of [
      [on(2026, 1, 1), on(2026, 1, 4)],
      [on(2028, 1, 1), on(2028, 1, 2)],
    ] as const) {
      assert.equal(liturgicalDay(xmas2Date, "1662").collectId, "circumcision");
      const circMp = readingBlock1662(circDate, "mp", trad);
      const circEp = readingBlock1662(circDate, "ep", trad);
      const xmas2Mp = readingBlock1662(xmas2Date, "mp", trad);
      const xmas2Ep = readingBlock1662(xmas2Date, "ep", trad);

      assert.deepEqual(circMp, {
        kind: "reading",
        id: isTrad ? "calvin-circumcision" : "keble-circumcision",
        why: "gospel",
        connection: "For the Circumcision of Christ",
      });
      assert.deepEqual(circEp, {
        kind: "reading",
        id: "chrysostom-ep-circumcision",
        why: "ep",
        connection: "For the Circumcision of Christ · Evening",
      });
      assert.deepEqual(xmas2Mp, {
        kind: "reading",
        id: "chrysostom-christmas-2",
        why: "gospel",
        connection: "For the Second Sunday after Christmas",
      });
      assert.deepEqual(xmas2Ep, {
        kind: "reading",
        id: isTrad ? "calvin-ep-christmas-2" : "newman-ep-christmas-2",
        why: "ep",
        connection: "For the Second Sunday after Christmas · Evening",
      });
      assert.equal(new Set([circMp?.id, circEp?.id, xmas2Mp?.id, xmas2Ep?.id]).size, 4);
    }
  }
});

test("1662 officeDocument forwards occasionalIds, respects Royal/US swap, Ember deduplication, and Litany exclusion", () => {
  // Ember Monday (2027-02-15, inside Lent Ember Week, not an Ember Day): Ember prayer selectable manually.
  const emberMon = on(2027, 2, 15);
  assert.equal(liturgicalDay(emberMon, "1662").isEmberDay, false);
  const monFlat = flatten(
    doc1662(emberMon, "mp", { statePrayers: "royal" }, {}, ["1662-ember-1", "1662-parliament"])
      .blocks,
  );
  const monPicker = monFlat.find(
    (b): b is Extract<Block, { kind: "occasional-picker" }> =>
      b.kind === "occasional-picker" && b.slot === "prayers",
  );
  assert.ok(monPicker);
  assert.deepEqual(monPicker.selected, ["1662-ember-1", "1662-parliament"]);
  assert.equal(
    monPicker.options.some((o) => o.includedToday === true),
    false,
  );

  // Ember Wednesday (2027-02-17, Ember Day): Ember options marked includedToday and never doubled;
  // US mode emits Congress and ignores Parliament.
  const emberWed = on(2027, 2, 17);
  const wedFlat = flatten(
    doc1662(emberWed, "ep", { statePrayers: "us" }, {}, [
      "1662-ember-1",
      "1662-congress",
      "1662-parliament",
    ]).blocks,
  );
  const wedPicker = wedFlat.find(
    (b): b is Extract<Block, { kind: "occasional-picker" }> =>
      b.kind === "occasional-picker" && b.slot === "prayers",
  );
  assert.ok(wedPicker);
  assert.deepEqual(
    wedPicker.options.filter((o) => o.includedToday === true).map((o) => o.id),
    ["1662-ember-1", "1662-ember-2"],
  );
  assert.deepEqual(wedPicker.selected, ["1662-congress"]);

  // 1662 MP Litany omits occasional pickers and prayers while keeping automatic Ember prayers.
  const wedLitanyFlat = flatten(
    doc1662(emberWed, "mp", { afterCollects: "litany" }, {}, ["1662-rain", "1662-tg-rain"]).blocks,
  );
  assert.equal(
    wedLitanyFlat.some((b) => b.kind === "occasional-picker"),
    false,
  );
  assert.equal(
    wedLitanyFlat.some((b) => b.kind === "section" && b.id === "occasional-prayers"),
    false,
  );
  assert.ok(wedLitanyFlat.some((b) => b.kind === "heading" && b.text === "In the Ember Weeks"));
});
