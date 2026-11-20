import assert from "node:assert/strict";
import { test } from "node:test";
import { sentencesFor } from "../../data/liturgy.ts";
import { liturgicalDay, easterSunday, thanksgivingThursday } from "./calendar.ts";
import { isEasterDay, sentenceOccasion, veniteAntiphon, mayOmitVenite } from "./seasonal.ts";

function day(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return liturgicalDay(new Date(y!, m! - 1, d));
}

test("Easter 2026 is 5 April", () => {
  const e = easterSunday(2026);
  assert.equal(e.getFullYear(), 2026);
  assert.equal(e.getMonth(), 3);
  assert.equal(e.getDate(), 5);
});

test("opening sentences follow the 1928 seasonal headings", () => {
  assert.equal(sentenceOccasion(day("2025-12-21")), "advent");
  assert.equal(sentenceOccasion(day("2025-12-25")), "christmas");
  assert.equal(sentenceOccasion(day("2026-01-06")), "epiphany");
  assert.equal(sentenceOccasion(day("2026-02-18")), "lent"); // Ash Wednesday 2026
  assert.equal(sentenceOccasion(day("2026-04-03")), "good-friday");
  assert.equal(sentenceOccasion(day("2026-04-05")), "easter");
  assert.equal(sentenceOccasion(day("2026-05-14")), "ascension");
  assert.equal(sentenceOccasion(day("2026-05-24")), "whitsun");
  assert.equal(sentenceOccasion(day("2026-05-31")), "trinity");
  assert.equal(sentenceOccasion(day("2026-06-01")), "any");
  assert.equal(sentenceOccasion(day("2026-11-26")), "thanksgiving");
});

test("Trinity sentence is Sunday only; weekdays use the general set", () => {
  const sun = sentencesFor("mp", sentenceOccasion(day("2026-05-31")));
  assert.equal(sun.length, 1);
  assert.match(sun[0]!.text, /Holy, holy, holy/);
  const mon = sentencesFor("mp", sentenceOccasion(day("2026-06-01")));
  assert.ok(mon.length > 1);
  assert.ok(mon.every((s) => s.season === "any"));
});

test("Morning and Evening have different Advent sentences", () => {
  const mp = sentencesFor("mp", "advent");
  const ep = sentencesFor("ep", "advent");
  assert.match(mp[0]!.text, /Repent ye/);
  assert.match(ep[0]!.text, /Watch ye/);
});

test("Venite antiphons follow the 1928 occasions", () => {
  const adventSun = veniteAntiphon(day("2025-12-21"));
  assert.equal(adventSun?.id, "advent");
  assert.match(adventSun!.text, /King and Saviour/);

  // St. Thomas fell on the Fourth Sunday in Advent in 2025 and was kept on the Monday.
  assert.equal(veniteAntiphon(day("2025-12-22"))?.id, "saints");
  const adventWeekday = veniteAntiphon(day("2025-12-23"));
  assert.equal(adventWeekday, null);

  assert.equal(veniteAntiphon(day("2025-12-25"))?.id, "christmas");
  assert.equal(veniteAntiphon(day("2026-01-01"))?.id, "christmas");
  assert.equal(veniteAntiphon(day("2026-01-06"))?.id, "epiphany");
  assert.equal(veniteAntiphon(day("2026-01-13"))?.id, "epiphany");
  assert.equal(veniteAntiphon(day("2026-01-14")), null);
  assert.equal(veniteAntiphon(day("2026-08-06"))?.id, "epiphany");

  assert.equal(isEasterDay(day("2026-04-05")), true);
  assert.equal(veniteAntiphon(day("2026-04-05")), null);
  assert.equal(veniteAntiphon(day("2026-04-06"))?.id, "easter");
  assert.equal(veniteAntiphon(day("2026-05-14"))?.id, "ascension");
  assert.equal(veniteAntiphon(day("2026-05-24"))?.id, "whitsun");
  assert.equal(veniteAntiphon(day("2026-05-31"))?.id, "trinity");
  assert.equal(veniteAntiphon(day("2026-06-01")), null);
  assert.equal(veniteAntiphon(day("2026-02-02"))?.id, "incarnation");
  assert.equal(veniteAntiphon(day("2026-11-01"))?.id, "saints");
});

test("Ash Wednesday and Good Friday may omit the Venite", () => {
  assert.equal(mayOmitVenite(day("2026-02-18")), true);
  assert.equal(mayOmitVenite(day("2026-04-03")), true);
  assert.equal(mayOmitVenite(day("2026-04-05")), false);
});

test("Thanksgiving Day is the fourth Thursday of November", () => {
  const d = thanksgivingThursday(2026);
  assert.equal(d.getDay(), 4);
  assert.equal(d.getDate(), 26);
  assert.equal(day("2026-11-26").collectId, "thanksgiving");
});
