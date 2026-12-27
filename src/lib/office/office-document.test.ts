import assert from "node:assert/strict";
import { test } from "node:test";
import { FIRST_CHOICES, type Block, type OfficeChoices } from "./blocks.ts";
import { officeDocument } from "./office-document.ts";
import { formatPsalmRef } from "./scripture.ts";
import { sanitizeSettings } from "./settings.ts";
import type { OfficeId, Settings } from "./types.ts";

const on = (y: number, m: number, d: number) => new Date(y, m - 1, d);

const words = (text: string, n: number) => {
  const all = text.split(/\s+/);
  return all.length > n ? `${all.slice(0, n).join(" ")}…` : text;
};

const count = (rows: readonly unknown[]) => (rows.length > 1 ? ` (${rows.length})` : "");

/** One line for each block, and a section's own beneath it. */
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

function office(
  date: Date,
  id: OfficeId,
  settings: Partial<Settings> = {},
  choices: Partial<OfficeChoices> = {},
) {
  const doc = officeDocument(
    date,
    id,
    { ...sanitizeSettings({}), hymns: false, ...settings },
    { ...FIRST_CHOICES, ...choices },
  );
  return { heading: doc.heading, outline: doc.blocks.flatMap(line) };
}

const outline = (...args: Parameters<typeof office>) => office(...args).outline;
const heading = (...args: Parameters<typeof office>) => office(...args).heading;

/** The lines between two, which are found by how they begin. */
function between(lines: string[], first: string, last: string): string[] {
  const start = lines.findIndex((l) => l.startsWith(first));
  const end = lines.findIndex((l, i) => i > start && l.startsWith(last));
  assert.ok(start >= 0 && end >= 0, `no “${first}” to “${last}”`);
  return lines.slice(start + 1, end);
}

// Wednesday 2 December 2026, in the week of the First Sunday in Advent.
const FERIA = on(2026, 12, 2);
const ASH_WEDNESDAY = on(2027, 2, 10);
const GOOD_FRIDAY = on(2027, 3, 26);
const EASTER = on(2027, 3, 28);

test("Morning Prayer on a feria, in full", () => {
  assert.deepEqual(outline(FERIA, "mp"), [
    "title: Daily Morning Prayer",
    "¶ The Minister shall begin the…",
    "  Prepare ye the…",
    "source: Isaiah xl. 3.",
    "¶ Then the Minister shall say,",
    "  DEARLY beloved brethren,…",
    "¶ A General Confession. To be…",
    "  ALMIGHTY and most…",
    "¶ The Declaration of Absolution, or…",
    "  ALMIGHTY God, the…",
    "¶ Then the Minister shall kneel,…",
    "  OUR Father, who…",
    "V: O Lord, open thou our… (3)",
    "¶ Then shall be said or…",
    "Canticle: Venite, exultemus Domino, with the Gloria Patri",
    "Psalms: Psalm 9; Psalm 10; Psalm 11",
    "The First Lesson: Isaiah 2:6-19",
    "<TE-DEUM benedictus-es benedicite>",
    "Canticle: Te Deum laudamus",
    "The Second Lesson: Mark 1:29-39",
    "<BENEDICTUS jubilate>",
    "Canticle: Benedictus, with the Gloria Patri",
    "¶ Then shall be said the…",
    "<APOSTLES nicene>",
    "  I BELIEVE in…",
    "¶ And after that, these Prayers…",
    "V: The Lord be with you.",
    "bidding: Let us pray.",
    "¶ Here, if it hath not…",
    "¶ Then the Minister shall say,",
    "V: O Lord, show thy mercy… (2)",
    "#prayers",
    "The Collect of the Day",
    "Collect: The First Sunday in Advent",
    "A Collect for Peace",
    "  O GOD, who…",
    "A Collect for Grace",
    "  O LORD, our…",
    "¶ After the third Collect, the…",
    "<PRAYERS litany penitential both>",
    "A Prayer for The President…",
    "<RULER governor>",
    "  O LORD, our…",
    "A Prayer for the Clergy…",
    "  ALMIGHTY and everlasting…",
    "A Prayer for all Conditions…",
    "  O GOD, the… [*]",
    "note: This may be said when…",
    "A General Thanksgiving",
    "  ALMIGHTY God, Father… [*]",
    "note: This may be said when…",
    "A Prayer of St. Chrysostom",
    "  ALMIGHTY God, who…",
    "  THE grace of…",
    "end: Here endeth the Order of…",
  ]);
});

