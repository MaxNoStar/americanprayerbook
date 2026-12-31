import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { PROPERS_1928 } from "../../data/propers-1928.ts";
import { PSALTER_30 } from "../../data/psalter-30.ts";
import {
  READING_FOR_EP,
  READING_FOR_EVE,
  READING_FOR_GOSPEL,
  READING_FOR_SLOT,
  READINGS_FOR_LESSON,
  READINGS_FOR_PSALM,
} from "../../data/readings-schedule.ts";
import { liturgicalDay } from "./calendar.ts";
import { documentToVerses } from "./homilies.ts";
import {
  clearReadingCache,
  eveKey,
  gospelKey,
  lessonMatches,
  matchesReadingFilter,
  officeReading,
  readingCredit,
  readingHeading,
  readingTraditionLabel,
  solveYearReadings,
  type Reading,
  type ReadingMeta,
  type ReadingSchedule,
  type ReadingSolverSettings,
} from "./readings.ts";
import { tokenizeVerses } from "./rsvp.ts";
import { rubric1662Preset, sanitizeSettings } from "./settings.ts";
import type {
  LectionaryId,
  OfficeId,
  PrayerBookId,
  PsalterId,
  ReadingTraditionId,
  Settings,
} from "./types.ts";

const TRADITIONS: readonly ReadingTraditionId[] = ["traditional", "anglo-catholic"];
const PRAYER_BOOKS: readonly PrayerBookId[] = ["1928", "1662"];
const LECTIONARIES: readonly LectionaryId[] = ["1928", "1662", "1871"];
const PSALTERS: readonly PsalterId[] = ["1928", "30day"];

const NT_BOOKS = [
  "mat",
  "mrk",
  "luk",
  "jhn",
  "act",
  "rom",
  "1co",
  "2co",
  "gal",
  "eph",
  "php",
  "col",
  "1th",
  "2th",
  "1ti",
  "2ti",
  "tit",
  "phm",
  "heb",
  "jas",
  "1pe",
  "2pe",
  "1jn",
  "2jn",
  "3jn",
  "jud",
  "rev",
] as const;

const APOCRYPHA_BOOKS = ["sir", "wis", "bar", "tob", "1ma", "jdt"] as const;

const EXPECTED_EVE_KEYS = [
  "all-saints",
  "andrew",
  "annunciation",
  "ascension",
  "baptist",
  "barnabas",
  "bartholomew",
  "christmas",
  "circumcision",
  "easter",
  "epiphany",
  "james",
  "luke",
  "mark",
  "matthew",
  "matthias",
  "michael",
  "paul",
  "peter",
  "philip-james",
  "purification",
  "simon-jude",
  "thomas",
  "transfiguration",
  "trinity",
  "whitsunday",
] as const;

const FORBIDDEN_AC_AUTHORS = new Set([
  "John Calvin",
  "Matthew Henry",
  "Martin Luther",
  "John Wesley",
  "J. C. Ryle",
]);

const on = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const key = (y: number, m: number, d: number, pb: PrayerBookId = "1928") =>
  gospelKey(liturgicalDay(on(y, m, d), pb));

function* days(from: Date, to: Date) {
  for (const d = new Date(from); d < to; d.setDate(d.getDate() + 1)) yield new Date(d);
}

function expectedYearOffices(year: number): number {
  return new Date(year, 1, 29).getMonth() === 1 ? 732 : 730;
}

test("the days with an Epistle and Gospel of their own are known by their Collect", () => {
  assert.equal(key(2026, 11, 29), "advent-1");
  assert.equal(key(2026, 12, 2), null, "a feria has the Sunday's");
  assert.equal(key(2026, 11, 30), "andrew", "a holy day on a weekday");
  assert.equal(key(2026, 11, 26), "thanksgiving");
  assert.equal(key(2026, 12, 25), "christmas");
  assert.equal(key(2026, 12, 26), "stephen");
  assert.equal(key(2027, 2, 10), "ash-wednesday");
  assert.equal(key(2027, 2, 11), null, "the days after Ash Wednesday have its Gospel, but not their own");
  assert.equal(key(2027, 3, 22), "holy-monday");
  assert.equal(key(2027, 3, 26), "good-friday");
  assert.equal(key(2027, 3, 27), "easter-even");
  assert.equal(key(2027, 3, 28), "easter");
  assert.equal(key(2027, 3, 29), "easter-monday");
  assert.equal(key(2027, 3, 31), null, "Easter Wednesday");
  assert.equal(key(2027, 5, 6), "ascension");
  assert.equal(key(2027, 5, 7), null, "the day after the Ascension");
  assert.equal(key(2027, 5, 17), "whit-monday");
  assert.equal(key(2027, 7, 4), "trinity-6", "on a Sunday the Sunday's Gospel is read");
  assert.equal(key(2028, 7, 4), "independence");
  assert.equal(key(2027, 11, 21), "next-before-advent");

  // 1662 distinguishes Second Sunday after Christmas from Circumcision and names all 8 proper weekdays.
  assert.equal(key(2028, 1, 1, "1662"), "circumcision");
  assert.equal(key(2028, 1, 2, "1662"), "christmas-2");
  assert.notEqual(key(2028, 1, 2, "1662"), key(2028, 1, 1, "1662"));
  assert.equal(liturgicalDay(on(2028, 1, 2), "1662").collectId, "circumcision");

  const properWeekdays1662: [Date, string][] = [
    [on(2027, 3, 22), "holy-monday"],
    [on(2027, 3, 23), "holy-tuesday"],
    [on(2027, 3, 24), "holy-wednesday"],
    [on(2027, 3, 25), "maundy-thursday"],
    [on(2027, 3, 29), "easter-monday"],
    [on(2027, 3, 30), "easter-tuesday"],
    [on(2027, 5, 17), "whit-monday"],
    [on(2027, 5, 18), "whit-tuesday"],
  ];
  for (const [date, expected] of properWeekdays1662) {
    assert.equal(gospelKey(liturgicalDay(date, "1662")), expected, `1662 ${date.toDateString()}`);
  }
});

