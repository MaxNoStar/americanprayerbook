import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const psa = JSON.parse(
  readFileSync(new URL("../../../public/bible/bcp1928/psa.json", import.meta.url), "utf8"),
) as Record<string, Record<string, string>>;

test("1928 Prayer Book Psalter has 150 psalms in Coverdale", () => {
  for (let n = 1; n <= 150; n++) {
    const verses = psa[String(n)];
    assert.ok(verses, `missing Psalm ${n}`);
    assert.ok(Object.keys(verses).length > 0, `Psalm ${n} empty`);
  }
  assert.match(psa["1"]!["1"]!, /hath not walked in the counsel of the ungodly/i);
  assert.equal(Object.keys(psa["1"]!).length, 7);
  assert.match(psa["23"]!["1"]!, /therefore can I lack nothing/i);
  assert.match(psa["51"]!["1"]!, /after thy great goodness/i);
  assert.match(psa["100"]!["1"]!, /O BE joyful in the LORD, all ye lands/i);
  assert.equal(Object.keys(psa["119"]!).length, 176);
  assert.match(psa["119"]!["9"]!, /WHEREWITHAL shall a young man cleanse his way/i);
  assert.match(psa["150"]!["6"]!, /every thing that hath breath/i);
  assert.equal(psa["_titles"]!["23"], "Dominus regit me.");
});

test("the Psalter holds plain text: no markup left from the page it was taken from", () => {
  const titles = psa["_titles"]!;
  for (let n = 1; n <= 150; n++) {
    assert.ok(titles[String(n)], `Psalm ${n} has its Latin title`);
    for (const [verse, text] of Object.entries(psa[String(n)]!)) {
      assert.doesNotMatch(text, /&[#a-z0-9]+;/i, `Psalm ${n}:${verse} has an HTML entity`);
      assert.doesNotMatch(text, /\d/, `Psalm ${n}:${verse} has a stray number`);
    }
  }
  // These three carried their titles at the head of the first verse.
  assert.equal(titles["76"], "Notus in Judæa.");
  assert.equal(psa["76"]!["1"], "IN Judah is God known; * his Name is great in Israel.");
  assert.equal(titles["122"], "Lætatus sum.");
  assert.equal(titles["129"], "Sæpe expugnaverunt.");
  assert.equal(psa["11"]!["4"], "The LORD is in his holy temple; * the LORD’S seat is in heaven.");
});

test("three slips of the typist in the Psalter are mended", () => {
  assert.match(psa["29"]!["4"]!, /the voice of the LORD is a glorious voice\.$/);
  assert.match(psa["40"]!["10"]!, /^In the volume of the book it is written of me,/);
  assert.match(psa["50"]!["23"]!, /will I show the salvation of God\.$/);
});