test("Evening Prayer on a feria, in full, with a hymn and no rubrics", () => {
  assert.deepEqual(outline(FERIA, "ep", { showRubrics: false, hymns: true }), [
    "title: Daily Evening Prayer",
    "  Watch ye, for…",
    "source: St. Mark xiii. 35, 36.",
    "  DEARLY beloved brethren,…",
    "  ALMIGHTY and most…",
    "  ALMIGHTY God, the…",
    "  OUR Father, who…",
    "V: O Lord, open thou our… (3)",
    "Psalms: Psalm 12; Psalm 13; Psalm 14",
    "Canticle: Gloria in excelsis",
    "The First Lesson: Isaiah 3:1-3, 8-15",
    "Hymn 60",
    "<MAGNIFICAT cantate bonum>",
    "Canticle: Magnificat, with the Gloria Patri",
    "The Second Lesson: Revelation 5",
    "<NUNC deus benedic>",
    "Canticle: Nunc dimittis, with the Gloria Patri",
    "<APOSTLES nicene>",
    "  I BELIEVE in…",
    "V: The Lord be with you.",
    "bidding: Let us pray.",
    "V: O Lord, show thy mercy… (6)",
    "#prayers",
    "The Collect of the Day",
    "Collect: The First Sunday in Advent",
    "A Collect for Peace",
    "  O GOD, from…",
    "A Collect for Aid against…",
    "  LIGHTEN our darkness,…",
    "<PRAYERS litany penitential both>",
    "A Prayer for The President…",
    "  ALMIGHTY God, whose…",
    "A Prayer for the Clergy…",
    "  ALMIGHTY and everlasting…",
    "A Prayer for all Conditions…",
    "  O GOD, the… [*]",
    "A General Thanksgiving",
    "  ALMIGHTY God, Father… [*]",
    "A Prayer of St. Chrysostom",
    "  ALMIGHTY God, who…",
    "  THE grace of…",
    "end: Here endeth the Order of…",
  ]);
});

test("hiding the rubrics takes away the rubrics and the notes, and nothing else", () => {
  const settings = { marianAnthems: true, hymns: true };
  for (const date of [FERIA, ASH_WEDNESDAY, GOOD_FRIDAY, EASTER, on(2026, 12, 24)]) {
    for (const id of ["mp", "ep"] as const) {
      for (const afterCollects of ["prayers", "litany", "penitential", "both"] as const) {
        const shown = outline(date, id, { ...settings, afterCollects });
        assert.deepEqual(
          outline(date, id, { ...settings, afterCollects, showRubrics: false }),
          shown.filter((l) => !/^(¶|note:) /.test(l)).map((l) => l.replace(/^(Hymn \w+): .*/, "$1")),
        );
      }
    }
  }
});

test("what is said at the Venite", () => {
  const venite = (date: Date, settings?: Partial<Settings>) =>
    between(outline(date, "mp", settings), "V: O Lord, open", "Psalms");
  const VENITE = ["¶ Then shall be said or…", "Canticle: Venite, exultemus Domino, with the Gloria Patri"];

  assert.deepEqual(venite(FERIA), VENITE);
  // The antiphon before the Venite, and again after its Gloria Patri.
  assert.deepEqual(venite(on(2026, 12, 25)), [
    "¶ On Christmas Day and until…",
    "antiphon: Alleluia. Unto us a child…",
    ...VENITE,
    "antiphon: Alleluia. Unto us a child…",
  ]);
  // Advent Sunday, Christmas, the Epiphany, Easter Monday, Whitsunday, Trinity Sunday, St. Andrew.
  const days = [on(2026, 11, 29), on(2026, 12, 25), on(2027, 1, 6), on(2027, 3, 29)];
  for (const date of [...days, on(2027, 5, 16), on(2027, 5, 23), on(2026, 11, 30)]) {
    const said = outline(date, "mp").filter((l) => l.startsWith("antiphon: "));
    assert.equal(said.length, 2, `${date.toDateString()}: before and after the Venite`);
    assert.equal(said[0], said[1]);
  }
  assert.deepEqual(venite(on(2026, 12, 25), { compactOffice: true }), VENITE);
  assert.deepEqual(venite(EASTER), [
    "¶ At Morning Prayer, instead of…",
    "Canticle: Christ our Passover, with the Gloria Patri",
  ]);
  assert.deepEqual(venite(on(2027, 11, 25)), [
    "¶ Instead of the Venite, the…",
    "Canticle: O praise the Lord, with the Gloria Patri",
  ]);
  for (const date of [ASH_WEDNESDAY, GOOD_FRIDAY]) {
    assert.deepEqual(venite(date), ["¶ On Ash Wednesday and Good…"]);
  }
  assert.deepEqual(between(outline(EASTER, "ep"), "V: O Lord, open", "Canticle"), [
    "Psalms: Psalm 98; Psalm 114",
    "¶ At the end of the…",
  ]);
});