test("the 1928 table has the Epistle and Gospel of every such day, and nothing else", () => {
  const seen = new Set<string>();
  for (const d of days(on(2026, 1, 1), on(2066, 1, 1))) {
    const k = gospelKey(liturgicalDay(d));
    if (!k) continue;
    assert.ok(PROPERS_1928[k], `${d.toDateString()}: no Epistle and Gospel for ${k}`);
    seen.add(k);
  }
  assert.deepEqual(
    Object.keys(PROPERS_1928).filter((k) => !seen.has(k)),
    [],
  );
  for (const [k, p] of Object.entries(PROPERS_1928)) {
    assert.match(p.gospel, /^(Matthew|Mark|Luke|John) \d+:\d+/, `${k}: ${p.gospel}`);
  }
});

test("gospelKey has zero duplicates in any civil year from 2000 to 2100 in both 1928 and 1662", () => {
  for (const pb of PRAYER_BOOKS) {
    const allSeen = new Set<string>();
    for (let year = 2000; year <= 2100; year++) {
      const seenInYear = new Map<string, string>();
      for (const d of days(on(year, 1, 1), on(year + 1, 1, 1))) {
        const k = gospelKey(liturgicalDay(d, pb));
        if (!k) continue;
        assert.equal(
          seenInYear.has(k),
          false,
          `${pb} ${year}: duplicate gospelKey "${k}" on ${seenInYear.get(k)} and ${d.toDateString()}`,
        );
        seenInYear.set(k, d.toDateString());
        assert.ok(PROPERS_1928[k], `${pb} ${d.toDateString()}: unknown gospelKey "${k}"`);
        allSeen.add(k);
      }
    }
    if (pb === "1928") {
      assert.equal(allSeen.size, 94);
    } else {
      assert.equal(allSeen.size, 91);
      for (const mustHave of [
        "christmas-2",
        "circumcision",
        "holy-monday",
        "holy-tuesday",
        "holy-wednesday",
        "maundy-thursday",
        "easter-monday",
        "easter-tuesday",
        "whit-monday",
        "whit-tuesday",
      ]) {
        assert.ok(allSeen.has(mustHave), `1662 missing ${mustHave}`);
      }
    }
  }
});

test("eveKey covers all 26 Principal and Red-Letter Eves in 1928 and all 25 in 1662, never firing on plain Sunday Saturdays", () => {
  // 1662 non-vigil Red-Letter Eves fire, while Black-Letter Transfiguration remains null.
  assert.equal(eveKey(on(2026, 12, 31), "1662"), "circumcision");
  assert.equal(eveKey(on(2027, 1, 5), "1662"), "epiphany");
  assert.equal(eveKey(on(2026, 8, 5), "1662"), null);

  for (const pb of PRAYER_BOOKS) {
    // Plain Sunday Saturdays return null.
    assert.equal(eveKey(on(2026, 11, 28), pb), null, `${pb}: Sat before Advent I`);
    assert.equal(eveKey(on(2026, 7, 4), pb), null, `${pb}: Sat before Trinity V`);
    assert.equal(eveKey(on(2027, 2, 20), pb), null, `${pb}: Sat before Lent II`);

    // Easter Even EP fires Easter Eve; Dec 24 EP fires Christmas Eve even on Advent IV Sunday.
    assert.equal(eveKey(on(2026, 4, 4), pb), "easter", `${pb}: Easter Even 2026`);
    assert.equal(eveKey(on(2027, 3, 27), pb), "easter", `${pb}: Easter Even 2027`);
    assert.equal(eveKey(on(2026, 12, 24), pb), "christmas", `${pb}: Christmas Eve weekday 2026`);
    assert.equal(eveKey(on(2028, 12, 24), pb), "christmas", `${pb}: Christmas Eve Advent IV Sunday 2028`);

    const allEves = new Set<string>();
    for (let year = 2000; year <= 2100; year++) {
      const seenInYear = new Set<string>();
      for (const d of days(on(year, 1, 1), on(year + 1, 1, 1))) {
        const ek = eveKey(d, pb);
        if (!ek) continue;
        assert.equal(seenInYear.has(ek), false, `${pb} ${year}: duplicate eveKey "${ek}"`);
        seenInYear.add(ek);
        allEves.add(ek);
      }
    }

    if (pb === "1928") {
      assert.deepEqual([...allEves].sort(), [...EXPECTED_EVE_KEYS]);
    } else {
      assert.equal(allEves.size, 25);
      assert.deepEqual(
        [...allEves].sort(),
        EXPECTED_EVE_KEYS.filter((k) => k !== "transfiguration"),
      );
    }
  }
});

