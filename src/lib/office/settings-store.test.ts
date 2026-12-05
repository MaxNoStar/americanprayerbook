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
const { sanitizeSettings, selectSettings, useOfficeStore } = await import("./settings.ts");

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
