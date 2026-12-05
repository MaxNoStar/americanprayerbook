import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { PROPERS_1928 } from "../../data/propers-1928.ts";
import { PSALTER_30 } from "../../data/psalter-30.ts";
import { READING_FOR_GOSPEL, READING_FOR_SLOT, READINGS_FOR_PSALM } from "../../data/readings-schedule.ts";
import { liturgicalDay } from "./calendar.ts";
import { documentToVerses } from "./homilies.ts";
import { resolveOffice } from "./lectionary.ts";
import {
  gospelKey,
  officeReading,
  readingCredit,
  readingHeading,
  type Reading,
  type ReadingMeta,
  type ReadingSchedule,
} from "./readings.ts";
import { tokenizeVerses } from "./rsvp.ts";
import { sanitizeSettings } from "./settings.ts";
import type { OfficeId, PsalmRef, Settings } from "./types.ts";

const on = (y: number, m: number, d: number) => new Date(y, m - 1, d);
const key = (y: number, m: number, d: number) => gospelKey(liturgicalDay(on(y, m, d)));

function* days(from: Date, to: Date) {
  for (const d = new Date(from); d < to; d.setDate(d.getDate() + 1)) yield new Date(d);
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
});

test("the 1928 table has the Epistle and Gospel of every such day, and nothing else", () => {
  const seen = new Set<string>();
  for (const d of days(on(2026, 1, 1), on(2066, 1, 1))) {
    const k = gospelKey(liturgicalDay(d));
    if (!k) continue;
    assert.ok(PROPERS_1928[k], `${d.toDateString()}: no Epistle and Gospel for ${k}`);
    seen.add(k);
  }
  assert.deepEqual(Object.keys(PROPERS_1928).filter((k) => !seen.has(k)), []);
  for (const [k, p] of Object.entries(PROPERS_1928)) {
    assert.match(p.gospel, /^(Matthew|Mark|Luke|John) \d+:\d+/, `${k}: ${p.gospel}`);
  }
});

const FAKE: ReadingSchedule = {
  gospel: { "advent-1": "g-advent-1", andrew: "g-andrew" },
  psalms: { "23": ["p23-a", "p23-b"], "119:33-72": ["p119-ii"] },
  slots: Object.fromEntries(
    Array.from({ length: 30 }, (_, i) => String(i + 1).padStart(2, "0")).flatMap((dd) => [
      [`${dd}-mp`, `s${dd}-mp`],
      [`${dd}-ep`, `s${dd}-ep`],
    ]),
  ),
};

function choose(
  date: Date,
  office: OfficeId,
  officeReadingSetting: Settings["officeReading"],
  appointed: PsalmRef[] = [{ psalm: 1 }],
) {
  return officeReading(office, date, liturgicalDay(date), { officeReading: officeReadingSetting }, appointed, FAKE);
}

test("the Gospel's homily is read in the morning, or in the evening when only the evening has a Reading", () => {
  const sunday = on(2026, 11, 29);
  assert.deepEqual(choose(sunday, "mp", "both"), { id: "g-advent-1", why: "gospel" });
  assert.deepEqual(choose(sunday, "ep", "both"), { id: "s29-ep", why: "psalm" });
  assert.deepEqual(choose(sunday, "mp", "mp"), { id: "g-advent-1", why: "gospel" });
  assert.equal(choose(sunday, "ep", "mp"), null);
  assert.equal(choose(sunday, "mp", "ep"), null);
  assert.deepEqual(choose(sunday, "ep", "ep"), { id: "g-advent-1", why: "gospel" });
  assert.equal(choose(sunday, "mp", "off"), null);
  assert.deepEqual(choose(on(2026, 11, 30), "mp", "both"), { id: "g-andrew", why: "gospel" });
});

test("on other days, a psalm of the office; its readings take turns by the month", () => {
  const psalms = [{ psalm: 22 }, { psalm: 23 }];
  assert.deepEqual(choose(on(2027, 1, 4), "ep", "both", psalms), { id: "p23-a", why: "psalm" });
  assert.deepEqual(choose(on(2027, 2, 4), "ep", "both", psalms), { id: "p23-b", why: "psalm" });
  assert.deepEqual(choose(on(2027, 3, 4), "ep", "both", psalms), { id: "p23-a", why: "psalm" });
  // A Gospel day with no homily on its Gospel yet has a psalm's.
  assert.deepEqual(choose(on(2027, 1, 3), "mp", "both", psalms), { id: "p23-a", why: "psalm" });
});