test("lessonMatches ranks pericope overlap ahead of chapter and book matches, deduplicating by best rank", () => {
  const lessons: Record<string, readonly string[]> = {
    "isa:9:2-7": ["r-pericope", "r-multi"],
    "isa:9": ["r-chapter", "r-multi"],
    isa: ["r-book", "r-multi"],
    "isa:40:1-11": ["r-other-ch"],
    "mrk:1:29-39": ["r-mark-pericope"],
    mrk: ["r-mark-book"],
  };

  assert.deepEqual(lessonMatches("Isaiah 9:1-7", lessons), [
    { id: "r-pericope", rank: 0 },
    { id: "r-multi", rank: 0 },
    { id: "r-chapter", rank: 1 },
    { id: "r-book", rank: 2 },
  ]);
  assert.deepEqual(lessonMatches("Isaiah 9:8-17", lessons), [
    { id: "r-chapter", rank: 1 },
    { id: "r-multi", rank: 1 },
    { id: "r-book", rank: 2 },
  ]);
  assert.deepEqual(lessonMatches("Isaiah 53", lessons), [
    { id: "r-book", rank: 2 },
    { id: "r-multi", rank: 2 },
  ]);
  assert.deepEqual(lessonMatches("Mark 1:29-39", lessons), [
    { id: "r-mark-pericope", rank: 0 },
    { id: "r-mark-book", rank: 2 },
  ]);
  assert.deepEqual(lessonMatches("", lessons), []);
  assert.deepEqual(lessonMatches("Genesis 1", lessons), []);
});

const FAKE: ReadingSchedule = {
  gospel: {
    "advent-1": "g-advent-1",
    andrew: "g-andrew",
    christmas: "g-christmas",
    paul: "g-paul",
  },
  ep: {
    "advent-1": "ep-advent-1",
    christmas: "ep-christmas",
  },
  eve: {
    christmas: "eve-christmas",
  },
  lessons: {
    "mrk:1:29-39": ["l-mrk-1-pericope"],
  },
  psalms: {
    "119:33-72": ["p119-ii"],
  },
  slots: Object.fromEntries(
    Array.from({ length: 30 }, (_, i) => String(i + 1).padStart(2, "0")).flatMap((dd) => [
      [`${dd}-mp`, `s${dd}-mp`],
      [`${dd}-ep`, `s${dd}-ep`],
    ]),
  ),
};

function chooseFake(date: Date, office: OfficeId, mode: Settings["officeReading"]) {
  return officeReading(
    office,
    date,
    { officeReading: mode, readingTradition: "traditional", psalter: "30day", lectionary: "1928" },
    FAKE,
  );
}

test("officeReading respects setting modes and solveYearReadings matches feasts, eves, lessons, and psalms", () => {
  const advent1 = on(2026, 11, 29);
  assert.deepEqual(chooseFake(advent1, "mp", "both"), {
    id: "g-advent-1",
    why: "gospel",
    connection: "For the First Sunday in Advent",
  });
  assert.deepEqual(chooseFake(advent1, "ep", "both"), {
    id: "ep-advent-1",
    why: "ep",
    connection: "For the First Sunday in Advent · Evening",
  });
  assert.deepEqual(chooseFake(advent1, "mp", "mp"), {
    id: "g-advent-1",
    why: "gospel",
    connection: "For the First Sunday in Advent",
  });
  assert.equal(chooseFake(advent1, "ep", "mp"), null);
  assert.equal(chooseFake(advent1, "mp", "ep"), null);
  assert.deepEqual(chooseFake(advent1, "ep", "ep"), {
    id: "ep-advent-1",
    why: "ep",
    connection: "For the First Sunday in Advent · Evening",
  });
  assert.equal(chooseFake(advent1, "mp", "off"), null);

  assert.deepEqual(chooseFake(on(2026, 11, 30), "mp", "both"), {
    id: "g-andrew",
    why: "gospel",
    connection: "For St. Andrew’s Day",
  });
  assert.deepEqual(chooseFake(on(2026, 12, 24), "ep", "both"), {
    id: "eve-christmas",
    why: "eve",
    connection: "For the Eve of Christmas",
  });
  assert.deepEqual(chooseFake(on(2026, 12, 25), "mp", "both"), {
    id: "g-christmas",
    why: "gospel",
    connection: "For Christmas Day",
  });
  assert.deepEqual(chooseFake(on(2026, 12, 25), "ep", "both"), {
    id: "ep-christmas",
    why: "ep",
    connection: "For Christmas Day · Evening",
  });

  // Weekday lesson pericope match (Mark 1:29-39 is appointed on Wed Dec 2, 2026 MP).
  assert.deepEqual(chooseFake(on(2026, 12, 2), "mp", "both"), {
    id: "l-mrk-1-pericope",
    why: "lesson",
    connection: "On the Second Lesson · Mark 1:29-39",
  });

  // Psalm 119 range-overlap match (Quinquagesima EP Feb 15, 2026 reads Ps 119:33-48, inside 119:33-72).
  assert.deepEqual(chooseFake(on(2026, 2, 15), "ep", "both"), {
    id: "p119-ii",
    why: "psalm",
    connection: "On Psalm 119",
  });

  // Cache memoization and clearReadingCache().
  clearReadingCache();
  const cachedA = solveYearReadings(2026, { readingTradition: "traditional" });
  const cachedB = solveYearReadings(2026, { readingTradition: "traditional" });
  assert.equal(cachedA, cachedB);
  clearReadingCache();
  const fresh = solveYearReadings(2026, { readingTradition: "traditional" });
  assert.notEqual(cachedA, fresh);
  assert.deepEqual([...cachedA], [...fresh]);
});