test("without a Priest, the salutation and the Absolution are a lay reader's", () => {
  const said = outline(FERIA, "mp", { layReader: true });
  assert.deepEqual(between(said, "¶ A General Confession", "¶ Then the Minister shall kneel"), [
    "  ALMIGHTY and most…",
    "¶ When no Priest is present,…",
    "  GRANT, we beseech…",
  ]);
  assert.deepEqual(between(said, "¶ And after that", "bidding"), ["V: O Lord, hear our prayer."]);
  assert.ok(!said.includes("V: The Lord be with you."));
});

test("the long Exhortation may be left for the short", () => {
  const said = (settings?: Partial<Settings>) =>
    between(outline(FERIA, "mp", settings), "¶ Then the Minister shall say", "¶ A General Confession");
  assert.deepEqual(said(), ["  DEARLY beloved brethren,…"]);
  assert.deepEqual(said({ extraPrayers: false }), ["  LET us humbly…"]);
});

test("the shorter office at Morning and Evening Prayer passes to the versicles and defers the Lord’s Prayer", () => {
  assert.deepEqual(outline(FERIA, "mp", { compactOffice: true }), [
    "title: Daily Morning Prayer",
    "¶ The Minister shall begin the…",
    "  Prepare ye the…",
    "source: Isaiah xl. 3.",
    "¶ And Note, that when the…",
    "V: O Lord, open thou our… (3)",
    "¶ Then shall be said or…",
    "Canticle: Venite, exultemus Domino, with the Gloria Patri",
    "Psalms: Psalm 9",
    "<FIRST second>",
    "The First Lesson: Isaiah 2:6-19",
    "<BENEDICTUS-ES jubilate benedictus>",
    "Canticle: Benedictus es, Domine, with the Gloria Patri",
    "¶ Then shall be said the…",
    "<APOSTLES nicene>",
    "  I BELIEVE in…",
    "¶ And after that, these Prayers…",
    "V: The Lord be with you.",
    "bidding: Let us pray.",
    "¶ Here, if it hath not…",
    "  OUR Father, who…",
    "¶ Then the Minister shall say,",
    "V: O Lord, show thy mercy… (2)",
    "#prayers",
    "The Collect of the Day",
    "Collect: The First Sunday in Advent",
    "A Collect for Grace",
    "  O LORD, our…",
    "¶ The Minister may here end…",
    "  THE grace of…",
    "end: Here endeth the Order of…",
  ]);

  assert.deepEqual(outline(FERIA, "ep", { compactOffice: true, layReader: true }), [
    "title: Daily Evening Prayer",
    "¶ The Minister shall begin the…",
    "  Watch ye, for…",
    "source: St. Mark xiii. 35, 36.",
    "¶ And NOTE, that when the…",
    "V: O Lord, open thou our… (3)",
    "Psalms: Psalm 12",
    "¶ But, NOTE, That the Minister,…",
    "<first SECOND>",
    "The Second Lesson: Revelation 5",
    "<NUNC magnificat bonum>",
    "Canticle: Nunc dimittis, with the Gloria Patri",
    "¶ Then shall be said the…",
    "<APOSTLES nicene>",
    "  I BELIEVE in…",
    "¶ And after that, these Prayers…",
    "V: O Lord, hear our prayer.",
    "bidding: Let us pray.",
    "¶ Here, if it hath not…",
    "  OUR Father, who…",
    "¶ Then the Minister shall say,",
    "V: O Lord, show thy mercy… (2)",
    "#prayers",
    "The Collect of the Day",
    "Collect: The First Sunday in Advent",
    "A Collect for Aid against…",
    "  LIGHTEN our darkness,…",
    "¶ The Minister may here end…",
    "  THE grace of…",
    "end: Here endeth the Order of…",
  ]);
});

test("the shorter office omits the Confession on fast days too", () => {
  const compact = { compactOffice: true } as const;
  for (const date of [ASH_WEDNESDAY, on(2026, 12, 4)]) {
    for (const id of ["mp", "ep"] as const) {
      const said = outline(date, id, compact);
      assert.ok(!said.some((l) => l.includes("General Confession")), `${date.toDateString()} ${id}`);
      assert.ok(!said.some((l) => l.includes("Declaration of Absolution")), `${date.toDateString()} ${id}`);
      assert.deepEqual(between(said, "source", "V: O Lord, open"), [
        id === "mp" ? "¶ And Note, that when the…" : "¶ And NOTE, that when the…",
      ]);
      assert.equal(said.filter((l) => l === "  OUR Father, who…").length, 1);
      assert.deepEqual(between(said, "¶ Here, if it hath not", "¶ Then the Minister shall say"), [
        "  OUR Father, who…",
      ]);
    }
  }
  // Ash Wednesday still omits the Venite.
  assert.deepEqual(between(outline(ASH_WEDNESDAY, "mp", compact), "V: O Lord, open", "Psalms"), [
    "¶ On Ash Wednesday and Good…",
  ]);
});

