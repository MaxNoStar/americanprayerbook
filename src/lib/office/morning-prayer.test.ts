import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BENEDICTUS_ES,
  BENEDICITE,
  END_OFFICE_RUBRIC,
  GENERAL_THANKSGIVING,
  OMIT_LESSON_RUBRIC_EP,
  PASS_TO_VERSICLES_RUBRIC,
  PRAYER_ALL_CONDITIONS,
  PRAYER_PRESIDENT,
  PRAYER_PRESIDENT_GOVERNOR,
  prayerText,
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

test("the two prayers keep the 1928 bracketed clauses and their notes", () => {
  assert.equal(PRAYER_ALL_CONDITIONS.clause, "especially those for whom our prayers are desired;");
  assert.equal(PRAYER_ALL_CONDITIONS.note, "This may be said when any desire the prayers of the Congregation.");
  assert.match(PRAYER_ALL_CONDITIONS.before, /in mind, body, or estate;$/);
  assert.match(PRAYER_ALL_CONDITIONS.after, /^that it may please thee to comfort and relieve them/);
  assert.equal(
    GENERAL_THANKSGIVING.clause,
    "particularly to those who desire now to offer up their praises and thanksgivings for thy late mercies vouchsafed unto them.",
  );
  assert.equal(
    GENERAL_THANKSGIVING.note,
    "This may be said when any desire to return thanks for mercies vouchsafed to them.",
  );
  assert.match(GENERAL_THANKSGIVING.before, /to us, and to all men;$/);
  assert.match(GENERAL_THANKSGIVING.after, /^We bless thee for our creation/);
  assert.match(
    prayerText(GENERAL_THANKSGIVING),
    /to all men; \[particularly to those .* unto them\.\] We bless thee for our creation/,
  );
  assert.match(prayerText(PRAYER_ALL_CONDITIONS), /estate; \[especially those .* desired;\] that it may please thee/);
  // With a list kept, the lead and the list stand where the clause was, and end as it did.
  assert.equal(PRAYER_ALL_CONDITIONS.lead, "especially");
  assert.equal(GENERAL_THANKSGIVING.lead, "particularly for");
  for (const p of [PRAYER_ALL_CONDITIONS, GENERAL_THANKSGIVING]) {
    assert.ok(p.clause.startsWith(p.lead.split(" ")[0]!));
    assert.match(p.clause, /[;.]$/);
  }
});

test("the shorter office rubrics match the 1928 book", () => {
  assert.match(PASS_TO_VERSICLES_RUBRIC.mp, /^And Note, that when the Confession and Absolution are omitted,/);
  assert.match(PASS_TO_VERSICLES_RUBRIC.mp, /or, in the Litany, as there appointed\.$/);
  assert.match(PASS_TO_VERSICLES_RUBRIC.ep, /^And NOTE, that when the Confession and Absolution are omitted,/);
  assert.match(PASS_TO_VERSICLES_RUBRIC.ep, /and before the Versicles and Responses which follow\.$/);
  for (const r of Object.values(PASS_TO_VERSICLES_RUBRIC)) {
    assert.match(
      r,
      /pass to the Versicles, O Lord, open thou our lips, etc\., in which case the Lord’s Prayer shall be said with the other prayers, immediately after The Lord be with you, etc\., and before the Versicles and Responses which follow/,
    );
  }
  assert.equal(
    OMIT_LESSON_RUBRIC_EP,
    "But, NOTE, That the Minister, at his discretion, may omit one of the Lessons in Evening Prayer, the Lesson read being followed by one of the Evening Canticles.",
  );
  assert.match(END_OFFICE_RUBRIC.mp, /or with the Grace\.$/);
  assert.match(END_OFFICE_RUBRIC.ep, /^The Minister may here end the Evening Prayer/);
});