test("a Reading's heading and credit say each thing once", () => {
  const augustine = { work: "Expositions on the Book of Psalms", locator: "On Psalm 23", scripture: "Psalm 23" };
  assert.equal(readingHeading(augustine), "Expositions on the Book of Psalms, On Psalm 23");
  const ambrose = { work: "Exposition of the Gospel of Luke", locator: "Book 9", scripture: "St Matthew 21:1-13" };
  assert.equal(readingHeading(ambrose), "Exposition of the Gospel of Luke, Book 9 · on St Matthew 21:1-13");
  assert.equal(readingHeading({ work: "Sermons", locator: "", scripture: "Psalm 1" }), "Sermons · on Psalm 1");
  assert.equal(
    readingCredit({ translator: "D. G. Hubert", edition: "D. G. Hubert, Sundays and Festivals (London, 1901)" }),
    "Translated by D. G. Hubert in Sundays and Festivals (London, 1901).",
  );
  assert.equal(
    readingCredit({ translator: "William Pringle", edition: "Calvin Translation Society (Edinburgh, 1845)" }),
    "Translated by William Pringle. Calvin Translation Society (Edinburgh, 1845).",
  );
  assert.equal(readingCredit({ translator: "", edition: "Sermons (London, 1872)" }), "Sermons (London, 1872).");
});

test("reading tradition filters and labels each scope cleanly", () => {
  assert.equal(matchesReadingFilter("both", "traditional"), true);
  assert.equal(matchesReadingFilter("both", "anglo-catholic"), true);
  assert.equal(matchesReadingFilter("both", "all"), true);
  assert.equal(matchesReadingFilter("traditional", "traditional"), true);
  assert.equal(matchesReadingFilter("traditional", "anglo-catholic"), false);
  assert.equal(matchesReadingFilter("traditional", "all"), true);
  assert.equal(matchesReadingFilter("anglo-catholic", "traditional"), false);
  assert.equal(matchesReadingFilter("anglo-catholic", "anglo-catholic"), true);
  assert.equal(matchesReadingFilter("anglo-catholic", "all"), true);
  assert.equal(readingTraditionLabel("both"), null);
  assert.equal(readingTraditionLabel("traditional"), "Traditional");
  assert.equal(readingTraditionLabel("anglo-catholic"), "Anglo-Catholic");
});

// --- the Readings themselves ---

const PUBLIC = new URL("../../../public/readings/", import.meta.url);
const hasReadings = existsSync(new URL("manifest.json", PUBLIC));
const manifest = (): ReadingMeta[] => JSON.parse(readFileSync(new URL("manifest.json", PUBLIC), "utf8"));
const reading = (id: string): Reading => JSON.parse(readFileSync(new URL(`${id}.json`, PUBLIC), "utf8"));
const words = (r: Reading) => r.parts.flatMap((p) => p.paragraphs).join(" ").split(/\s+/).length;

test("every schedule map has 100% completeness in both traditions", { skip: !hasReadings }, () => {
  const properKeys = Object.keys(PROPERS_1928);
  assert.equal(properKeys.length, 94);

  const psalterPortions = Object.values(PSALTER_30)
    .flatMap((d) => [...d.mp, ...d.ep])
    .map((r) => (r.from ? `${r.psalm}:${r.from}-${r.to}` : String(r.psalm)))
    .sort();
  assert.equal(psalterPortions.length, 154);

  for (const t of TRADITIONS) {
    // 94/94 MP & EP propers
    assert.deepEqual(
      properKeys.filter((k) => !READING_FOR_GOSPEL[t][k]),
      [],
      `READING_FOR_GOSPEL (${t})`,
    );
    assert.deepEqual(
      properKeys.filter((k) => !READING_FOR_EP[t][k]),
      [],
      `READING_FOR_EP (${t})`,
    );

    // 26/26 Principal & Red-Letter Eves
    assert.deepEqual(Object.keys(READING_FOR_EVE[t]).sort(), [...EXPECTED_EVE_KEYS], `READING_FOR_EVE (${t})`);

    // 154/154 Psalm portions (all 150 Psalms + 5 sections of Ps 119)
    assert.deepEqual(Object.keys(READINGS_FOR_PSALM[t]).sort(), psalterPortions, `READINGS_FOR_PSALM (${t})`);
    for (const [k, ids] of Object.entries(READINGS_FOR_PSALM[t])) {
      assert.ok(ids.length >= 1, `empty READINGS_FOR_PSALM[${t}][${k}]`);
    }

    // 60/60 thirty-day psalter slots
    for (let dd = 1; dd <= 30; dd++) {
      for (const office of ["mp", "ep"] as const) {
        const slot = `${String(dd).padStart(2, "0")}-${office}`;
        assert.ok(READING_FOR_SLOT[t][slot], `no reading for ${slot} (${t})`);
      }
    }

    // READINGS_FOR_LESSON covers OT, Apocrypha (sir, wis, ...), and all 27 NT books
    const books = new Set(Object.keys(READINGS_FOR_LESSON[t]).map((k) => k.split(":")[0]!));
    for (const nt of NT_BOOKS) {
      assert.ok(books.has(nt), `READINGS_FOR_LESSON (${t}) missing NT book ${nt}`);
    }
    for (const apoc of APOCRYPHA_BOOKS) {
      assert.ok(books.has(apoc), `READINGS_FOR_LESSON (${t}) missing Apocrypha book ${apoc}`);
    }
    for (const ot of ["gen", "exo", "deu", "1sa", "2sa", "1ki", "2ki", "job", "pro", "ecc", "isa", "jer", "ezk", "dan"]) {
      assert.ok(books.has(ot), `READINGS_FOR_LESSON (${t}) missing OT book ${ot}`);
    }
    const otCount = [...books].filter(
      (b) =>
        !(NT_BOOKS as readonly string[]).includes(b) && !(APOCRYPHA_BOOKS as readonly string[]).includes(b),
    ).length;
    assert.ok(otCount >= 35, `READINGS_FOR_LESSON (${t}) expected >= 35 OT books, got ${otCount}`);
  }
});