test("a portion of Psalm 119 is found in the portion that holds it, and a day with none has its own", () => {
  const date = on(2026, 12, 25 - 21); // 4 December, a feria
  assert.equal(choose(date, "mp", "both", [{ psalm: 119, from: 33, to: 72 }])?.id, "p119-ii");
  assert.equal(choose(date, "mp", "both", [{ psalm: 119, from: 41, to: 48 }])?.id, "p119-ii");
  assert.equal(choose(date, "mp", "both", [{ psalm: 119, from: 1, to: 32 }])?.id, "s04-mp");
  assert.equal(choose(on(2026, 12, 31), "ep", "both", [{ psalm: 150 }])?.id, "s30-ep", "the 31st reads the 30th's");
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

// --- the Readings themselves ---

const PUBLIC = new URL("../../../public/readings/", import.meta.url);
const hasReadings = existsSync(new URL("manifest.json", PUBLIC));
const manifest = (): ReadingMeta[] => JSON.parse(readFileSync(new URL("manifest.json", PUBLIC), "utf8"));
const reading = (id: string): Reading => JSON.parse(readFileSync(new URL(`${id}.json`, PUBLIC), "utf8"));
const words = (r: Reading) => r.parts.flatMap((p) => p.paragraphs).join(" ").split(/\s+/).length;

test("every day of the Gospel and every office of the thirty-day psalter has a Reading", { skip: !hasReadings }, () => {
  assert.deepEqual(Object.keys(PROPERS_1928).filter((k) => !READING_FOR_GOSPEL[k]), []);
  for (let dd = 1; dd <= 30; dd++) {
    for (const office of ["mp", "ep"]) {
      const slot = `${String(dd).padStart(2, "0")}-${office}`;
      assert.ok(READING_FOR_SLOT[slot], `no reading for ${slot}`);
    }
  }
});

test("every psalm reading is on a psalm, or a portion of Psalm 119, of the thirty-day psalter", { skip: !hasReadings }, () => {
  const portions = new Set(
    Object.values(PSALTER_30).flatMap((d) => [...d.mp, ...d.ep]).map((r) => (r.from ? `${r.psalm}:${r.from}-${r.to}` : String(r.psalm))),
  );
  for (const k of Object.keys(READINGS_FOR_PSALM)) assert.ok(portions.has(k), `no psalm ${k}`);
});

test("the manifest, the files and the schedule agree", { skip: !hasReadings }, () => {
  const ids = manifest().map((m) => m.id);
  assert.equal(new Set(ids).size, ids.length, "an id twice");
  const files = readdirSync(PUBLIC).filter((f) => f !== "manifest.json").map((f) => f.replace(/\.json$/, ""));
  assert.deepEqual([...files].sort(), [...ids].sort());
  const scheduled = [
    ...Object.values(READING_FOR_GOSPEL),
    ...Object.values(READINGS_FOR_PSALM).flat(),
    ...Object.values(READING_FOR_SLOT),
  ];
  for (const id of scheduled) assert.ok(ids.includes(id), `${id} is kept for a day, but is not here`);
  for (const id of ids) assert.ok(scheduled.includes(id), `${id} is kept for no day`);
  for (const m of manifest()) {
    const r = reading(m.id);
    assert.equal(r.id, m.id);
    assert.equal(r.title, m.title);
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
    assert.doesNotMatch(text, /ſ|ﬁ|ﬂ|Gutenberg|ccel\.org|Digitized by|�/i, where);
    assert.doesNotMatch(text, /\w- \w/, `${where}: a word broken at the end of a line`);
    assert.doesNotMatch(text, /\[\d+\]|\s\d{1,4}\s*$/m, `${where}: a note or a page number`);
    assert.ok(r.parts.every((p) => p.paragraphs.every((x) => x.trim() === x && x.length > 0)), `${where}: a paragraph`);
  }
});

test("RSVP reads a Reading word for word", { skip: !hasReadings }, () => {
  for (const m of manifest().slice(0, 40)) {
    const r = reading(m.id);
    const said = tokenizeVerses(documentToVerses(r)).map((w) => w.text).join(" ");
    assert.equal(said, r.parts.flatMap((p) => p.paragraphs).join(" ").split(/\s+/).join(" "), m.id);
  }
});

test("every office from 2026 to 2040 under either psalter has a Reading that is here", { skip: !hasReadings }, () => {
  const ids = new Set(manifest().map((m) => m.id));
  for (const psalter of ["30day", "1928"] as const) {
    const settings = { ...sanitizeSettings({}), psalter, officeReading: "both" as const };
    for (const d of days(on(2026, 1, 1), on(2041, 1, 1))) {
      for (const office of ["mp", "ep"] as const) {
        const resolved = resolveOffice(d, office, settings);
        const choice = officeReading(office, d, resolved.calendar, settings, resolved.psalms);
        assert.ok(choice && ids.has(choice.id), `${d.toDateString()} ${office} ${psalter}: ${choice?.id}`);
      }
    }
  }
});