test("in the shorter office, the lesson and short canticle may be switched", () => {
  const mpSecond = outline(FERIA, "mp", { compactOffice: true }, { compactMpLesson: "second" });
  assert.deepEqual(between(mpSecond, "Psalms", "¶ Then shall be said the"), [
    "<first SECOND>",
    "The Second Lesson: Mark 1:29-39",
    "<BENEDICTUS-ES jubilate benedictus>",
    "Canticle: Benedictus es, Domine, with the Gloria Patri",
  ]);
  assert.ok(!mpSecond.some((l) => l.startsWith("The First Lesson:")));

  const mpJubilate = outline(FERIA, "mp", { compactOffice: true }, { compactMpCanticle: "jubilate" });
  assert.ok(mpJubilate.includes("<benedictus-es JUBILATE benedictus>"));
  assert.ok(mpJubilate.includes("Canticle: Jubilate Deo, with the Gloria Patri"));

  const mpBenedictus = outline(FERIA, "mp", { compactOffice: true }, { compactMpCanticle: "benedictus" });
  assert.ok(mpBenedictus.includes("<benedictus-es jubilate BENEDICTUS>"));
  assert.ok(mpBenedictus.includes("Canticle: Benedictus, with the Gloria Patri"));

  const epFirst = outline(FERIA, "ep", { compactOffice: true }, { compactEpLesson: "first" });
  assert.deepEqual(between(epFirst, "Psalms", "¶ Then shall be said the"), [
    "¶ But, NOTE, That the Minister,…",
    "<FIRST second>",
    "The First Lesson: Isaiah 3:1-3, 8-15",
    "<NUNC magnificat bonum>",
    "Canticle: Nunc dimittis, with the Gloria Patri",
  ]);
  assert.ok(!epFirst.some((l) => l.startsWith("The Second Lesson:")));

  const epMagnificat = outline(FERIA, "ep", { compactOffice: true }, { compactEpCanticle: "magnificat" });
  assert.ok(epMagnificat.includes("<nunc MAGNIFICAT bonum>"));
  assert.ok(epMagnificat.includes("Canticle: Magnificat, with the Gloria Patri"));

  const epBonum = outline(FERIA, "ep", { compactOffice: true }, { compactEpCanticle: "bonum" });
  assert.ok(epBonum.includes("<nunc magnificat BONUM>"));
  assert.ok(epBonum.includes("Canticle: Bonum est confiteri, with the Gloria Patri"));
});

test("the closes of the shorter office", () => {
  const close = (compactClose?: Settings["compactClose"], intercessions: string[] = []) =>
    between(
      outline(FERIA, "mp", { compactOffice: true, ...(compactClose ? { compactClose } : {}), intercessions }),
      "¶ The Minister may here end",
      "end",
    );
  const reflect = ["#reflection", "A Time for Reflection", "direction: Here may be kept a…"];

  assert.deepEqual(close(), ["  THE grace of…"], "nothing before the Grace is the default");
  assert.deepEqual(close("grace"), ["  THE grace of…"]);
  assert.deepEqual(close("reflect"), [...reflect, "  THE grace of…"]);
  assert.deepEqual(close("prayers", ["Anna", "John"]), [
    ...reflect,
    "A Prayer for all Conditions…",
    "  O GOD, the… [Anna and John]",
    "A General Thanksgiving",
    "  ALMIGHTY God, Father… [*]",
    "note: This may be said when…",
    "  THE grace of…",
  ]);
});

test("the Litany, and the Prayer of St. Chrysostom after it", () => {
  assert.deepEqual(between(outline(FERIA, "ep", { afterCollects: "litany" }), "<prayers LITANY", "  THE grace"), [
    "#litany",
    "The Litany",
    "subtitle: or General Supplication",
    "¶ To be used after the…",
    "V: O GOD the Father, Creator… (4)",
    "V: REMEMBER not, Lord, our offences,…",
    "V: FROM all evil and mischief;… (8)",
    "V: WE sinners do beseech thee… (18)",
    "V: Son of God, we beseech… (4)",
    "V: Lord, have mercy upon us. (3)",
    "¶ Then shall the Minister, and…",
    "  OUR Father, who…",
    "¶ The Minister may, at his…",
    "V: O LORD, deal not with…",
    "bidding: Let us pray.",
    "  O GOD, merciful…",
    "V: O Lord, arise, help us,… (8)",
    "bidding: Let us pray.",
    "  WE humbly beseech…",
    "¶ The Minister may end the…",
    "A Prayer of St. Chrysostom",
    "  ALMIGHTY God, who…",
  ]);
});

