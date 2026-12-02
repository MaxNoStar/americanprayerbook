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

test("the Benedicite ends as the American book has it", async () => {
  // 1928 drops "O Ananias, Azarias, and Misael" and closes with its own doxology, which
  // is why no Gloria Patri follows it.
  assert.equal(BENEDICITE.length, 32);
  assert.doesNotMatch(BENEDICITE.join(" "), /Ananias/);
  assert.equal(
    BENEDICITE.at(-1),
    "LET us bless the Father, and the Son, and the Holy Ghost: * praise him, and magnify him for ever.",
  );
});

test("the Easter and Thanksgiving canticles read as the Prayer Book prints them", async () => {
  const { PASCHA_NOSTRUM, THANKSGIVING_CANTICLE } = await import("../../data/liturgy.ts");
  assert.match(PASCHA_NOSTRUM[1]!, /^Not with old leaven, neither with the leaven of malice/);
  assert.equal(THANKSGIVING_CANTICLE.length, 9);
  assert.match(THANKSGIVING_CANTICLE[0]!, /^O PRAISE the LORD, for it is a good thing to sing praises/);
  assert.match(THANKSGIVING_CANTICLE[8]!, /filleth thee with the flour of wheat\.$/);
});

test("two Collects read the Prayer Book's word", async () => {
  const { COLLECTS } = await import("../../data/collects.ts");
  assert.match(COLLECTS.john!.text, /illumined by the doctrine of thy blessed Apostle/);
  assert.match(COLLECTS.transfiguration!.text, /in raiment white and glistering;/);
});

test("a lay reader says the Collect for pardon and O Lord, hear our prayer", async () => {
  const { COLLECTS } = await import("../../data/collects.ts");
  const L = await import("../../data/liturgy.ts");
  // The Collect for the Twenty-first Sunday after Trinity, word for word.
  assert.equal(L.LAY_COLLECT, COLLECTS["trinity-21"]!.text);
  assert.match(L.LAY_COLLECT, /^GRANT, we beseech thee, merciful Lord, to thy faithful people pardon and peace/);
  // It asks for pardon; it does not pronounce it.
  assert.doesNotMatch(L.LAY_COLLECT, /absol|remission/i);
  assert.deepEqual(L.SALUTATION, { min: "The Lord be with you.", ans: "And with thy spirit." });
  assert.deepEqual(L.LAY_SALUTATION, { min: "O Lord, hear our prayer.", ans: "And let our cry come unto thee." });
});