test("pinned feasts, Tier 1 replacements, and psalm schedule entries match both traditions", { skip: !hasReadings }, () => {
  const pick = (d: Date, office: OfficeId, readingTradition: ReadingTraditionId) =>
    officeReading(office, d, { ...sanitizeSettings({}), officeReading: "both", readingTradition });

  const mpPairs: [Date, string, string][] = [
    [on(2026, 3, 25), "calvin-annunciation", "newman-annunciation"], // Annunciation
    [on(2026, 11, 1), "ryle-all-saints", "neale-all-saints"], // All Saints (Tier 1 replacement)
    [on(2026, 12, 26), "luther-stephen", "jerome-stephen"], // St. Stephen (Tier 1 replacement)
    [on(2026, 1, 25), "calvin-paul", "pusey-paul"], // Conversion of St. Paul (Tier 1 replacement)
    [on(2026, 6, 24), "calvin-baptist", "keble-baptist"], // St. John Baptist
    [on(2026, 8, 24), "calvin-bartholomew", "pusey-bartholomew"], // St. Bartholomew
    [on(2026, 9, 21), "calvin-matthew", "newman-matthew"], // St. Matthew
    [on(2026, 10, 18), "calvin-luke", "keble-luke"], // St. Luke (Tier 1 replacement)
    [on(2026, 4, 2), "calvin-maundy-thursday", "augustine-maundy-thursday"], // Maundy Thursday (Tier 1 replacement)
    [on(2026, 4, 7), "luther-easter-tuesday", "newman-easter-tuesday"], // Easter Tuesday
    [on(2026, 5, 3), "luther-easter-4", "augustine-easter-4"], // Easter IV (Tier 1 replacement)
    [on(2026, 5, 31), "wesley-trinity", "pusey-trinity"], // Trinity Sunday (Tier 1 replacement)
    [on(2026, 11, 26), "homilies-thanksgiving", "pusey-thanksgiving"], // Thanksgiving (Tier 1 replacement)
    [on(2029, 12, 30), "calvin-christmas-1", "keble-christmas-1"], // Sunday after Christmas
    [on(2026, 1, 1), "calvin-circumcision", "keble-circumcision"], // Circumcision
    [on(2026, 1, 11), "calvin-epiphany-1", "keble-epiphany-1"], // Epiphany I
    [on(2028, 1, 30), "luther-epiphany-4", "keble-epiphany-4"], // Epiphany IV
    [on(2026, 11, 29), "ambrose-advent-1", "ambrose-advent-1"], // Advent I (shared)
    [on(2026, 1, 6), "andrewes-epiphany", "andrewes-epiphany"], // Epiphany (shared)
  ];
  for (const [date, tradId, acId] of mpPairs) {
    const tr = pick(date, "mp", "traditional");
    const ac = pick(date, "mp", "anglo-catholic");
    assert.equal(tr?.id, tradId, `${date.toDateString()} MP traditional`);
    assert.equal(tr?.why, "gospel", `${date.toDateString()} MP traditional why`);
    assert.equal(ac?.id, acId, `${date.toDateString()} MP anglo-catholic`);
    assert.equal(ac?.why, "gospel", `${date.toDateString()} MP anglo-catholic why`);
  }

  // Tier 1 EP placements: Whitsunday & Michaelmas.
  assert.equal(pick(on(2026, 5, 24), "ep", "traditional")?.id, "homilies-ep-whitsunday");
  assert.equal(pick(on(2026, 5, 24), "ep", "anglo-catholic")?.id, "andrewes-ep-whitsunday");
  assert.equal(pick(on(2026, 9, 29), "ep", "traditional")?.id, "henry-ep-michael");
  assert.equal(pick(on(2026, 9, 29), "ep", "anglo-catholic")?.id, "newman-ep-michael");

  // Tier 1 Psalm 104 replacement (newman-psalm-104 -> augustine-psalm-104 in Anglo-Catholic).
  assert.deepEqual(READINGS_FOR_PSALM.traditional["104"], ["calvin-psalm-104"]);
  assert.deepEqual(READINGS_FOR_PSALM["anglo-catholic"]["104"], ["augustine-psalm-104"]);
  assert.equal(READING_FOR_SLOT.traditional["20-ep"], "calvin-psalm-104");
  assert.equal(READING_FOR_SLOT["anglo-catholic"]["20-ep"], "augustine-psalm-104");

  // Retired Tier 1 IDs are gone from the manifest.
  const ids = new Set(manifest().map((m) => m.id));
  for (const removed of [
    "wesley-all-saints",
    "newman-maundy-thursday",
    "newman-psalm-104",
    "andrewes-easter-4",
    "chrysostom-luke",
    "wesley-thanksgiving",
  ]) {
    assert.equal(ids.has(removed), false, `retired reading ${removed} still in manifest`);
  }
});