test("the Penitential Office, alone and after the Litany", () => {
  const opening = [
    "A Penitential Office",
    "subtitle: for Ash Wednesday",
    "¶ On the First Day of…",
    "¶ The Minister and the People…",
    "subheading: Miserere mei, Deus. Psalm 51.",
    "  HAVE mercy upon… (17)",
  ];
  const rest = [
    "V: O Lord, save thy servants; (4)",
    "bidding: Let us pray.",
    "  O LORD, we…",
    "  O MOST mighty…",
    "¶ Then shall the People say…",
    "  TURN thou us,…",
    "¶ Then the Minister shall say,",
    "  O GOD, whose…",
    "  THE Lord bless…",
  ];
  const alone = outline(ASH_WEDNESDAY, "mp", { afterCollects: "penitential" });
  assert.deepEqual(between(alone, "#penitential", "  THE grace"), [
    ...opening,
    "  Lord, have mercy… (3)",
    "  OUR Father, who…",
    ...rest,
  ]);
  assert.ok(!alone.includes("#litany"));

  const both = outline(ASH_WEDNESDAY, "mp", { afterCollects: "both" });
  assert.deepEqual(between(both, "#penitential", "  THE grace"), [
    ...opening,
    "¶ If the Litany hath been…",
    ...rest,
  ]);
  assert.ok(both.indexOf("#litany") < both.indexOf("#penitential"));
  assert.ok(!both.includes("A Prayer of St. Chrysostom"));
});

test("the reader's names stand in the brackets, and the note is then left out", () => {
  const said = outline(FERIA, "mp", { intercessions: ["Anna", "John"], thanksgivings: ["the harvest"] });
  assert.deepEqual(between(said, "A Prayer for all Conditions", "A Prayer of St. Chrysostom"), [
    "  O GOD, the… [Anna and John]",
    "A General Thanksgiving",
    "  ALMIGHTY God, Father… [the harvest]",
  ]);
});

test("the Collects of the day, of the eve, and of the season", () => {
  const collects = (date: Date, id: OfficeId) =>
    between(outline(date, id, { devotionalKalendar: false }), "The Collect of the Day", "A Collect for Peace");
  const eve = "¶ The Collect appointed for any…";

  assert.deepEqual(collects(on(2026, 12, 5), "mp"), ["Collect: The First Sunday in Advent"]);
  assert.deepEqual(collects(on(2026, 12, 5), "ep"), [
    eve,
    "Collect: The Second Sunday in Advent",
    "Collect: The First Sunday in Advent",
  ]);
  assert.deepEqual(collects(on(2026, 12, 24), "ep"), [eve, "Collect: Christmas Day"]);
  assert.deepEqual(collects(on(2027, 2, 17), "mp"), ["Collect: The Ember Days", "Collect: Ash Wednesday"]);
});

test("the head of the page names the day, its eve, its saint and its fast", () => {
  assert.deepEqual(heading(FERIA, "mp"), {
    day: "The First Sunday in Advent",
    eve: null,
    saint: null,
    observance: null,
  });
  assert.deepEqual(heading(on(2026, 12, 24), "ep"), {
    day: "The Fourth Sunday in Advent",
    eve: "Christmas Eve",
    saint: null,
    observance: null,
  });
  assert.deepEqual(heading(ASH_WEDNESDAY, "mp"), {
    day: "Ash Wednesday",
    eve: null,
    saint: "Scholastica",
    observance: "Fast",
  });
  assert.equal(heading(on(2027, 2, 17), "mp").observance, "Ember Day");
  assert.equal(heading(on(2027, 5, 3), "mp").observance, "Rogation Day");
});

test("a saint of the kalendar has a Collect after that of the day, if the kalendar is kept", () => {
  // St. Scholastica’s own collect, after the Collect of Ash Wednesday.
  assert.deepEqual(between(outline(ASH_WEDNESDAY, "ep"), "#saint", "A Collect for Peace"), [
    "overline: A Saint’s Day",
    "Scholastica",
    "  O GOD, who…",
  ]);
  // St. Ignatius has no collect of his own, and keeps the common one.
  assert.deepEqual(between(outline(on(2026, 12, 17), "mp"), "#saint", "A Collect for Peace"), [
    "overline: A Saint’s Day",
    "Ignatius, Bishop and Martyr",
    "  O ALMIGHTY God,…",
  ]);
  for (const settings of [{ devotionalKalendar: false }, { compactOffice: true }]) {
    assert.ok(!outline(ASH_WEDNESDAY, "ep", settings).includes("#saint"));
  }
  assert.equal(heading(ASH_WEDNESDAY, "ep", { devotionalKalendar: false }).saint, null);
});

test("a saint’s own collect stands first on a weekday, with the weekly and seasonal collects following; it has no section of its own", () => {
  const conception = outline(on(2026, 12, 8), "mp");
  assert.deepEqual(between(conception, "The Collect of the Day", "A Collect for Peace"), [
    "Collect: The Conception of the Blessed Virgin Mary",
    "Collect: The Second Sunday in Advent",
    "Collect: The First Sunday in Advent",
  ]);
  assert.ok(!conception.includes("#saint"));
  assert.equal(heading(on(2026, 12, 8), "mp").saint, "The Conception of the Blessed Virgin Mary");
  // With the kalendar off, the Collect of the Day is the Sunday’s, as before.
  assert.deepEqual(
    between(outline(on(2026, 12, 8), "mp", { devotionalKalendar: false }), "The Collect of the Day", "A Collect for Peace"),
    ["Collect: The Second Sunday in Advent", "Collect: The First Sunday in Advent"],
  );
});

