import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Hymn } from "../lib/office/hymns.ts";
import { PROPER_COLLECTS, properCollectOn, THEME_HYMNS } from "./proper-collects.ts";
import { devotionalOn } from "./sanctorale.ts";

const hymns = new Map(
  (JSON.parse(readFileSync(new URL("./hymnal1916.json", import.meta.url), "utf8")) as { hymns: Hymn[] }).hymns.map(
    (h) => [h.n, h],
  ),
);
const alleluia = (h: Hymn) => h.verses.some((v) => /alleluia/i.test(v));

test("every proper collect falls on a day of the devotional kalendar, once, and names its book", () => {
  const seen = new Set<number>();
  for (const c of PROPER_COLLECTS) {
    const where = `${c.month}-${c.day}`;
    assert.ok(devotionalOn(c.month, c.day), `${where} is not in the devotional kalendar`);
    assert.ok(!seen.has(c.month * 100 + c.day), `${where} twice`);
    seen.add(c.month * 100 + c.day);
    assert.equal(properCollectOn(c.month, c.day), c);
    assert.ok(c.source.trim().length > 10, `${where} has no source`);
    assert.ok(/\b1[5-9]\d\d\b/.test(c.source), `${where}: the source gives no year`);
    for (const year of c.source.match(/\b1[5-9]\d\d\b/g) ?? []) assert.ok(Number(year) < 1931, `${where}: ${year}`);
  }
});

test("every proper collect is printed as the book prints its collects", () => {
  for (const c of PROPER_COLLECTS) {
    const where = `${c.month}-${c.day}`;
    assert.match(c.text, /^(O )?[A-Z]{2,}[,\s]/, `${where} begins with its first word in capitals`);
    assert.ok(c.text.endsWith(" Amen."), `${where} ends with Amen`);
    assert.doesNotMatch(c.text, /\s{2,}|\n/, `${where} has stray spaces`);
    assert.doesNotMatch(c.text, /'/, `${where} has a straight apostrophe`);
    if (c.title !== undefined) assert.ok(c.title.trim().length > 0, where);
  }
});

test("every theme has hymns the office can read, in Lent as well", () => {
  for (const [theme, numbers] of Object.entries(THEME_HYMNS)) {
    assert.ok(numbers.length >= 3, theme);
    assert.deepEqual([...numbers].sort((a, b) => Number(a) - Number(b)), numbers, `${theme} in the order of the book`);
    for (const n of numbers) {
      const h = hymns.get(n);
      assert.ok(h, `${theme}: no hymn ${n}`);
      assert.ok(h.verses.length > 0 && h.verses.length <= 9, `${theme}: ${n} has ${h.verses.length} verses`);
    }
    const lenten = numbers.filter((n) => !alleluia(hymns.get(n)!));
    assert.ok(lenten.length >= 2, `${theme} has ${lenten.length} hymns without an Alleluia`);
  }
  for (const c of PROPER_COLLECTS) {
    for (const n of c.hymns ?? []) {
      const h = hymns.get(n);
      assert.ok(h && h.verses.length > 0 && h.verses.length <= 9, `${c.month}-${c.day}: hymn ${n}`);
    }
    if (c.hymns) assert.ok(c.hymns.filter((n) => !alleluia(hymns.get(n)!)).length >= 2, `${c.month}-${c.day}`);
  }
});
