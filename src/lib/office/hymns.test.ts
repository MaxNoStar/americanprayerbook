import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { liturgicalDay } from "./calendar.ts";
import { appointedHymn, type Hymn } from "./hymns.ts";

const file = JSON.parse(
  readFileSync(new URL("../../data/hymnal1916.json", import.meta.url), "utf8"),
) as { hymns: Hymn[] };

const hymns = file.hymns;

function on(iso: string, office: "mp" | "ep", devotion: { name: string; memorial: string } | null = null) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y!, m! - 1, d);
  const hymn = appointedHymn(hymns, date, office, liturgicalDay(date), devotion);
  // A hymn is always appointed: the fallback chain ends at the Morning section.
  assert.ok(hymn, `no hymn appointed for ${iso} ${office}`);
  return hymn;
}

test("the 1916 hymnal appoints a hymn for the feast, the saint, or the season", () => {
  assert.equal(hymns.length, 563);
  const christmas = on("2026-12-25", "mp");
  assert.equal(christmas.section, "Christmas");
  const stephen = on("2026-12-26", "ep");
  assert.equal(stephen.section, "St. Stephen");
  const paul = on("2026-01-25", "mp", { name: "Gregory the Theologian", memorial: "Saint Gregory the Theologian" });
  assert.equal(paul.section, "Conversion of St. Paul");

  const lucian = on("2026-01-08", "mp", { name: "Lucian, Priest and Martyr", memorial: "Saint Lucian" });
  assert.ok(lucian.section === "St. Stephen" || lucian.section === "All Saints");

  const mary = on("2026-08-15", "ep", {
    name: "The Falling Asleep of the Blessed Virgin Mary",
    memorial: "Saint Mary the Virgin",
  });
  assert.equal(mary.section, "The Annunciation");

  const patrick = on("2026-03-17", "mp", { name: "Patrick, Bishop", memorial: "Saint Patrick" });
  assert.equal(patrick.section, "All Saints");
  const baptist = on("2026-08-29", "ep", {
    name: "The Beheading of St. John Baptist",
    memorial: "Saint John Baptist",
  });
  assert.equal(baptist.section, "St. John Baptist");
  const uriel = on("2026-07-28", "mp", { name: "Uriel the Archangel", memorial: "Saint Uriel the Archangel" });
  assert.equal(uriel.section, "St. Michael and All Angels");

  const lent = on("2026-03-04", "mp");
  assert.equal(lent.section, "Ash Wednesday and Lent");
  const easter = on("2026-04-05", "ep");
  assert.equal(easter.section, "Easter Day");
  const advent = on("2026-11-29", "mp");
  assert.equal(advent.section, "Advent");

  const morning = on("2026-06-15", "mp");
  const evening = on("2026-06-15", "ep");
  assert.ok(morning.section === "Morning" || morning.section === "Through the Week");
  assert.equal(evening.section, "Evening");
  assert.notEqual(morning.n, evening.n);
  assert.equal(on("2026-06-15", "mp").n, morning.n);
  assert.ok(morning.verses.length <= 9);
  assert.ok(!morning.verses.some((v) => v.trim().toLowerCase() === "amen."));
});
