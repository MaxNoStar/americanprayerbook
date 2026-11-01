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
