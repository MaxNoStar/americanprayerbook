import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { bookFallbacks, parseLesson, type VerseRef } from "./scripture.ts";

function fmt(refs: VerseRef[]): string {
  return refs.map((r) => `${r.book} ${r.chapter}:${r.from}-${r.to}`).join(" | ");
}

test("parseLesson covers the twenty-two truncated or empty lectionary references", () => {
  const cases: [string, string][] = [
    ["1 Samuel 1:21-28, 2:11", "1sa 1:21-28 | 1sa 2:11-11"],
    ["Acts 24: 10-23", "act 24:10-23"],
    ["Amos 1:1-5,13-2:3", "amo 1:1-5 | amo 1:13-999 | amo 2:1-3"],
    ["Ecclesiastes 11:9-12:8, 13-14", "ecc 11:9-999 | ecc 12:1-8 | ecc 12:13-14"],
    ["Ecclesiasticus 31:12-18, 25-32:2", "sir 31:12-18 | sir 31:25-999 | sir 32:1-2"],
    ["Exodus 5:1-9, 19-6:1", "exo 5:1-9 | exo 5:19-999 | exo 6:1-1"],
    ["Ezekiel 34:25-3", "ezk 34:25-999"],
    ["Genesis 27:46-28:4, 10-22", "gen 27:46-999 | gen 28:1-4 | gen 28:10-22"],
    ["Habakkuk 1:2-4, 12-2:4", "hab 1:2-4 | hab 1:12-999 | hab 2:1-4"],
    ["Isaiah 50: 4-10", "isa 50:4-10"],
    ["Jeremiah 8:9-15, 18-9:1", "jer 8:9-15 | jer 8:18-999 | jer 9:1-1"],
    ["Job 25:2-6, 26:6-14", "job 25:2-6 | job 26:6-14"],
    ["Jude 1-4,17-25", "jud 1:1-4 | jud 1:17-25"],
    ["Judges 10:17, 11:29-40", "jdg 10:17-17 | jdg 11:29-40"],
    ["Micah 4:1-5 & 5:2-4", "mic 4:1-5 | mic 5:2-4"],
    ["Micah 4:1-5,5:2-4", "mic 4:1-5 | mic 5:2-4"],
    ["Numbers 23:27-24:13, 25", "num 23:27-999 | num 24:1-13 | num 24:25-25"],
    ["Obadiah 1-9", "oba 1:1-9"],
    ["Obadiah 10-21", "oba 1:10-21"],
    ["Proverbs: 1:7-19", "pro 1:7-19"],
    ["Revelation 21:1-4,22-22:5", "rev 21:1-4 | rev 21:22-999 | rev 22:1-5"],
    ["Three Children 29-37", "s3y 1:29-37"],
  ];
  for (const [input, expected] of cases) {
    assert.equal(fmt(parseLesson(input)), expected, input);
  }
});

test("every lectionary lesson string parses to at least one verse range", () => {
  const failures: string[] = [];

  const lect1662 = JSON.parse(
    readFileSync(new URL("../../data/lectionary-1662.json", import.meta.url), "utf8"),
  ) as Record<string, { mp: { first: string; second: string }; ep: { first: string; second: string } }>;
  for (const [day, offices] of Object.entries(lect1662)) {
    for (const office of ["mp", "ep"] as const) {
      for (const field of ["first", "second"] as const) {
        const ref = offices[office][field];
        if (!ref) continue;
        if (!parseLesson(ref).length) failures.push(`1662 ${day} ${office} ${field}: ${ref}`);
      }
    }
  }

  const lect1928 = JSON.parse(
    readFileSync(new URL("../../data/lectionary-1928.json", import.meta.url), "utf8"),
  ) as {
    weeks: Record<string, Record<string, { mp?: { first?: string; second?: string }; ep?: { first?: string; second?: string } }>>;
    holyDays: Array<{ month: number; day: number | null; mp?: { first?: string; second?: string }; ep?: { first?: string; second?: string } }>;
  };
  for (const [week, days] of Object.entries(lect1928.weeks)) {
    for (const [wd, row] of Object.entries(days)) {
      for (const office of ["mp", "ep"] as const) {
        for (const field of ["first", "second"] as const) {
          const ref = row[office]?.[field];
          if (!ref) continue;
          if (!parseLesson(ref).length) failures.push(`1928 ${week}.${wd} ${office} ${field}: ${ref}`);
        }
      }
    }
  }
  for (const h of lect1928.holyDays) {
    for (const office of ["mp", "ep"] as const) {
      for (const field of ["first", "second"] as const) {
        const ref = h[office]?.[field];
        if (!ref) continue;
        if (!parseLesson(ref).length) failures.push(`1928 holy ${h.month}-${h.day} ${office} ${field}: ${ref}`);
      }
    }
  }

  const lect1871 = JSON.parse(
    readFileSync(new URL("../../data/lectionary-1871.json", import.meta.url), "utf8"),
  ) as Record<string, { mp: { first?: string; second?: string }; ep: { first?: string; second?: string } }>;
  for (const [day, offices] of Object.entries(lect1871)) {
    for (const office of ["mp", "ep"] as const) {
      for (const field of ["first", "second"] as const) {
        const ref = offices[office]?.[field];
        if (!ref) continue;
        if (!parseLesson(ref).length) failures.push(`1871 ${day} ${office} ${field}: ${ref}`);
      }
    }
  }

  assert.deepEqual(failures, []);
});

test("Susanna and Bel read as themselves, not as the first chapter of Daniel", () => {
  // The 1662 table appoints "Susanna" for Evening Prayer on 22 November and "Bel
  // and the Dragon" for Morning Prayer on 23 November. The Greek Daniel comes
  // first in the fallback order only where a reference can be mapped into it, and
  // these cannot: they parse to chapter 1, which in dag.json is Daniel 1.
  const OPENINGS: Record<string, Record<string, RegExp>> = {
    kjv: { sus: /^There dwelt a man in Babylon/, bel: /^And king Astyages/ },
    web: { sus: /^A man lived in Babylon/, bel: /^King Astyages/ },
  };
  for (const [translation, books] of Object.entries(OPENINGS)) {
    for (const [lesson, id] of [["Susanna", "sus"], ["Bel and the Dragon", "bel"]] as const) {
      assert.equal(parseLesson(lesson)[0]?.book, id);
      const file = bookFallbacks(id)
        .map((candidate) => new URL(`../../../public/bible/${translation}/${candidate}.json`, import.meta.url))
        .find((url) => {
          try {
            readFileSync(url);
            return true;
          } catch {
            return false;
          }
        });
      assert.ok(file, `${translation} has ${id}`);
      const book = JSON.parse(readFileSync(file!, "utf8"));
      assert.match(book["1"]["1"], books[id]!, `${translation} ${lesson}`);
    }
  }
});
