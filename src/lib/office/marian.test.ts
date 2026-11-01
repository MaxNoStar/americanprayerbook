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
