import assert from "node:assert/strict";
import { test } from "node:test";
import { officeFor, officeNow, resumeTarget, todayIso, type OfficeTime } from "./today.ts";

// Run under TZ=America/New_York, as the test script does.
const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m - 1, d, h, min);

test("the office of the hour keeps the evening's office until three in the morning", () => {
  assert.deepEqual(officeNow(at(2026, 12, 6, 23, 58)), { date: "2026-12-06", office: "ep" });
  assert.deepEqual(officeNow(at(2026, 12, 7, 0, 30)), { date: "2026-12-06", office: "ep" });
  assert.deepEqual(officeNow(at(2026, 12, 7, 2, 59)), { date: "2026-12-06", office: "ep" });
  assert.deepEqual(officeNow(at(2026, 12, 7, 3, 0)), { date: "2026-12-07", office: "mp" });
  assert.deepEqual(officeNow(at(2026, 12, 7, 15, 59)), { date: "2026-12-07", office: "mp" });
  assert.deepEqual(officeNow(at(2026, 12, 7, 16, 0)), { date: "2026-12-07", office: "ep" });
  // Across a month and a year.
  assert.deepEqual(officeNow(at(2027, 1, 1, 1, 0)), { date: "2026-12-31", office: "ep" });
  assert.equal(todayIso(at(2027, 3, 1, 2, 0)), "2027-02-28");
});

test("the office of the hour holds across the clocks changing", () => {
  // Spring forward, 14 March 2027: two o'clock does not happen.
  assert.deepEqual(officeNow(at(2027, 3, 14, 1, 59)), { date: "2027-03-13", office: "ep" });
  assert.deepEqual(officeNow(new Date(at(2027, 3, 14, 1, 59).getTime() + 60_000)), {
    date: "2027-03-14",
    office: "mp",
  });
  // Fall back, 1 November 2026: one o'clock happens twice, both still the evening's.
  const firstOne = at(2026, 11, 1, 1, 30);
  assert.deepEqual(officeNow(firstOne), { date: "2026-10-31", office: "ep" });
  assert.deepEqual(officeNow(new Date(firstOne.getTime() + 3_600_000)), { date: "2026-10-31", office: "ep" });
  assert.deepEqual(officeNow(at(2026, 11, 1, 3, 0)), { date: "2026-11-01", office: "mp" });
});

test("a date given without an office takes the office of the hour on its own day", () => {
  assert.equal(officeFor("2026-12-06", at(2026, 12, 7, 1, 0)), "ep");
  assert.equal(officeFor("2026-12-07", at(2026, 12, 7, 1, 0)), "mp");
  assert.equal(officeFor("2026-12-01", at(2026, 12, 7, 17, 0)), "ep");
  assert.equal(officeFor("2026-12-07", at(2026, 12, 7, 9, 0)), "mp");
});

test("an open office stays put unless the reader comes back after an hour away", () => {
  const evening: OfficeTime = { date: "2026-12-06", office: "ep" };
  const opened = at(2026, 12, 6, 23, 0);
  const back = (from: Date, to: Date, shown = evening, shownAt = opened) =>
    resumeTarget(shown, { shownAt, awaySince: from }, to);

  // Away five minutes across midnight: nothing moves.
  assert.equal(back(at(2026, 12, 6, 23, 58), at(2026, 12, 7, 0, 3)), null);
  // Away overnight: the morning's office.
  assert.deepEqual(back(at(2026, 12, 6, 23, 30), at(2026, 12, 7, 7, 0)), { date: "2026-12-07", office: "mp" });
  // Away two hours, back at one in the morning: still the evening's office.
  assert.equal(back(at(2026, 12, 6, 23, 0), at(2026, 12, 7, 1, 0)), null);
  // Away an hour across four in the afternoon: Evening Prayer.
  const morning: OfficeTime = { date: "2026-12-07", office: "mp" };
  assert.deepEqual(back(at(2026, 12, 7, 15, 30), at(2026, 12, 7, 16, 45), morning, at(2026, 12, 7, 9, 0)), {
    date: "2026-12-07",
    office: "ep",
  });
  // Open all night on a screen that never slept, then left at half past three: the
  // page was opened on the office of the hour, so it still moves on in the morning.
  assert.deepEqual(back(at(2026, 12, 7, 3, 30), at(2026, 12, 7, 8, 0)), { date: "2026-12-07", office: "mp" });

  // A day chosen on purpose stays, however long the reader is away.
  const chosen: OfficeTime = { date: "2026-12-03", office: "mp" };
  assert.equal(back(at(2026, 12, 6, 10, 0), at(2026, 12, 7, 10, 0), chosen, at(2026, 12, 6, 9, 0)), null);
  // So does Evening Prayer read in the morning.
  const early: OfficeTime = { date: "2026-12-06", office: "ep" };
  assert.equal(back(at(2026, 12, 6, 10, 0), at(2026, 12, 6, 12, 0), early, at(2026, 12, 6, 9, 0)), null);
});