test("the Marian anthem comes after the Collects, and is silent from Maundy Thursday", () => {
  const marianAnthems = true;
  assert.ok(!outline(FERIA, "ep").includes("#marian-anthem"));
  assert.deepEqual(between(outline(on(2026, 12, 24), "ep", { marianAnthems }), "#marian-anthem", "¶ After the third"), [
    "¶ From Evening Prayer on Christmas…",
    "Alma Redemptoris Mater",
    "  Gracious Mother of…",
    "V: V. After childbirth, O Virgin,…",
    "bidding: Let us pray.",
    "  O GOD, who…",
  ]);
  const silent = outline(GOOD_FRIDAY, "mp", { marianAnthems });
  assert.ok(silent.includes("¶ The anthem of the Blessed…"));
  assert.ok(!silent.includes("#marian-anthem"));
});

test("the hymn is before Benedictus in the morning, and Magnificat in the evening", () => {
  assert.deepEqual(between(outline(FERIA, "mp", { hymns: true }), "The Second Lesson", "Canticle: Benedictus"), [
    "Hymn 70: Here may be sung a Hymn, before Benedictus.",
    "<BENEDICTUS jubilate>",
  ]);
  assert.deepEqual(between(outline(FERIA, "ep", { hymns: true }), "The First Lesson", "Canticle: Magnificat"), [
    "Hymn 60: Here may be sung a Hymn, before Magnificat.",
    "<MAGNIFICAT cantate bonum>",
  ]);
});

test("each choice is followed by what was chosen", () => {
  const after = (id: OfficeId, choice: Partial<OfficeChoices>, shown: string) => {
    const said = outline(FERIA, id, {}, choice);
    const at = said.findIndex((l) => l.startsWith("<") && l.includes(shown.toUpperCase()));
    assert.ok(at >= 0, `“${shown}” is not offered`);
    return said[at + 1];
  };
  assert.equal(after("mp", { mpCanticle: "te-deum" }, "te-deum"), "Canticle: Te Deum laudamus");
  assert.equal(
    after("mp", { mpCanticle: "benedictus-es" }, "benedictus-es"),
    "Canticle: Benedictus es, Domine, with the Gloria Patri",
  );
  assert.equal(after("mp", { mpCanticle: "benedicite" }, "benedicite"), "Canticle: Benedicite, omnia opera Domini");
  assert.equal(after("mp", { mpGospelCanticle: "jubilate" }, "jubilate"), "Canticle: Jubilate Deo, with the Gloria Patri");
  assert.equal(after("ep", { epCanticle: "cantate" }, "cantate"), "Canticle: Cantate Domino, with the Gloria Patri");
  assert.equal(after("ep", { epCanticle: "bonum" }, "bonum"), "Canticle: Bonum est confiteri, with the Gloria Patri");
  assert.equal(after("ep", { epGospelCanticle: "deus" }, "deus"), "Canticle: Deus misereatur, with the Gloria Patri");
  assert.equal(
    after("ep", { epGospelCanticle: "benedic" }, "benedic"),
    "Canticle: Benedic, anima mea, with the Gloria Patri",
  );
  assert.equal(after("mp", { president: "ruler" }, "ruler"), "  O LORD, our…");
  assert.equal(after("mp", { president: "governor" }, "governor"), "  O LORD our…");
  // The Creed is a setting, and not a choice for the day.
  const creed = (id: Settings["creed"]) =>
    officeDocument(FERIA, "mp", { ...sanitizeSettings({}), creed: id }, FIRST_CHOICES).blocks.find(
      (b): b is Extract<Block, { kind: "said" }> => b.kind === "said" && b.text.startsWith("I BELIEVE"),
    );
  const apostles = creed("apostles");
  const nicene = creed("nicene");
  assert.ok(apostles && nicene);
  assert.equal(apostles.paragraphs, true);
  assert.equal(apostles.asSet, undefined);
  assert.equal(apostles.space, "apart");
  assert.equal(apostles.text.split("\n\n").length, 3);
  assert.match(apostles.text, /conceived by the Holy Ghost/);
  assert.match(apostles.text.split("\n\n")[2]!, /^I believe in the Holy Ghost/);
  assert.equal(nicene.paragraphs, true);
  assert.equal(nicene.asSet, undefined);
  assert.equal(nicene.space, "apart");
  assert.equal(nicene.text.split("\n\n").length, 3);
  assert.match(nicene.text, /of one substance with the Father/);
  assert.match(nicene.text.split("\n\n")[2]!, /^And I believe in the Holy Ghost/);
});

