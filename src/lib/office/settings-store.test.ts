import assert from "node:assert/strict";
import { test } from "node:test";
import type { Settings } from "./types.ts";

// The store looks for localStorage as it is made, so it is put there first.
const saved = new Map<string, string>();
const localStorage = {
  getItem: (k: string) => saved.get(k) ?? null,
  setItem: (k: string, v: string) => void saved.set(k, v),
  removeItem: (k: string) => void saved.delete(k),
};
Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage } });
const { matchesRubric1928, rubric1928Preset, sanitizeSettings, selectSettings, useOfficeStore } =
  await import("./settings.ts");

/** Every preference, none of them as it comes. */
const CHANGED: Settings = {
  translation: "web",
  lectionary: "1662",
  psalter: "1928",
  psalmText: "bible",
  propers: "1662",
  useProperPsalms: false,
  devotionalKalendar: false,
  showRubrics: false,
  extraPrayers: false,
  marianAnthems: true,
  hymns: false,
  officeReading: "both",
  readingTradition: "anglo-catholic",
  layReader: true,
  compactOffice: true,
  compactClose: "grace",
  intercessions: ["Anna"],
  thanksgivings: ["the harvest"],
  creed: "nicene",
  afterCollects: "both",
  theme: "dark",
  fontSize: "lg",
  rsvpWpm: 450,
  rsvpTheme: "lamp",
  rosaryView: "classic",
  rosaryColor: "garnet",
  rosaryFinish: "wood",
  rosaryMetal: "brass",
};

function stored(): { state: Record<string, unknown>; version: number } {
  return JSON.parse(saved.get("daily-office-1928") ?? "null");
}

test("every preference survives a save and a reload", async () => {
  const defaults = sanitizeSettings({});
  for (const k of Object.keys(defaults) as (keyof Settings)[]) {
    assert.notDeepEqual(CHANGED[k], defaults[k], `${k} is changed`);
  }
  assert.deepEqual(selectSettings(useOfficeStore.getState()), defaults);

  useOfficeStore.getState().patch(CHANGED);
  useOfficeStore.getState().markGuideSeen();
  const written = saved.get("daily-office-1928")!;
  assert.deepEqual(stored(), { state: { ...CHANGED, seenGuide: true }, version: 3 });

  useOfficeStore.setState({ ...defaults, seenGuide: false });
  saved.set("daily-office-1928", written);
  await useOfficeStore.persist.rehydrate();
  assert.deepEqual(selectSettings(useOfficeStore.getState()), CHANGED);
  assert.equal(useOfficeStore.getState().seenGuide, true);
});

test("what an earlier version saved is read for its preferences alone", async () => {
  saved.set(
    "daily-office-1928",
    JSON.stringify({ state: { lectionary: "1871", office: "ep", fontSize: "huge" }, version: 2 }),
  );
  await useOfficeStore.persist.rehydrate();
  assert.deepEqual(selectSettings(useOfficeStore.getState()), {
    ...sanitizeSettings({}),
    lectionary: "1871",
  });
  assert.deepEqual(Object.keys(stored().state).sort(), [...Object.keys(CHANGED), "seenGuide"].sort());
});

test("patching a 1928 preset updates stored rubric settings while keeping in-office and personal ones", () => {
  useOfficeStore.getState().patch(CHANGED);
  useOfficeStore.getState().patch(rubric1928Preset("1928"));
  const state = selectSettings(useOfficeStore.getState());
  assert.equal(matchesRubric1928(state, "1928"), true);
  assert.equal(state.translation, CHANGED.translation);
  assert.equal(state.creed, CHANGED.creed);
  assert.equal(state.afterCollects, CHANGED.afterCollects);
  assert.equal(state.extraPrayers, CHANGED.extraPrayers);
  assert.equal(state.showRubrics, CHANGED.showRubrics);
  assert.equal(state.layReader, CHANGED.layReader);
  assert.equal(state.readingTradition, CHANGED.readingTradition);
  assert.deepEqual(state.intercessions, CHANGED.intercessions);
  assert.deepEqual(state.thanksgivings, CHANGED.thanksgivings);
  assert.equal(state.rosaryView, CHANGED.rosaryView);
  assert.equal(state.rosaryColor, CHANGED.rosaryColor);
  assert.equal(state.rosaryFinish, CHANGED.rosaryFinish);
  assert.equal(state.rosaryMetal, CHANGED.rosaryMetal);
  assert.equal(stored().state.psalter, "1928");
  assert.equal(stored().state.devotionalKalendar, false);
  assert.equal(stored().state.hymns, false);

  useOfficeStore.getState().patch(rubric1928Preset("30day"));
  assert.equal(matchesRubric1928(selectSettings(useOfficeStore.getState()), "30day"), true);
  assert.equal(stored().state.psalter, "30day");
});