test("Christmas and major feasts have distinct MP, EP, and Eve readings in both 1928 and 1662", { skip: !hasReadings }, () => {
  for (const prayerBook of PRAYER_BOOKS) {
    for (const readingTradition of TRADITIONS) {
      const base = {
        ...sanitizeSettings({}),
        ...(prayerBook === "1662" ? rubric1662Preset("1662") : {}),
        officeReading: "both" as const,
        readingTradition,
      };
      const pick = (date: Date, office: OfficeId) => officeReading(office, date, base);
      const tag = `${prayerBook}/${readingTradition}`;

      // Christmas Eve EP (weekday 2026 & Advent IV Sunday 2028) -> why: "eve"
      const xmasEveWeekday = pick(on(2026, 12, 24), "ep");
      const xmasEveSunday = pick(on(2028, 12, 24), "ep");
      const expectedXmasEve = readingTradition === "traditional" ? "calvin-eve-christmas" : "keble-eve-christmas";
      assert.deepEqual(
        xmasEveWeekday,
        { id: expectedXmasEve, why: "eve", connection: "For the Eve of Christmas" },
        `${tag} Christmas Eve 2026`,
      );
      assert.deepEqual(
        xmasEveSunday,
        { id: expectedXmasEve, why: "eve", connection: "For the Eve of Christmas" },
        `${tag} Christmas Eve Sun 2028`,
      );

      // Christmas Day MP & EP -> distinct from each other and from Christmas Eve
      const xmasMp = pick(on(2026, 12, 25), "mp");
      const xmasEp = pick(on(2026, 12, 25), "ep");
      assert.deepEqual(
        xmasMp,
        { id: "leo-christmas", why: "gospel", connection: "For Christmas Day" },
        `${tag} Christmas MP`,
      );
      assert.deepEqual(
        xmasEp,
        {
          id: readingTradition === "traditional" ? "homilies-ep-christmas" : "chrysostom-ep-christmas",
          why: "ep",
          connection: "For Christmas Day · Evening",
        },
        `${tag} Christmas EP`,
      );
      assert.equal(new Set([xmasEveWeekday?.id, xmasMp?.id, xmasEp?.id]).size, 3, `${tag} distinct Christmas trio`);

      // St. Stephen MP & EP -> proper EP reading, not Psalm 30
      const stephenMp = pick(on(2026, 12, 26), "mp");
      const stephenEp = pick(on(2026, 12, 26), "ep");
      assert.deepEqual(
        stephenMp,
        {
          id: readingTradition === "traditional" ? "luther-stephen" : "jerome-stephen",
          why: "gospel",
          connection: "For St. Stephen’s Day",
        },
        `${tag} St. Stephen MP`,
      );
      assert.deepEqual(
        stephenEp,
        { id: "chrysostom-ep-stephen", why: "ep", connection: "For St. Stephen’s Day · Evening" },
        `${tag} St. Stephen EP`,
      );

      // Good Friday MP & EP
      assert.deepEqual(
        pick(on(2027, 3, 26), "mp"),
        { id: "augustine-good-friday", why: "gospel", connection: "For Good Friday" },
        `${tag} Good Friday MP`,
      );
      assert.deepEqual(
        pick(on(2027, 3, 26), "ep"),
        {
          id: readingTradition === "traditional" ? "homilies-ep-good-friday" : "chrysostom-ep-good-friday",
          why: "ep",
          connection: "For Good Friday · Evening",
        },
        `${tag} Good Friday EP`,
      );

      // Easter Even MP & EP (EP is Easter Eve!)
      assert.deepEqual(
        pick(on(2027, 3, 27), "mp"),
        {
          id: readingTradition === "traditional" ? "calvin-easter-even" : "keble-easter-even",
          why: "gospel",
          connection: "For Easter Even",
        },
        `${tag} Easter Even MP`,
      );
      assert.deepEqual(
        pick(on(2027, 3, 27), "ep"),
        {
          id: readingTradition === "traditional" ? "calvin-eve-easter" : "athanasius-eve-easter",
          why: "eve",
          connection: "For the Eve of Easter",
        },
        `${tag} Easter Even EP`,
      );

      // Easter Day MP & EP
      assert.deepEqual(
        pick(on(2027, 3, 28), "mp"),
        { id: "gregory-nazianzen-easter", why: "gospel", connection: "For Easter Day" },
        `${tag} Easter MP`,
      );
      assert.deepEqual(
        pick(on(2027, 3, 28), "ep"),
        {
          id: readingTradition === "traditional" ? "homilies-ep-easter" : "newman-ep-easter",
          why: "ep",
          connection: "For Easter Day · Evening",
        },
        `${tag} Easter EP`,
      );

      // Ascension Day MP & EP
      assert.deepEqual(
        pick(on(2027, 5, 6), "mp"),
        { id: "leo-ascension", why: "gospel", connection: "For Ascension Day" },
        `${tag} Ascension MP`,
      );
      assert.deepEqual(
        pick(on(2027, 5, 6), "ep"),
        { id: "chrysostom-ep-ascension", why: "ep", connection: "For Ascension Day · Evening" },
        `${tag} Ascension EP`,
      );

      // Whitsunday MP & EP (never a Michaelmas sermon)
      const whitEp = pick(on(2027, 5, 16), "ep");
      assert.deepEqual(
        pick(on(2027, 5, 16), "mp"),
        { id: "gregory-great-whitsunday", why: "gospel", connection: "For Whitsunday" },
        `${tag} Whitsunday MP`,
      );
      assert.deepEqual(
        whitEp,
        {
          id: readingTradition === "traditional" ? "homilies-ep-whitsunday" : "andrewes-ep-whitsunday",
          why: "ep",
          connection: "For Whitsunday · Evening",
        },
        `${tag} Whitsunday EP`,
      );
      assert.ok(!whitEp?.id.includes("michael"), `${tag} Whitsunday EP must not use Michaelmas`);

      // Trinity Sunday MP & EP
      assert.deepEqual(
        pick(on(2027, 5, 23), "mp"),
        {
          id: readingTradition === "traditional" ? "wesley-trinity" : "pusey-trinity",
          why: "gospel",
          connection: "For Trinity Sunday",
        },
        `${tag} Trinity MP`,
      );
      assert.deepEqual(
        pick(on(2027, 5, 23), "ep"),
        { id: "ambrose-ep-trinity", why: "ep", connection: "For Trinity Sunday · Evening" },
        `${tag} Trinity EP`,
      );

      // All Saints' Day MP & EP (Monday Nov 1, 2027 is kept in both 1928 and 1662)
      assert.deepEqual(
        pick(on(2027, 11, 1), "mp"),
        {
          id: readingTradition === "traditional" ? "ryle-all-saints" : "neale-all-saints",
          why: "gospel",
          connection: "For All Saints’ Day",
        },
        `${tag} All Saints MP`,
      );
      assert.deepEqual(
        pick(on(2027, 11, 1), "ep"),
        {
          id: readingTradition === "traditional" ? "henry-ep-all-saints" : "keble-ep-all-saints",
          why: "ep",
          connection: "For All Saints’ Day · Evening",
        },
        `${tag} All Saints EP`,
      );
    }
  }
});

