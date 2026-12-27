import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

/**
 * The 1871 Revised Tables. The website this table was taken from typed them by hand,
 * and has slips of its own: a run of August Mornings headed Ezekiel, a chapter 115 of
 * Exodus. Nothing here can check it against the printed Schedule, but the table can
 * check itself, because it is built to a pattern.
 *
 * Its Second Lessons run through the New Testament twice in the year, Mornings and
 * Evenings changing places at midsummer, so each reading has a twin. Its First Lessons
 * run in order, each ending where the next begins. A cell that breaks the pattern and
 * is no holy day is a slip. See docs/liturgical-questions.md, item 12.
 */

type Day = { mp: { first: string; second: string }; ep: { first: string; second: string } };

const TABLE: Record<string, Day> = JSON.parse(
  readFileSync(new URL("./lectionary-1871.json", import.meta.url), "utf8"),
);

/** Days with lessons of their own, outside the two courses, and the few the table splits differently. */
const WITHOUT_A_TWIN = new Set([
  // Holy days.
  "Colossians 2:8-18", "Luke 3:15-23", "John 2:1-12", "Galatians 1:11-24", "Acts 26:1-21",
  "John 1:43-51", "Acts 4:31-37", "Acts 14:8-28", "Matthew 14:1-13", "John 21:15-23", "Acts 4:8-23",
  "Luke 9:51-57", "Acts 12:5-18", "Hebrews 11:38-12:7", "John 1:35-43", "John 12:20-42",
  "John 20:19-24", "John 14:1-8", "Luke 2:1-15", "Titus 3:4-9", "Acts 8:1-9", "John 13:23-36",
  // 29 February stands outside the course.
  "Matthew 7",
  // One chapter read at one sitting in one half of the year, and at two in the other.
  "Acts 27:1-18", "Acts 27:18-44", "Acts 27",
  "Luke 1:26-46", "Luke 1:46-80", "Luke 1:26-57", "Luke 1:57-80",
  "Colossians 3:18-4:7", "Colossians 4:7-18", "Colossians 3:18-4:18",
]);

test("every Second Lesson of the double course has its twin", () => {
  const seen = new Map<string, number>();
  for (const day of Object.values(TABLE)) {
    for (const office of [day.mp, day.ep]) seen.set(office.second, (seen.get(office.second) ?? 0) + 1);
  }
  const alone = [...seen]
    .filter(([lesson, n]) => n === 1 && !lesson.startsWith("Revelation") && !WITHOUT_A_TWIN.has(lesson))
    .map(([lesson]) => lesson);
  assert.deepEqual(alone, []);
});

test("August Mornings read Jeremiah, as the Evenings beside them do", () => {
  // Jeremiah 6 on the Evening of the tenth, 8 on the Evening of the eleventh, and 38 on the
  // Morning of the twenty-fifth. The chapters between cannot be Ezekiel's: it opens on the 27th.
  for (let d = 11; d <= 23; d++) {
    assert.match(TABLE[`08-${d}`]!.mp.first, /^Jeremiah /, `08-${d}`);
    assert.match(TABLE[`08-${d}`]!.ep.first, /^Jeremiah /, `08-${d}`);
  }
  assert.match(TABLE["08-27"]!.mp.first, /^Ezekiel 1:/);
  // Not Ezekiel's lengths either: Jeremiah 36 has thirty-two verses.
  assert.equal(TABLE["08-23"]!.mp.first, "Jeremiah 36:14-32");
});

test("the minor prophets of October run in their order", () => {
  const evenings = ["10-12", "10-13", "10-14", "10-15", "10-16", "10-17"].map((k) => TABLE[k]!.ep.first);
  assert.deepEqual(evenings, [
    "Habakkuk 2", "Zephaniah 1:1-14", "Zephaniah 2:4-15", "Haggai 1", "Haggai 2:10-23", "Zechariah 1:18-2:13",
  ]);
});

test("the slips the page makes in the holy days are mended", () => {
  // St. Luke: "Honour a physician." The page gives only "38:1-15", which the parser read
  // under the column's last book, and Zechariah has fourteen chapters.
  assert.equal(TABLE["10-18"]!.ep.first, "Ecclesiasticus 38:1-15");
  // St. John: the disciple whom Jesus loved, leaning on his bosom, at verse 23.
  assert.equal(TABLE["12-27"]!.mp.second, "John 13:23-36");
  // St. Barnabas is named at Acts 4:36.
  assert.equal(TABLE["06-11"]!.mp.second, "Acts 4:31-37");
  // Circumcision and St. Thomas (verified against the Schedule to 34 & 35 Vict. c. 37).
  assert.equal(TABLE["01-01"]!.mp.first, "Genesis 17:9-27");
  assert.equal(TABLE["12-21"]!.mp.second, "John 20:19-24");
});

test("a lesson ending a verse into the next chapter keeps that end", () => {
  // Two links on the page, "30" and "31:1", had been joined into the whole of both.
  assert.equal(TABLE["06-10"]!.ep.first, "2 Chronicles 30:1-31:1");
  assert.equal(TABLE["07-11"]!.ep.first, "Job 29:1-30:1");
  assert.equal(TABLE["08-30"]!.mp.second, "1 Corinthians 10:1-11:1");
  // "1 & 3" is not "1 to 3": chapter two is the list of those who came back.
  assert.equal(TABLE["06-17"]!.ep.first, "Ezra 1 & 3");
});

test("no reference names a chapter that does not exist, or runs backward", () => {
  const LAST_CHAPTER: Record<string, number> = { Exodus: 40, Zechariah: 14, John: 21 };
  for (const [key, day] of Object.entries(TABLE)) {
    for (const lesson of [day.mp.first, day.mp.second, day.ep.first, day.ep.second]) {
      const m = /^([A-Za-z ]+?) (\d+)(?::(\d+)-(\d+))?$/.exec(lesson);
      if (!m) continue;
      const [, book, chapter, from, to] = m;
      if (LAST_CHAPTER[book!]) assert.ok(Number(chapter) <= LAST_CHAPTER[book!]!, `${key}: ${lesson}`);
      if (from) assert.ok(Number(from) <= Number(to), `${key}: ${lesson}`);
    }
  }
});
