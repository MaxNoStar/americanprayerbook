import assert from "node:assert/strict";
import { test } from "node:test";
import { ARTICLES } from "../../data/articles.ts";
import {
  HAIL_MARY,
  HAIL_MARY_TRENT,
  HAIL_HOLY_QUEEN,
  JESUS_PRAYER,
  MYSTERY_SETS,
  ROSARY_COLLECT,
  SIGN_OF_THE_CROSS,
  activeLandmarkId,
  anglicanSteps,
  fiveDecadeLandmarks,
  fiveDecadeSteps,
  pachomiusLandmarks,
  pachomiusSteps,
  trentMysteries,
  trentSteps,
} from "../../data/rosary.ts";

test("1928 Articles of Religion are thirty-nine, with the American omission of XXI", () => {
  assert.equal(ARTICLES.length, 39);
  assert.equal(ARTICLES[0]!.n, 1);
  assert.equal(ARTICLES[38]!.n, 39);
  const xxi = ARTICLES[20]!;
  assert.equal(xxi.n, 21);
  assert.equal(xxi.paragraphs.length, 0);
  assert.match(xxi.note ?? "", /omitted/i);
  assert.match(ARTICLES[35]!.paragraphs[0]!, /1792/);
  assert.match(ARTICLES[36]!.paragraphs[0]!, /Civil Magistrate/);
});

test("pre-Trent Hail Mary ends at the Holy Name, with Amen", () => {
  assert.match(HAIL_MARY, /blessed is the fruit of thy womb, Jesus Christ\. Amen\.$/);
  assert.doesNotMatch(HAIL_MARY, /Holy Mary/);
});

test("Glorious mysteries end with the Communion of Saints and the new creation", () => {
  const g = MYSTERY_SETS.glorious.mysteries;
  assert.equal(g.length, 5);
  assert.match(g[3]!.title, /Communion of Saints/);
  assert.match(g[4]!.title, /New Heaven and the New Earth/);
});

test("five-decade rosary closes with the collect and the Sign of the Cross", () => {
  const steps = fiveDecadeSteps("glorious");
  assert.equal(steps.length, 7 + 5 * 12 + 2);
  assert.equal(steps[0]!.prayer, SIGN_OF_THE_CROSS);
  const last = steps[steps.length - 1]!;
  const collect = steps[steps.length - 2]!;
  assert.equal(collect.prayer, ROSARY_COLLECT);
  assert.equal(last.prayer, SIGN_OF_THE_CROSS);
  const hails = steps.filter((s) => s.label === "Hail Mary");
  assert.equal(hails.length, 3 + 50);
  assert.ok(hails.every((s) => s.prayer === HAIL_MARY));
});

test("Anglican rosary has four weeks of seven around the Trisagion", () => {
  const steps = anglicanSteps();
  const weeks = steps.filter((s) => s.bead === "week");
  const cruciforms = steps.filter((s) => s.bead === "cruciform");
  assert.equal(weeks.length, 28);
  assert.equal(cruciforms.length, 4);
  assert.ok(cruciforms.every((s) => /Holy God/.test(s.prayer)));
  assert.ok(weeks.every((s) => /Lord Jesus Christ/.test(s.prayer)));
  assert.equal(steps[steps.length - 1]!.prayer, SIGN_OF_THE_CROSS);
});

test("five-decade landmarks jump to the opening, each mystery, and the collect", () => {
  const steps = fiveDecadeSteps("glorious");
  const marks = fiveDecadeLandmarks("glorious");
  assert.equal(marks.length, 7);
  assert.equal(marks[0]!.index, 0);
  assert.equal(steps[marks[1]!.index]!.id, "d1-of");
  assert.match(marks[4]!.label, /Communion of Saints/);
  assert.match(marks[5]!.label, /New Heaven and the New Earth/);
  assert.equal(steps[marks[6]!.index]!.prayer, ROSARY_COLLECT);
  assert.equal(activeLandmarkId(0, marks), "opening");
  assert.equal(activeLandmarkId(marks[4]!.index, marks), "d4");
  assert.equal(activeLandmarkId(steps.length - 1, marks), "collect");
});

test("five-decade Our Father omits the doxology; Luminous mysteries are available", () => {
  const steps = fiveDecadeSteps("luminous");
  const ours = steps.filter((s) => s.label === "The Lord’s Prayer");
  assert.equal(ours.length, 6);
  assert.ok(ours.every((s) => /deliver us from evil\. Amen\.$/.test(s.prayer)));
  assert.ok(ours.every((s) => !/For thine is the kingdom/.test(s.prayer)));
  const lum = MYSTERY_SETS.luminous.mysteries;
  assert.equal(lum.length, 5);
  assert.match(lum[0]!.title, /Baptism/);
  assert.match(lum[1]!.title, /Cana/);
  assert.match(lum[2]!.title, /Kingdom/);
  assert.match(lum[3]!.title, /Transfiguration/);
  assert.match(lum[4]!.title, /Eucharist/);
  assert.match(steps[steps.findIndex((s) => s.id === "d1-of")]!.mystery?.title ?? "", /Baptism/);
});

