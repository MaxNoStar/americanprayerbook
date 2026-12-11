import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ROSARY_PROGRESS_KEY,
  loadSavedRosaryStep,
  readRosaryProgress,
  resolveInitialRosaryRoute,
  rosaryProgressSlot,
  saveRosarySelection,
  saveRosaryStep,
  type StorageLike,
} from "./rosary-progress.ts";

function makeMemoryStorage(): StorageLike & { raw: Map<string, string> } {
  const raw = new Map<string, string>();
  return {
    raw,
    getItem(key: string) {
      return raw.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      raw.set(key, value);
    },
  };
}

test("saveRosaryStep and loadSavedRosaryStep persist progress per form and mystery set independently", () => {
  const store = makeMemoryStorage();
  assert.equal(rosaryProgressSlot("anglican", "joyful"), "anglican");
  assert.equal(rosaryProgressSlot("trent", "sorrowful"), "trent:sorrowful");

  saveRosaryStep("trent", "sorrowful", 24, 76, store);
  saveRosaryStep("five-decade", "joyful", 15, 69, store);
  saveRosaryStep("anglican", "glorious", 12, 38, store);

  assert.equal(loadSavedRosaryStep("trent", "sorrowful", 76, store), 24);
  assert.equal(loadSavedRosaryStep("trent", "glorious", 76, store), 0);
  assert.equal(loadSavedRosaryStep("five-decade", "joyful", 69, store), 15);
  assert.equal(loadSavedRosaryStep("anglican", "joyful", 38, store), 12);
});

test("reaching the final prayer or restarting clears the saved slot so the next visit begins fresh", () => {
  const store = makeMemoryStorage();
  saveRosaryStep("trent", "glorious", 41, 76, store);
  assert.equal(loadSavedRosaryStep("trent", "glorious", 76, store), 41);

  // Finishing the rosary (step 75 of 76) clears the slot.
  saveRosaryStep("trent", "glorious", 75, 76, store);
  assert.equal(loadSavedRosaryStep("trent", "glorious", 76, store), 0);

  // Starting over (step 0) clears the slot too.
  saveRosaryStep("trent", "glorious", 20, 76, store);
  saveRosaryStep("trent", "glorious", 0, 76, store);
  assert.equal(loadSavedRosaryStep("trent", "glorious", 76, store), 0);
});

test("resolveInitialRosaryRoute restores last form and same-day set, advances on a new day, and honors URL params", () => {
  const store = makeMemoryStorage();

  // Fresh storage defaults to Anglican and the weekday's suggested set (Tuesday = Sorrowful).
  assert.deepEqual(resolveInitialRosaryRoute({}, 2, "2026-12-15", store), {
    kind: "anglican",
    set: "sorrowful",
  });

  // Choosing Trent + Joyful on Tuesday restores Trent + Joyful later that same Tuesday.
  saveRosarySelection("trent", "joyful", "2026-12-15", store);
  assert.deepEqual(resolveInitialRosaryRoute({}, 2, "2026-12-15", store), {
    kind: "trent",
    set: "joyful",
  });

  // Next day (Wednesday = Glorious), form stays Trent while mysteries advance to Wednesday's set.
  assert.deepEqual(resolveInitialRosaryRoute({}, 3, "2026-12-16", store), {
    kind: "trent",
    set: "glorious",
  });

  // Explicit URL parameters always override saved state.
  assert.deepEqual(
    resolveInitialRosaryRoute({ form: "five-decade", set: "luminous" }, 2, "2026-12-15", store),
    { kind: "five-decade", set: "luminous" },
  );

  // Praying a bead on an explicit non-weekday set pins that set for the rest of today too.
  saveRosaryStep("trent", "glorious", 33, 76, store, "2026-12-15");
  assert.deepEqual(resolveInitialRosaryRoute({}, 2, "2026-12-15", store), {
    kind: "trent",
    set: "glorious",
  });
  assert.deepEqual(resolveInitialRosaryRoute({}, 3, "2026-12-16", store), {
    kind: "trent",
    set: "glorious",
  });
  // On Thursday (4 = Luminous), the next day advances away from Tuesday's Glorious set.
  assert.deepEqual(resolveInitialRosaryRoute({}, 4, "2026-12-17", store), {
    kind: "trent",
    set: "luminous",
  });
});

test("corrupt, out-of-range, or unavailable storage degrades quietly to defaults", () => {
  const store = makeMemoryStorage();
  store.setItem(ROSARY_PROGRESS_KEY, "{not valid json");
  assert.deepEqual(readRosaryProgress(store), { steps: {} });

  store.setItem(
    ROSARY_PROGRESS_KEY,
    JSON.stringify({
      lastKind: "bogus",
      lastSet: "nope",
      lastSetDate: "yesterday",
      steps: { "trent:joyful": 999, "anglican": -4 },
    }),
  );
  assert.equal(loadSavedRosaryStep("trent", "joyful", 76, store), 0);
  assert.equal(loadSavedRosaryStep("anglican", "joyful", 38, store), 0);
  assert.deepEqual(resolveInitialRosaryRoute({}, 0, "2026-12-13", store), {
    kind: "anglican",
    set: "glorious",
  });

  const throwingStorage: StorageLike = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
  };
  assert.doesNotThrow(() => saveRosaryStep("trent", "joyful", 10, 76, throwingStorage));
  assert.equal(loadSavedRosaryStep("trent", "joyful", 76, throwingStorage), 0);
  assert.equal(loadSavedRosaryStep("trent", "joyful", 76, null), 0);
});