test("on every day of the year, both offices keep their order", () => {
  const FULL_ORDER = [
    "title:",
    "source:",
    "  OUR Father, who…",
    "V: O Lord, open",
    "Psalms:",
    "The First Lesson:",
    "The Second Lesson:",
    "<APOSTLES nicene>",
    "V: O Lord, show",
    "#prayers",
    "Collect:",
    "A Collect for Peace",
    "  THE grace",
    "end:",
  ];
  for (let date = on(2026, 11, 29); date < on(2027, 11, 28); date.setDate(date.getDate() + 1)) {
    for (const id of ["mp", "ep"] as const) {
      for (const compactOffice of [false, true]) {
        const said = outline(date, id, { compactOffice });
        const order = compactOffice
          ? [
              "title:",
              "source:",
              "V: O Lord, open",
              "Psalms:",
              id === "mp" ? "The First Lesson:" : "The Second Lesson:",
              "<APOSTLES nicene>",
              "  OUR Father, who…",
              "V: O Lord, show",
              "#prayers",
              "Collect:",
              id === "mp" ? "A Collect for Grace" : "A Collect for Aid against…",
              "  THE grace",
              "end:",
            ]
          : FULL_ORDER;
        const places = order.map((part) => said.findIndex((l) => l.startsWith(part)));
        const where = `${date.toDateString()} ${id}${compactOffice ? " compact" : ""}`;
        assert.ok(!places.includes(-1), `${where}: no ${order[places.indexOf(-1)]}`);
        assert.deepEqual(places, [...places].sort((a, b) => a - b), where);
        assert.equal(said.at(-1), "end: Here endeth the Order of…", where);
        assert.equal(said.filter((l) => l.startsWith("Psalms:")).length, 1, `${where}: Psalms:`);
        if (compactOffice) {
          assert.equal(said.filter((l) => l.startsWith("The First Lesson:")).length, id === "mp" ? 1 : 0, where);
          assert.equal(said.filter((l) => l.startsWith("The Second Lesson:")).length, id === "ep" ? 1 : 0, where);
          assert.ok(!said.includes("A Collect for Peace"), `${where}: no Collect for Peace`);
        } else {
          for (const part of ["The First Lesson:", "The Second Lesson:"]) {
            assert.equal(said.filter((l) => l.startsWith(part)).length, 1, `${where}: ${part}`);
          }
        }
        assert.ok(!said.some((l) => /undefined|^\s*$/.test(l)), `${where}: an empty line`);
      }
    }
  }
});

function readingBlock(
  date: Date,
  id: OfficeId,
  settings: Partial<Settings> = {},
): Extract<Block, { kind: "reading" }> | undefined {
  const doc = officeDocument(
    date,
    id,
    { ...sanitizeSettings({}), hymns: false, ...settings },
    FIRST_CHOICES,
  );
  for (const b of doc.blocks) {
    if (b.kind === "reading") return b;
    if (b.kind === "section") {
      const inner = b.blocks.find((x): x is Extract<Block, { kind: "reading" }> => x.kind === "reading");
      if (inner) return inner;
    }
  }
  return undefined;
}

test("the Reading, when it is asked for, comes after the Creed in the full office and is omitted in the shorter", () => {
  assert.ok(!outline(FERIA, "mp").includes("#reading"), "it is off unless asked for");
  assert.ok(!outline(FERIA, "ep").includes("#reading"), "it is off at EP unless asked for");
  assert.equal(readingBlock(on(2026, 12, 25), "mp", { officeReading: "off" }), undefined);

  const fullMp = outline(on(2026, 11, 29), "mp", { officeReading: "both", compactOffice: false });
  assert.deepEqual(between(fullMp, "  I BELIEVE", "¶ And after that"), [
    "#reading",
    "overline: A Reading",
    "Reading: ambrose-advent-1 (gospel)",
  ]);
  const fullEp = outline(on(2026, 11, 29), "ep", { officeReading: "both", compactOffice: false });
  assert.deepEqual(between(fullEp, "  I BELIEVE", "¶ And after that"), [
    "#reading",
    "overline: A Reading",
    "Reading: chrysostom-ep-advent-1 (ep)",
  ]);

  for (const date of [on(2026, 11, 29), on(2026, 12, 24), on(2026, 12, 25), FERIA]) {
    for (const id of ["mp", "ep"] as const) {
      assert.ok(
        !outline(date, id, { officeReading: "both", compactOffice: true }).includes("#reading"),
        `shorter ${id} on ${date.toDateString()} omits A Reading`,
      );
    }
  }
  assert.ok(!outline(on(2026, 11, 29), "ep", { officeReading: "mp" }).includes("#reading"));
  assert.ok(!outline(on(2026, 11, 29), "mp", { officeReading: "ep" }).includes("#reading"));

  // Reading tradition changes Sundays and holy days that have two homilies, and leaves shared days alone.
  const annTrad = between(
    outline(on(2026, 3, 25), "mp", { officeReading: "both", readingTradition: "traditional" }),
    "  I BELIEVE",
    "¶ And after that",
  );
  const annAc = between(
    outline(on(2026, 3, 25), "mp", { officeReading: "both", readingTradition: "anglo-catholic" }),
    "  I BELIEVE",
    "¶ And after that",
  );
  assert.equal(annTrad[2], "Reading: calvin-annunciation (gospel)");
  assert.equal(annAc[2], "Reading: newman-annunciation (gospel)");

  const advTrad = between(
    outline(on(2026, 11, 29), "mp", { officeReading: "both", readingTradition: "traditional" }),
    "  I BELIEVE",
    "¶ And after that",
  );
  const advAc = between(
    outline(on(2026, 11, 29), "mp", { officeReading: "both", readingTradition: "anglo-catholic" }),
    "  I BELIEVE",
    "¶ And after that",
  );
  assert.equal(advTrad[2], "Reading: ambrose-advent-1 (gospel)");
  assert.equal(advAc[2], "Reading: ambrose-advent-1 (gospel)");
});

