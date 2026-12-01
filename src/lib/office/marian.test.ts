import assert from "node:assert/strict";
import { test } from "node:test";
import { marianAnthem } from "../../data/marian.ts";
import { adventSunday, easterSunday } from "./calendar.ts";
import { addDays } from "../utils.ts";

test("the four Marian anthems follow the season, and the Triduum has none", () => {
  const y = 2026;
  const easter = easterSunday(y);
  const advent = adventSunday(y);
  const christmas = new Date(y, 11, 25);

  assert.equal(marianAnthem(advent)?.id, "alma-advent");
  assert.equal(marianAnthem(addDays(christmas, -1))?.id, "alma-advent");
  assert.match(marianAnthem(advent)?.versicle ?? "", /Angel of the Lord/);

  assert.equal(marianAnthem(christmas)?.id, "alma-christmas");
  assert.equal(marianAnthem(new Date(y, 0, 1))?.id, "alma-christmas");
  assert.equal(marianAnthem(new Date(y, 1, 2))?.id, "alma-christmas");
  assert.match(marianAnthem(new Date(y, 1, 2))?.versicle ?? "", /inviolate/);

  assert.equal(marianAnthem(new Date(y, 1, 3))?.id, "ave");
  assert.equal(marianAnthem(addDays(easter, -4))?.id, "ave");

  assert.equal(marianAnthem(addDays(easter, -3)), null);
  assert.equal(marianAnthem(addDays(easter, -2)), null);
  assert.equal(marianAnthem(addDays(easter, -1)), null);

  assert.equal(marianAnthem(easter)?.id, "regina");
  assert.equal(marianAnthem(addDays(easter, 55))?.id, "regina");
  assert.equal(marianAnthem(addDays(easter, 56))?.id, "salve");
  assert.equal(marianAnthem(addDays(advent, -1))?.id, "salve");
  assert.match(marianAnthem(addDays(easter, 56))?.text ?? "", /Hail, holy Queen/);
});

test("an anthem's season begins at the first Evensong of its opening day", () => {
  const y = 2026;
  const easter = easterSunday(y);
  const advent = adventSunday(y);
  const ep = (d: Date) => marianAnthem(d, "ep")?.id ?? null;
  const mp = (d: Date) => marianAnthem(d, "mp")?.id ?? null;

  // The eve of Advent Sunday: Salve in the morning, Alma at Evening Prayer.
  assert.equal(mp(addDays(advent, -1)), "salve");
  assert.equal(ep(addDays(advent, -1)), "alma-advent");
  // Christmas Eve: the Advent versicle in the morning, the Christmas one at Evening Prayer.
  assert.equal(mp(new Date(y, 11, 24)), "alma-advent");
  assert.equal(ep(new Date(y, 11, 24)), "alma-christmas");
  // The Purification keeps Alma through its Evening Prayer; Ave begins the next morning.
  assert.equal(ep(new Date(y, 1, 2)), "alma-christmas");
  assert.equal(mp(new Date(y, 1, 3)), "ave");
  // Wednesday in Holy Week keeps Ave at Evening Prayer; none from Maundy Thursday.
  assert.equal(ep(addDays(easter, -4)), "ave");
  assert.equal(ep(addDays(easter, -3)), null);
  // Easter Even: none in the morning, Regina caeli at Evening Prayer.
  assert.equal(mp(addDays(easter, -1)), null);
  assert.equal(ep(addDays(easter, -1)), "regina");
  // The eve of Trinity Sunday: Regina in the morning, Salve at Evening Prayer.
  assert.equal(mp(addDays(easter, 55)), "regina");
  assert.equal(ep(addDays(easter, 55)), "salve");
  // An ordinary day keeps its anthem at both offices.
  assert.equal(ep(new Date(y, 6, 15)), "salve");
  assert.equal(ep(advent), "alma-advent");
});
