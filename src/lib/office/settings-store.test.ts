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
const {
  matchesRubric1662,
  matchesRubric1928,
  prayerBookPatch,
  rubric1662Preset,
  rubric1928Preset,
  sanitizeSettings,
  selectSettings,
  useOfficeStore,
} = await import("./settings.ts");

/** Every preference, none of them as it comes. */
const CHANGED: Settings = {
  prayerBook: "1662",
  translation: "web",
  lectionary: "1662",
  psalter: "1928",
  psalmText: "bible",
  propers: "1662",
  useProperPsalms: false,
  devotionalKalendar: false,
  showRubrics: false,
  extraPrayers: false,
  statePrayers: "royal",
  marianAnthems: true,
  hymns: false,
  officeReading: "both",
  readingTradition: "anglo-catholic",
  layReader: true,
  compactOffice: true,
  compactClose: "prayers",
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
  assert.deepEqual(stored(), { state: { ...CHANGED, seenGuide: true }, version: 4 });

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

test("migrating from version 3 resets compactClose to grace while keeping version 4 choices", async () => {
  saved.set(
    "daily-office-1928",
    JSON.stringify({
      state: { compactOffice: true, compactClose: "prayers", lectionary: "1662", seenGuide: true },
      version: 3,
    }),
  );
  await useOfficeStore.persist.rehydrate();
  const migrated = selectSettings(useOfficeStore.getState());
  assert.equal(migrated.compactOffice, true);
  assert.equal(migrated.compactClose, "grace");
  assert.equal(migrated.lectionary, "1662");
  assert.equal(useOfficeStore.getState().seenGuide, true);
  assert.equal(stored().version, 4);
  assert.equal(stored().state.compactClose, "grace");

  // Once on version 4, choosing Reflection or Reflection & prayers survives reload.
  for (const close of ["reflect", "prayers"] as const) {
    saved.set(
      "daily-office-1928",
      JSON.stringify({ state: { compactOffice: true, compactClose: close, seenGuide: true }, version: 4 }),
    );
    await useOfficeStore.persist.rehydrate();
    assert.equal(selectSettings(useOfficeStore.getState()).compactClose, close);
  }
});

test("patching a 1928 preset updates stored rubric settings while keeping in-office and personal ones", () => {
  useOfficeStore.getState().patch(CHANGED);
  useOfficeStore.getState().patch(rubric1928Preset("1928"));
  const state = selectSettings(useOfficeStore.getState());
  assert.equal(matchesRubric1928(state, "1928"), true);
  assert.equal(state.translation, CHANGED.translation);
  assert.equal(state.statePrayers, CHANGED.statePrayers);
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
  assert.equal(stored().state.prayerBook, "1928");
  assert.equal(stored().state.psalter, "1928");
  assert.equal(stored().state.devotionalKalendar, false);
  assert.equal(stored().state.hymns, false);

  useOfficeStore.getState().patch(rubric1928Preset("30day"));
  assert.equal(matchesRubric1928(selectSettings(useOfficeStore.getState()), "30day"), true);
  assert.equal(stored().state.psalter, "30day");
});

test("patching a 1662 preset or Prayer Book switch persists the expected fields", () => {
  useOfficeStore.getState().patch(CHANGED);
  useOfficeStore.getState().patch(rubric1662Preset("1662"));
  const state = selectSettings(useOfficeStore.getState());
  assert.equal(matchesRubric1662(state, "1662"), true);
  assert.equal(state.statePrayers, CHANGED.statePrayers);
  assert.equal(state.translation, CHANGED.translation);
  assert.equal(stored().state.prayerBook, "1662");
  assert.equal(stored().state.lectionary, "1662");
  assert.equal(stored().state.psalter, "30day");
  assert.equal(stored().state.propers, "1662");

  useOfficeStore.getState().patch(rubric1662Preset("1871"));
  assert.equal(matchesRubric1662(selectSettings(useOfficeStore.getState()), "1871"), true);
  assert.equal(stored().state.lectionary, "1871");

  useOfficeStore.getState().patch({ hymns: true, devotionalKalendar: true });
  useOfficeStore.getState().patch(prayerBookPatch("1928"));
  const switched = selectSettings(useOfficeStore.getState());
  assert.equal(switched.prayerBook, "1928");
  assert.equal(switched.lectionary, "1928");
  assert.equal(switched.propers, "1928");
  assert.equal(switched.hymns, true);
  assert.equal(switched.devotionalKalendar, true);
  assert.equal(stored().state.prayerBook, "1928");
});