test("Trent rosary uses the full Hail Mary, the Assumption and Coronation, and Hail, holy Queen", () => {
  const steps = trentSteps("glorious");
  const hails = steps.filter((s) => s.label === "Hail Mary");
  assert.equal(hails.length, 3 + 50);
  assert.ok(hails.every((s) => s.prayer === HAIL_MARY_TRENT));
  assert.match(HAIL_MARY_TRENT, /Holy Mary, Mother of God/);
  assert.match(HAIL_MARY_TRENT, /Amen\.$/);
  const ours = steps.filter((s) => s.label === "The Lord’s Prayer");
  assert.ok(ours.every((s) => !/For thine is the kingdom/.test(s.prayer)));
  const mysteries = trentMysteries("glorious");
  assert.match(mysteries[3]!.title, /Assumption/);
  assert.match(mysteries[4]!.title, /Coronation/);
  assert.doesNotMatch(mysteries.map((m) => m.title).join(" "), /Luminous|Communion of Saints/);
  const queen = steps.find((s) => s.id === "hail-holy-queen");
  assert.equal(queen?.prayer, HAIL_HOLY_QUEEN);
  assert.match(queen?.response ?? "", /Pray for us, O holy Mother of God/);
  const collect = steps.find((s) => s.id === "collect");
  assert.equal(collect?.prayer, ROSARY_COLLECT);
  assert.ok(steps.findIndex((s) => s.id === "hail-holy-queen") < steps.findIndex((s) => s.id === "collect"));
  const michael = steps.findIndex((s) => s.id === "st-michael");
  assert.ok(michael > steps.findIndex((s) => s.id === "collect"));
  assert.ok(michael < steps.findIndex((s) => s.id === "sign-close"));
  assert.match(steps[michael]!.prayer, /Michael the Archangel/);
  assert.equal(steps[steps.length - 1]!.prayer, SIGN_OF_THE_CROSS);
  const fatima = steps.filter((s) => s.id.endsWith("-fatima"));
  assert.equal(fatima.length, 5);
  assert.ok(fatima.every((s) => /O my Jesus/.test(s.prayer) && /fires of hell/.test(s.prayer)));
  for (let n = 1; n <= 5; n++) {
    const gb = steps.findIndex((s) => s.id === `d${n}-gb`);
    assert.equal(steps[gb + 1]?.id, `d${n}-fatima`);
  }
  assert.equal(steps.findIndex((s) => s.id === "d5-fatima") + 1, steps.findIndex((s) => s.id === "hail-holy-queen"));
  assert.equal(fiveDecadeSteps("glorious").some((s) => s.id.includes("fatima")), false);
  assert.equal(trentSteps("joyful")[steps.findIndex((s) => s.id === "d5-of")]?.mystery?.title, "The Finding in the Temple");
});

test("Trent rosary may be said with the Luminous mysteries", () => {
  const steps = trentSteps("luminous");
  assert.match(steps.find((s) => s.id === "d1-of")?.mystery?.title ?? "", /Baptism/);
  assert.match(steps.find((s) => s.id === "d5-of")?.mystery?.title ?? "", /Eucharist/);
  const hails = steps.filter((s) => s.label === "Hail Mary");
  assert.equal(hails.length, 53);
  assert.ok(hails.every((s) => s.prayer === HAIL_MARY_TRENT));
  assert.equal(steps.find((s) => s.id === "hail-holy-queen")?.prayer, HAIL_HOLY_QUEEN);
});

test("the rule of Saint Pachomius is the Trisagion, the Lord’s Prayer, Psalm 50, the Creed, and one hundred Jesus Prayers", () => {
  const steps = pachomiusSteps();
  const jesus = steps.filter((s) => s.id.startsWith("p-jesus-"));
  assert.equal(jesus.length, 100);
  assert.ok(jesus.every((s) => s.prayer === "O Lord, Jesus Christ, Son of God, have mercy on me, a sinner."));
  const trisagion = steps.find((s) => s.id === "p-trisagion");
  assert.equal(trisagion?.prayer, "Holy God, Holy Mighty, Holy Immortal, have mercy on us.");
  assert.match(trisagion?.label ?? "", /3×/);
  assert.match(steps.find((s) => s.id === "p-kyrie-b")?.label ?? "", /12×/);
  assert.equal(steps.filter((s) => s.label.startsWith("Lord, have mercy")).length, 3);
  const glories = steps.filter((s) => s.label === "Glory be");
  assert.equal(glories.length, 4);
  assert.ok(glories.every((s) => /both now and ever, and unto the ages of ages/.test(s.prayer)));
  const psalm = steps.find((s) => s.id === "p-psalm");
  assert.equal(psalm?.label, "Psalm 50");
  assert.match(psalm?.prayer ?? "", /Have mercy on me, O God, according to Thy great mercy/);
  const creed = steps.find((s) => s.id === "p-creed")?.prayer ?? "";
  assert.match(creed, /I believe in one God/);
  assert.match(creed, /Who proceedeth from the Father;/);
  assert.doesNotMatch(creed, /proceedeth from the Father and the Son/);
  assert.match(creed, /age to come/);
  const our = steps.find((s) => s.id === "p-of");
  assert.match(our?.prayer ?? "", /forgive us our debts/);
  assert.match(our?.prayer ?? "", /deliver us from the evil one/);
  assert.doesNotMatch(our?.prayer ?? "", /For thine is the kingdom/);
  assert.match(steps.find((s) => s.id === "p-have-mercy-us")?.prayer ?? "", /have mercy on us/);
  assert.match(steps.find((s) => s.id === "p-meet")?.prayer ?? "", /Theotokos/);
  const marks = pachomiusLandmarks(steps);
  assert.equal(marks[0]?.id, "opening");
  assert.equal(steps[marks.find((m) => m.id === "p-psalm")!.index]?.label, "Psalm 50");
  assert.equal(steps[marks.find((m) => m.id === "p-jesus-50")!.index]?.hailIndex, 50);
  assert.match(steps[steps.length - 1]?.prayer ?? "", /Lover of mankind/);
  assert.equal(steps[0]?.prayer.startsWith("Through the prayers of our holy Fathers"), true);
});
