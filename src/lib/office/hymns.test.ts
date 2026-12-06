import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { devotionalOn } from "../../data/sanctorale.ts";
import { eveOf, liturgicalDay } from "./calendar.ts";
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

test("the 1916 hymnal appoints a hymn for the feast, the Blessed Virgin, the archangels, or the season", () => {
  assert.equal(hymns.length, 563);
  const christmas = on("2026-12-25", "mp");
  assert.equal(christmas.section, "Christmas");
  const stephen = on("2026-12-26", "mp");
  assert.equal(stephen.section, "St. Stephen");
  // A red-letter day keeps its own hymns when a memorial falls on it.
  const paul = on("2026-01-25", "mp", { name: "Gregory the Theologian", memorial: "Saint Gregory the Theologian" });
  assert.equal(paul.section, "Conversion of St. Paul");

  const mary = on("2026-08-15", "ep", {
    name: "The Falling Asleep of the Blessed Virgin Mary",
    memorial: "Saint Mary the Virgin",
  });
  assert.equal(mary.section, "The Annunciation");
  const conception = { name: "The Conception of the Blessed Virgin Mary", memorial: "Saint Mary the Virgin" };
  assert.equal(on("2026-12-08", "mp", conception).section, "The Annunciation");
  const uriel = on("2026-07-28", "mp", { name: "Uriel the Archangel", memorial: "Saint Uriel the Archangel" });
  assert.equal(uriel.section, "St. Michael and All Angels");
  const gabriel = { name: "Gabriel the Archangel", memorial: "Saint Gabriel the Archangel" };
  assert.equal(on("2026-03-24", "mp", gabriel).section, "St. Michael and All Angels");

  // Any other memorial keeps the season's hymns, as its collect follows the Collect of the Day.
  const nicholas = { name: "Nicholas, Bishop", memorial: "Saint Nicholas" };
  assert.equal(on("2026-12-06", "mp", nicholas).section, "Advent");
  assert.equal(on("2026-12-06", "ep", nicholas).section, "Advent");
  const patrick = { name: "Patrick, Bishop", memorial: "Saint Patrick" };
  assert.equal(on("2027-03-17", "mp", patrick).section, "Ash Wednesday and Lent");
  const lucian = on("2026-01-08", "mp", { name: "Lucian, Priest and Martyr", memorial: "Saint Lucian" });
  assert.equal(lucian.section, "Epiphany");
  const baptist = {
    name: "The Beheading of St. John Baptist",
    memorial: "Saint John Baptist",
  };
  assert.ok(["Morning", "Through the Week"].includes(on("2026-08-29", "mp", baptist).section));
  assert.equal(on("2026-08-29", "ep", baptist).section, "Evening");
  // Saint Anne's name mentions the Blessed Virgin; her day is her own, and keeps the season's.
  const anne = { name: "Anne, Mother of the Blessed Virgin Mary", memorial: "Saint Anne" };
  assert.ok(["Morning", "Through the Week"].includes(on("2027-07-26", "mp", anne).section));
  assert.equal(on("2027-07-26", "ep", anne).section, "Evening");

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

function sectionAt(iso: string, office: "mp" | "ep") {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y!, m! - 1, d);
  const eve = office === "ep" ? eveOf(date) : null;
  return appointedHymn(hymns, date, office, liturgicalDay(date), null, eve)?.section;
}

test("the Friday and Saturday after Ascension Day sing of the Ascension", () => {
  // Ascension Day 2027 is 6 May; its Collect serves until the Sunday after.
  assert.equal(sectionAt("2027-05-07", "mp"), "Ascension Day");
  assert.equal(sectionAt("2027-05-08", "mp"), "Ascension Day");
  assert.equal(sectionAt("2027-05-04", "mp"), "Easter Day");
});

test("Evening Prayer on the eve of a greater Feast sings the Feast's hymns", () => {
  assert.equal(sectionAt("2026-12-24", "ep"), "Christmas");
  assert.equal(sectionAt("2026-12-24", "mp"), "Advent");
  assert.equal(sectionAt("2026-11-28", "ep"), "Advent");
  assert.equal(sectionAt("2027-03-27", "ep"), "Easter Day");
  assert.equal(sectionAt("2027-03-27", "mp"), "Easter Even");
  assert.equal(sectionAt("2027-05-22", "ep"), "Trinity Sunday");
  assert.equal(sectionAt("2027-02-01", "ep"), "The Presentation of Christ, or Purification of St. Mary");
  // An ordinary Saturday keeps the Evening hymns.
  assert.equal(sectionAt("2026-07-11", "ep"), "Evening");
});

test("Morning and Evening Prayer never have the same hymn on one day", () => {
  // Every date of twelve years, with the devotional kalendar off and on.
  for (let d = new Date(2024, 0, 1); d.getFullYear() < 2036; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    const day = liturgicalDay(d);
    for (const devotion of [null, devotionalOn(d.getMonth() + 1, d.getDate())]) {
      const mp = appointedHymn(hymns, d, "mp", day, devotion);
      const ep = appointedHymn(hymns, d, "ep", day, devotion, eveOf(d));
      const when = `${d.toDateString()} ${devotion?.name ?? ""}`;
      assert.ok(mp && ep, when);
      assert.notEqual(ep.n, mp.n, when);
      assert.notEqual(ep.title, mp.title, when);
      assert.ok(ep.verses.length <= 9 && mp.verses.length <= 9, when);
    }
  }
});

test("where a section has the one hymn, Evening Prayer turns to a companion", () => {
  // Friday: its hymn in the morning, an Evening hymn at night.
  assert.equal(sectionAt("2026-07-10", "mp"), "Friday");
  assert.equal(sectionAt("2026-07-10", "ep"), "Evening");
  // A saint's day: the saint's hymn, then one for All Saints.
  assert.equal(sectionAt("2026-06-29", "mp"), "St. Peter");
  assert.equal(sectionAt("2026-06-29", "ep"), "All Saints");
  // In Christmastide, and from Septuagesima, the season's: some All Saints' hymns say Alleluia.
  assert.equal(sectionAt("2026-12-26", "mp"), "St. Stephen");
  assert.equal(sectionAt("2026-12-26", "ep"), "Christmas");
  assert.equal(sectionAt("2026-02-24", "mp"), "St. Matthias");
  assert.equal(sectionAt("2026-02-24", "ep"), "Ash Wednesday and Lent");
  // A section with two keeps the Feast at both offices.
  assert.equal(sectionAt("2026-12-21", "mp"), "St. Thomas");
  assert.equal(sectionAt("2026-12-21", "ep"), "St. Thomas");
});

test("Advent's hymns differ at morning and evening, and go round the section", () => {
  // The evening once stood 17 places on, and Advent has 17 hymns short enough for the office.
  const seen = new Set<string>();
  for (let date = 1; date <= 19; date++) {
    for (const office of ["mp", "ep"] as const) seen.add(on(`2026-12-${String(date).padStart(2, "0")}`, office).n);
  }
  assert.notEqual(on("2026-12-02", "mp").n, on("2026-12-02", "ep").n);
  // Advent Sunday's hymn at night is not the next morning's.
  assert.notEqual(on("2026-11-29", "ep").n, on("2026-11-30", "mp").n);
  assert.ok(seen.size >= 15, `${seen.size} hymns`);
});
