import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DARK_THEME_IDS,
  THEME_IDS,
  THEME_SWATCHES,
  isDarkTheme,
  themeColorFor,
} from "./themes.ts";

const HEX = /^#[0-9a-f]{6}$/;

test("THEME_IDS, DARK_THEME_IDS, and THEME_SWATCHES stay aligned and complete", () => {
  assert.deepEqual([...THEME_IDS], ["auto", "light", "paper", "mint", "dark", "midnight"]);
  assert.deepEqual([...DARK_THEME_IDS], ["dark", "midnight"]);
  assert.deepEqual(
    THEME_SWATCHES.map((s) => s.id),
    [...THEME_IDS],
  );
  assert.deepEqual(
    THEME_SWATCHES.filter((s) => s.dark).map((s) => s.id),
    [...DARK_THEME_IDS],
  );

  for (const swatch of THEME_SWATCHES) {
    assert.ok(swatch.label.trim().length > 0, `${swatch.id} has a label`);
    assert.match(swatch.themeColor, HEX, `${swatch.id} themeColor is hex`);
    assert.match(swatch.paper, HEX, `${swatch.id} paper is hex`);
    assert.match(swatch.ink, HEX, `${swatch.id} ink is hex`);
    assert.match(swatch.rubric, HEX, `${swatch.id} rubric is hex`);
    assert.match(swatch.rule, HEX, `${swatch.id} rule is hex`);
    assert.equal(swatch.themeColor, swatch.paper, `${swatch.id} themeColor matches paper`);
  }

  const auto = THEME_SWATCHES.find((s) => s.id === "auto");
  const light = THEME_SWATCHES.find((s) => s.id === "light");
  const dark = THEME_SWATCHES.find((s) => s.id === "dark");
  assert.ok(auto, "auto swatch exists");
  assert.ok(light, "light swatch exists");
  assert.ok(dark, "dark swatch exists");
  assert.ok(auto.split, "auto carries split dark preview tokens");
  assert.equal(auto.paper, light.paper);
  assert.equal(auto.ink, light.ink);
  assert.equal(auto.rubric, light.rubric);
  assert.equal(auto.rule, light.rule);
  assert.deepEqual(auto.split, {
    paper: dark.paper,
    ink: dark.ink,
    rubric: dark.rubric,
    rule: dark.rule,
  });

  for (const swatch of THEME_SWATCHES) {
    if (swatch.id !== "auto") {
      assert.equal(swatch.split, undefined, `${swatch.id} has no split preview`);
    }
  }
});

test("isDarkTheme resolves all six themes, unset attributes, and unknown values", () => {
  // Unset or "auto" follows the system preference.
  for (const attr of ["auto", null, undefined, ""]) {
    assert.equal(isDarkTheme(attr, false), false, `${String(attr)} on light OS`);
    assert.equal(isDarkTheme(attr, true), true, `${String(attr)} on dark OS`);
  }

  // Explicit light themes stay light even when the OS prefers dark.
  for (const attr of ["light", "paper", "mint"]) {
    assert.equal(isDarkTheme(attr, false), false, `${attr} on light OS`);
    assert.equal(isDarkTheme(attr, true), false, `${attr} on dark OS`);
  }

  // Explicit dark themes stay dark even when the OS prefers light.
  for (const attr of ["dark", "midnight"]) {
    assert.equal(isDarkTheme(attr, false), true, `${attr} on light OS`);
    assert.equal(isDarkTheme(attr, true), true, `${attr} on dark OS`);
  }

  // Unrecognised attribute values are not treated as dark.
  for (const attr of ["sepia", "unknown", "DARK", "Midnight"]) {
    assert.equal(isDarkTheme(attr, false), false, `${attr} on light OS`);
    assert.equal(isDarkTheme(attr, true), false, `${attr} on dark OS`);
  }
});

test("themeColorFor returns dual colors for auto and a matching pair for explicit themes", () => {
  assert.deepEqual(themeColorFor("auto"), { light: "#f3ead8", dark: "#16120f" });
  assert.deepEqual(themeColorFor("light"), { light: "#f3ead8", dark: "#f3ead8" });
  assert.deepEqual(themeColorFor("paper"), { light: "#f9f8f4", dark: "#f9f8f4" });
  assert.deepEqual(themeColorFor("mint"), { light: "#dcece0", dark: "#dcece0" });
  assert.deepEqual(themeColorFor("dark"), { light: "#16120f", dark: "#16120f" });
  assert.deepEqual(themeColorFor("midnight"), { light: "#121720", dark: "#121720" });

  for (const swatch of THEME_SWATCHES) {
    if (swatch.id === "auto") continue;
    assert.deepEqual(themeColorFor(swatch.id), {
      light: swatch.themeColor,
      dark: swatch.themeColor,
    });
  }
});