test("anglo-catholic excludes Calvin and Reformed divines across all six maps while traditional keeps Calvin psalm commentaries", { skip: !hasReadings }, () => {
  const items = manifest();
  const byId = new Map(items.map((m) => [m.id, m]));
  const isCalvin = (id: string) => byId.get(id)?.author === "John Calvin";
  const isForbiddenAc = (id: string) => {
    const author = byId.get(id)?.author;
    return author !== undefined && FORBIDDEN_AC_AUTHORS.has(author);
  };

  const allAcScheduled = [
    ...Object.values(READING_FOR_GOSPEL["anglo-catholic"]),
    ...Object.values(READING_FOR_EP["anglo-catholic"]),
    ...Object.values(READING_FOR_EVE["anglo-catholic"]),
    ...Object.values(READINGS_FOR_LESSON["anglo-catholic"]).flat(),
    ...Object.values(READINGS_FOR_PSALM["anglo-catholic"]).flat(),
    ...Object.values(READING_FOR_SLOT["anglo-catholic"]),
  ];

  assert.deepEqual(allAcScheduled.filter(isCalvin), [], "zero John Calvin in anglo-catholic schedule");
  assert.deepEqual(
    allAcScheduled.filter(isForbiddenAc),
    [],
    "zero Calvin/Henry/Luther/Wesley/Ryle in anglo-catholic schedule",
  );
  assert.deepEqual(
    items
      .filter((m) => matchesReadingFilter(m.tradition, "anglo-catholic") && FORBIDDEN_AC_AUTHORS.has(m.author))
      .map((m) => m.id),
    [],
    "zero Calvin/Henry/Luther/Wesley/Ryle in anglo-catholic manifest filter",
  );

  const traditionalCalvinPsalms = Object.values(READINGS_FOR_PSALM.traditional).flat().filter(isCalvin);
  assert.ok(traditionalCalvinPsalms.length >= 15, `expected >= 15 Calvin psalm readings, got ${traditionalCalvinPsalms.length}`);
  assert.equal(traditionalCalvinPsalms.length, 39);
  assert.equal(Object.values(READING_FOR_SLOT.traditional).filter(isCalvin).length, 15);
});

