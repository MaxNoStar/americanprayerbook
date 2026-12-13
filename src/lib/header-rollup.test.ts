import assert from "node:assert/strict";
import { test } from "node:test";
import {
  HEADER_ROLLUP_KEY,
  isHeaderRolledUp,
  readHeaderRollup,
  setHeaderRolledUp,
  toggleHeaderRolledUp,
  type StorageLike,
} from "./header-rollup.ts";

function memoryStorage(initial: Record<string, string> = {}): StorageLike & {
  dump: () => Record<string, string>;
} {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    dump: () => Object.fromEntries(map),
  };
}

test("all sections start expanded when storage is empty or unavailable", () => {
  assert.deepEqual(readHeaderRollup(null), {
    office: false,
    bible: false,
    rosary: false,
    articles: false,
  });
  assert.deepEqual(readHeaderRollup(memoryStorage()), {
    office: false,
    bible: false,
    rosary: false,
    articles: false,
  });
});

test("each section saves its rolled-up state independently", () => {
  const storage = memoryStorage();

  setHeaderRolledUp("rosary", true, storage);
  assert.equal(isHeaderRolledUp("rosary", storage), true);
  assert.equal(isHeaderRolledUp("office", storage), false);
  assert.equal(isHeaderRolledUp("bible", storage), false);
  assert.equal(isHeaderRolledUp("articles", storage), false);

  setHeaderRolledUp("bible", true, storage);
  assert.deepEqual(readHeaderRollup(storage), {
    office: false,
    bible: true,
    rosary: true,
    articles: false,
  });

  assert.equal(toggleHeaderRolledUp("rosary", storage), false);
  assert.equal(toggleHeaderRolledUp("office", storage), true);
  assert.deepEqual(readHeaderRollup(storage), {
    office: true,
    bible: true,
    rosary: false,
    articles: false,
  });
});

test("corrupted storage, wrong types and unknown keys fall back cleanly", () => {
  assert.deepEqual(readHeaderRollup(memoryStorage({ [HEADER_ROLLUP_KEY]: "{not-json" })), {
    office: false,
    bible: false,
    rosary: false,
    articles: false,
  });

  assert.deepEqual(readHeaderRollup(memoryStorage({ [HEADER_ROLLUP_KEY]: "[]" })), {
    office: false,
    bible: false,
    rosary: false,
    articles: false,
  });

  const mixed = memoryStorage({
    [HEADER_ROLLUP_KEY]: JSON.stringify({
      rosary: true,
      bible: "yes",
      office: 1,
      articles: false,
      hymnal: true,
    }),
  });
  assert.deepEqual(readHeaderRollup(mixed), {
    office: false,
    bible: false,
    rosary: true,
    articles: false,
  });
});

test("storage read and write errors degrade quietly without throwing", () => {
  const failing: StorageLike = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("quota exceeded");
    },
  };

  assert.deepEqual(readHeaderRollup(failing), {
    office: false,
    bible: false,
    rosary: false,
    articles: false,
  });
  assert.doesNotThrow(() => setHeaderRolledUp("rosary", true, failing));
  assert.equal(toggleHeaderRolledUp("bible", failing), true);
});
