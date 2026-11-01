import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { adjacentChapter, groupBooks, resolvePlace, type BibleBookMeta } from "./bible-catalog.ts";
import { cleanVerseText } from "./scripture.ts";

function loadManifest(tr: "kjv" | "web"): BibleBookMeta[] {
  return JSON.parse(
    readFileSync(new URL(`../../../public/bible/${tr}/manifest.json`, import.meta.url), "utf8"),
  ) as BibleBookMeta[];
}

test("KJV and WEB manifests cover the canon plus the Apocrypha", () => {
  const kjv = loadManifest("kjv");
  const web = loadManifest("web");
  assert.equal(kjv.length, 80);
  assert.equal(web.length, 83);
  const groups = groupBooks(kjv);
  assert.equal(groups.ot.length, 39);
  assert.equal(groups.nt.length, 27);
  assert.ok(groups.apocrypha.some((b) => b.id === "wis"));
  assert.ok(kjv.some((b) => b.id === "s3y"));
  assert.ok(!web.some((b) => b.id === "s3y"));
  assert.ok(web.some((b) => b.id === "3ma"));
});

test("resolvePlace falls back and clamps chapter when switching translations", () => {
  const kjv = loadManifest("kjv");
  const web = loadManifest("web");
  const psalms = resolvePlace(kjv, "psa", 150);
  assert.equal(psalms.book.id, "psa");
  assert.equal(psalms.chapter, 150);
  assert.equal(resolvePlace(kjv, "psa", 999).chapter, 150);
  assert.equal(resolvePlace(kjv, "psa", 0).chapter, 1);
  assert.equal(resolvePlace(web, "s3y", 1).book.id, web[0]!.id);
  assert.equal(resolvePlace(kjv, "s3y", 1).book.id, "s3y");
});

test("adjacentChapter steps within a book and across the canon", () => {
  const kjv = loadManifest("kjv");
  assert.deepEqual(adjacentChapter(kjv, "gen", 1, 1), { book: "gen", chapter: 2 });
  assert.equal(adjacentChapter(kjv, "gen", 1, -1), null);
  const genesis = kjv.find((b) => b.id === "gen")!;
  assert.deepEqual(adjacentChapter(kjv, "gen", genesis.chapters, 1), { book: "exo", chapter: 1 });
  const revelation = kjv.find((b) => b.id === "rev")!;
  assert.equal(adjacentChapter(kjv, "rev", revelation.chapters, 1), null);
  const beforeRev = adjacentChapter(kjv, "rev", 1, -1);
  assert.ok(beforeRev);
  assert.notEqual(beforeRev.book, "rev");
  assert.equal(adjacentChapter(kjv, "nope", 1, 1), null);
});

test("WEB verse text drops the repeated chapter and verse marks", () => {
  const rom = JSON.parse(
    readFileSync(new URL("../../../public/bible/web/rom.json", import.meta.url), "utf8"),
  ) as Record<string, Record<string, string>>;
  const heb = JSON.parse(
    readFileSync(new URL("../../../public/bible/web/heb.json", import.meta.url), "utf8"),
  ) as Record<string, Record<string, string>>;
  const es = JSON.parse(
    readFileSync(new URL("../../../public/bible/web/1es.json", import.meta.url), "utf8"),
  ) as Record<string, Record<string, string>>;
  const co = JSON.parse(
    readFileSync(new URL("../../../public/bible/web/1co.json", import.meta.url), "utf8"),
  ) as Record<string, Record<string, string>>;
  const rom43 = cleanVerseText(4, 3, rom["4"]!["3"]!);
  assert.match(rom43, /accounted to him for righteousness\.”$/);
  assert.doesNotMatch(rom43, /4:3/);
  const heb15 = cleanVerseText(1, 5, heb["1"]!["5"]!);
  assert.match(heb15, /and again/);
  assert.doesNotMatch(heb15, /1:5/);
  const heb16 = cleanVerseText(1, 6, heb["1"]!["6"]!);
  assert.doesNotMatch(heb16, /1:6|LXX/);
  assert.equal(cleanVerseText(1, 1, es["1"]!["1"]!).startsWith("Josias held the Passover"), true);
  assert.equal(cleanVerseText(2, 1, es["2"]!["1"]!).startsWith("In the first year of King Cyrus"), true);
  const co513 = cleanVerseText(5, 13, co["5"]!["13"]!);
  assert.doesNotMatch(co513, /5:13/);
  assert.doesNotMatch(co513, /;/);
  assert.match(co513, /amongst yourselves\.”$/);
});

test("no verse leaves a space before its punctuation", () => {
  // The KJV file keeps a space where a marked-up LORD or GOD ended, 2,800 times over:
  // "Prepare ye the way of the LORD , make straight". It read wrongly, and the
  // one-word reader flashed the comma as a word of its own.
  const isa = JSON.parse(
    readFileSync(fileURLToPath(new URL("../../../public/bible/kjv/isa.json", import.meta.url)), "utf8"),
  ) as Record<string, Record<string, string>>;
  assert.equal(
    cleanVerseText(40, 3, isa["40"]!["3"]!),
    "The voice of him that crieth in the wilderness, Prepare ye the way of the LORD, make straight in the desert a highway for our God.",
  );

  for (const translation of ["kjv", "web"]) {
    const dir = fileURLToPath(new URL(`../../../public/bible/${translation}/`, import.meta.url));
    for (const file of readdirSync(dir)) {
      if (file === "manifest.json" || !file.endsWith(".json")) continue;
      const chapters = JSON.parse(readFileSync(`${dir}${file}`, "utf8")) as Record<string, Record<string, string>>;
      for (const [chapter, verses] of Object.entries(chapters)) {
        for (const [verse, text] of Object.entries(verses)) {
          const cleaned = cleanVerseText(Number(chapter), Number(verse), text);
          assert.doesNotMatch(cleaned, /\s[,;:.?!]/, `${translation} ${file} ${chapter}:${verse}: ${cleaned}`);
          // Four WEB verses end in the stump of a cross-reference: "it was calm. 8:24 See".
          assert.doesNotMatch(cleaned, /\bSee$/, `${translation} ${file} ${chapter}:${verse}: ${cleaned}`);
        }
      }
    }
  }
});