test("the manifest, the files and all six schedule maps agree", { skip: !hasReadings }, () => {
  const items = manifest();
  assert.equal(items.length, 1376);
  const ids = items.map((m) => m.id);
  const idSet = new Set(ids);
  assert.equal(idSet.size, ids.length, "an id twice");

  const files = readdirSync(PUBLIC)
    .filter((f) => f !== "manifest.json")
    .map((f) => f.replace(/\.json$/, ""));
  assert.deepEqual([...files].sort(), [...ids].sort());

  const scheduled = new Set(
    TRADITIONS.flatMap((t) => [
      ...Object.values(READING_FOR_GOSPEL[t]),
      ...Object.values(READING_FOR_EP[t]),
      ...Object.values(READING_FOR_EVE[t]),
      ...Object.values(READINGS_FOR_LESSON[t]).flat(),
      ...Object.values(READINGS_FOR_PSALM[t]).flat(),
      ...Object.values(READING_FOR_SLOT[t]),
    ]),
  );
  assert.deepEqual(
    [...scheduled].filter((id) => !idSet.has(id)),
    [],
    "scheduled reading missing from manifest",
  );
  assert.deepEqual(
    ids.filter((id) => !scheduled.has(id)),
    [],
    "orphan reading in manifest not scheduled in any map",
  );

  for (const m of items) {
    const r = reading(m.id);
    assert.equal(r.id, m.id);
    assert.equal(r.title, m.title);
    assert.equal(r.tradition, m.tradition);
    assert.ok(m.tradition === "both" || m.tradition === "traditional" || m.tradition === "anglo-catholic", m.id);
    assert.equal(words(r), m.words, `${m.id}: words`);
  }
});

test("every Reading is public domain, of a length to be read, and clean of its scan", { skip: !hasReadings }, () => {
  for (const m of manifest()) {
    const r = reading(m.id);
    const text = r.parts.flatMap((p) => p.paragraphs).join("\n");
    const where = `${r.id}`;
    assert.ok(r.year <= 1930, `${where}: ${r.year}`);
    assert.ok(words(r) >= 400 && words(r) <= 1300, `${where}: ${words(r)} words`);
    assert.ok(r.author && r.work && r.title && r.scripture && r.edition && r.sourceUrl, `${where}: credit`);
    assert.doesNotMatch(text, /ſ|ﬁ|ﬂ|Gutenberg|ccel\.org|Digitized by|\uFFFD/i, where);
    assert.doesNotMatch(text, /\w- \w/, `${where}: a word broken at the end of a line`);
    assert.doesNotMatch(text, /\[\d+\]|\s\d{1,4}\s*$/m, `${where}: a note or a page number`);
    assert.ok(
      r.parts.every((p) => p.paragraphs.every((x) => x.trim() === x && x.length > 0)),
      `${where}: a paragraph`,
    );
  }
});

test("RSVP reads a Reading word for word", { skip: !hasReadings }, () => {
  for (const m of manifest()) {
    const r = reading(m.id);
    const said = tokenizeVerses(documentToVerses(r))
      .map((w) => w.text)
      .join(" ");
    assert.equal(said, r.parts.flatMap((p) => p.paragraphs).join(" ").split(/\s+/).join(" "), m.id);
  }
});

test("multi-year zero-repeat sweep across prayer books, lectionaries, psalters, and traditions", { skip: !hasReadings }, () => {
  const manifestIds = new Set(manifest().map((m) => m.id));

  const assertYearZeroRepeats = (year: number, settings: ReadingSolverSettings, label: string) => {
    const solved = solveYearReadings(year, settings);
    const expected = expectedYearOffices(year);
    assert.equal(solved.size, expected, `${label}: expected ${expected} offices, got ${solved.size}`);

    const seen = new Set<string>();
    for (const [slot, choice] of solved) {
      assert.ok(manifestIds.has(choice.id), `${label} ${slot}: unknown id "${choice.id}"`);
      assert.ok(choice.connection.trim().length > 0, `${label} ${slot}: empty connection`);
      assert.equal(seen.has(choice.id), false, `${label} ${slot}: repeated reading "${choice.id}"`);
      seen.add(choice.id);
    }
  };

  // All 24 combinations across 4 representative years (ordinary, leap 2028, 2030, late Easter 2038).
  for (const year of [2026, 2028, 2030, 2038]) {
    for (const prayerBook of PRAYER_BOOKS) {
      const propers = prayerBook === "1662" ? "1662" : "1928";
      for (const lectionary of LECTIONARIES) {
        for (const psalter of PSALTERS) {
          for (const readingTradition of TRADITIONS) {
            assertYearZeroRepeats(
              year,
              { prayerBook, lectionary, psalter, propers, useProperPsalms: true, readingTradition },
              `${year} ${prayerBook}/${lectionary}/${psalter}/${readingTradition}`,
            );
          }
        }
      }
    }
  }

  // Full 15-year sweep (2026–2040) on default 1928 (both psalters) and 1662 (1662 & 1871 presets).
  for (let year = 2026; year <= 2040; year++) {
    for (const readingTradition of TRADITIONS) {
      for (const psalter of PSALTERS) {
        assertYearZeroRepeats(
          year,
          { ...sanitizeSettings({}), psalter, readingTradition },
          `${year} 1928/${psalter}/${readingTradition}`,
        );
      }
      for (const lectionary of ["1662", "1871"] as const) {
        assertYearZeroRepeats(
          year,
          { ...sanitizeSettings({}), ...rubric1662Preset(lectionary), readingTradition },
          `${year} 1662/${lectionary}/${readingTradition}`,
        );
      }
    }
  }

  clearReadingCache();
});
