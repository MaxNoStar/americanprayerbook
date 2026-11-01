import assert from "node:assert/strict";
import { test } from "node:test";
import { LITANY_ARISE } from "../../data/litany.ts";
import {
  BENEDIC_ANIMA_MEA,
  BONUM_EST,
  CANTATE,
  DEUS_MISEREATUR,
  MAGNIFICAT,
  NUNC_DIMITTIS,
  PRAYER_PRESIDENT_EP,
} from "../../data/liturgy.ts";

test("Evening Prayer first-lesson canticles include Magnificat, Cantate, and Bonum est", () => {
  assert.match(MAGNIFICAT[0]!, /My soul doth magnify the Lord/i);
  assert.match(CANTATE[0]!, /O SING unto the LORD a new song/i);
  assert.equal(BONUM_EST.length, 4);
  assert.match(BONUM_EST[0]!, /IT is a good thing to give thanks unto the LORD/i);
  assert.match(BONUM_EST[3]!, /operations of thy hands/i);
});

test("Evening Prayer second-lesson canticles include Nunc dimittis, Deus misereatur, and Benedic anima mea", () => {
  assert.match(NUNC_DIMITTIS[0]!, /lettest thou thy servant depart in peace/i);
  assert.match(DEUS_MISEREATUR[0]!, /GOD be merciful unto us/i);
  assert.equal(BENEDIC_ANIMA_MEA.length, 7);
  assert.match(BENEDIC_ANIMA_MEA[0]!, /PRAISE the LORD, O my soul/i);
  assert.match(BENEDIC_ANIMA_MEA[6]!, /praise thou the LORD, O my soul/i);
});

test("Evening Prayer has the single 1928 prayer for civil authority", () => {
  assert.match(PRAYER_PRESIDENT_EP, /whose kingdom is everlasting and power infinite/i);
  assert.match(PRAYER_PRESIDENT_EP, /THE PRESIDENT OF THE UNITED STATES/);
  assert.match(PRAYER_PRESIDENT_EP, /The Governor of this State/);
  assert.doesNotMatch(PRAYER_PRESIDENT_EP, /high and mighty Ruler/);
  assert.doesNotMatch(PRAYER_PRESIDENT_EP, /O LORD our Governor/);
});

test("Litany says O Lord, arise for thy Name’s sake once, then for thine honour as the answer", () => {
  const namesake = LITANY_ARISE.filter((p) => /for thy Name’s sake/.test(p.v) || /for thy Name’s sake/.test(p.r ?? ""));
  assert.equal(namesake.length, 1);
  assert.equal(namesake[0]!.r, undefined);
  assert.match(LITANY_ARISE[1]!.r ?? "", /for thine honour/);
});
