import assert from "node:assert/strict";
import { test } from "node:test";
import { CHECK_EVERY, checkDue, madeOn, readyWords, shouldOffer } from "./update-prompt.ts";

const HOUR = 60 * 60 * 1000;
const noon = new Date(2026, 11, 6, 12).getTime();

test("the book looks for a new version once a day", () => {
  assert.equal(CHECK_EVERY, 24 * HOUR);
  assert.equal(checkDue(null, noon), true, "never looked");
  assert.equal(checkDue(noon - 23 * HOUR, noon), false, "looked 23 hours ago");
  assert.equal(checkDue(noon - 24 * HOUR, noon), true, "looked a day ago");
  assert.equal(checkDue(noon - 9 * 24 * HOUR, noon), true, "looked nine days ago");
});

test("a clock put back, or a value that is not a time, does not stop the looking", () => {
  assert.equal(checkDue(noon + HOUR, noon), true);
  assert.equal(checkDue(Number.NaN, noon), true);
});

test("a version put off for later is not offered again, and the next one is", () => {
  assert.equal(shouldOffer("d0d0d0d0d0d0", null), true);
  assert.equal(shouldOffer("d0d0d0d0d0d0", "d0d0d0d0d0d0"), false);
  assert.equal(shouldOffer("e0e0e0e0e0e0", "d0d0d0d0d0d0"), true);
  assert.equal(shouldOffer(null, null), false, "an unknown build is not offered");
});

test("the notice says which version is waiting", () => {
  assert.equal(madeOn("2026-12-07"), "December 7, 2026");
  assert.equal(madeOn("unknown"), null);
  assert.equal(
    readyWords({ release: "1.0.11", date: "2026-12-07" }),
    "Version 1.0.11, of December 7, 2026, can be loaded now.",
  );
  assert.equal(readyWords({ release: "1.0.11", date: null }), "Version 1.0.11 can be loaded now.");
  assert.equal(readyWords({ release: null, date: "2026-12-07" }), "The version of December 7, 2026 can be loaded now.");
  assert.equal(readyWords(null), "The new version can be loaded now.");
});
