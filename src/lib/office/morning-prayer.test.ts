import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BENEDICTUS_ES,
  BENEDICITE,
  PRAYER_PRESIDENT,
  PRAYER_PRESIDENT_GOVERNOR,
  TE_DEUM,
} from "../../data/liturgy.ts";

test("Morning Prayer first-lesson canticles include Te Deum, Benedictus es, and Benedicite", () => {
  assert.match(TE_DEUM[0]!, /We praise thee, O God/i);
  assert.equal(BENEDICTUS_ES.length, 6);
  assert.match(BENEDICTUS_ES[0]!, /Blessed art thou, O Lord God of our fathers/i);
  assert.match(BENEDICTUS_ES[5]!, /firmament of heaven/i);
  assert.doesNotMatch(BENEDICTUS_ES.join(" "), /Father, Son, and Holy Spirit/);
  assert.match(BENEDICITE[0]!, /O ALL ye Works of the Lord/i);
});

test("both 1928 prayers for the President and civil authority are present", () => {
  assert.match(PRAYER_PRESIDENT, /high and mighty Ruler of the universe/);
  assert.match(PRAYER_PRESIDENT, /THE PRESIDENT OF THE UNITED STATES/);
  assert.match(PRAYER_PRESIDENT_GOVERNOR, /O LORD our Governor/);
  assert.notEqual(PRAYER_PRESIDENT, PRAYER_PRESIDENT_GOVERNOR);
});