test("officeDocument emits accurate reading why and connection on Christmas, Christmas Eve, St. Stephen, and weekdays", () => {
  // Christmas Eve EP (weekday 2026 & Advent IV Sunday 2028)
  for (const date of [on(2026, 12, 24), on(2028, 12, 24)]) {
    const tr = readingBlock(date, "ep", { officeReading: "both", readingTradition: "traditional" });
    const ac = readingBlock(date, "ep", { officeReading: "both", readingTradition: "anglo-catholic" });
    assert.deepEqual(tr, {
      kind: "reading",
      id: "calvin-eve-christmas",
      why: "eve",
      connection: "For the Eve of Christmas",
    });
    assert.deepEqual(ac, {
      kind: "reading",
      id: "keble-eve-christmas",
      why: "eve",
      connection: "For the Eve of Christmas",
    });
  }

  // Christmas Day MP & EP
  const xmasMp = readingBlock(on(2026, 12, 25), "mp", { officeReading: "both", readingTradition: "traditional" });
  const xmasEpTrad = readingBlock(on(2026, 12, 25), "ep", { officeReading: "both", readingTradition: "traditional" });
  const xmasEpAc = readingBlock(on(2026, 12, 25), "ep", { officeReading: "both", readingTradition: "anglo-catholic" });
  assert.deepEqual(xmasMp, {
    kind: "reading",
    id: "leo-christmas",
    why: "gospel",
    connection: "For Christmas Day",
  });
  assert.deepEqual(xmasEpTrad, {
    kind: "reading",
    id: "homilies-ep-christmas",
    why: "ep",
    connection: "For Christmas Day · Evening",
  });
  assert.deepEqual(xmasEpAc, {
    kind: "reading",
    id: "chrysostom-ep-christmas",
    why: "ep",
    connection: "For Christmas Day · Evening",
  });

  // St. Stephen EP uses St. Stephen's proper evening reading, not a psalm fallback.
  const stephenEp = readingBlock(on(2026, 12, 26), "ep", { officeReading: "both", readingTradition: "traditional" });
  assert.deepEqual(stephenEp, {
    kind: "reading",
    id: "chrysostom-ep-stephen",
    why: "ep",
    connection: "For St. Stephen’s Day · Evening",
  });
  assert.deepEqual(
    between(outline(on(2026, 12, 26), "ep", { officeReading: "both" }), "  I BELIEVE", "¶ And after that"),
    ["#reading", "overline: A Reading", "Reading: chrysostom-ep-stephen (ep)"],
  );

  // Weekday offices emit lesson or psalm readings with matching connections.
  const feriaPs = readingBlock(FERIA, "mp", { officeReading: "both", readingTradition: "traditional" });
  assert.ok(feriaPs && feriaPs.id.length > 0);
  assert.equal(feriaPs.why, "psalm");
  assert.match(feriaPs.connection ?? "", /^On Psalm (9|10|11)$/);
  assert.ok(outline(FERIA, "mp", { officeReading: "both" }).includes("#reading"));

  const adventMon = on(2026, 12, 7);
  const feriaLesson = readingBlock(adventMon, "mp", { officeReading: "both", readingTradition: "traditional" });
  assert.ok(feriaLesson && feriaLesson.id.length > 0);
  assert.equal(feriaLesson.why, "lesson");
  assert.match(feriaLesson.connection ?? "", /^On the (First|Second) Lesson · .+/);
  assert.ok(outline(adventMon, "mp", { officeReading: "both" }).includes("#reading"));
});
