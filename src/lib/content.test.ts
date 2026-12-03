import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { fetchJson, requireJson } from "./content.ts";
import { loadChapter, loadLesson, loadManifest, loadPsalms } from "./office/bible.ts";
import { loadConfession, loadConfessionCatalog } from "./office/confessions.ts";
import { loadHomily, loadHomilyCatalog } from "./office/homilies.ts";

type Answer = { status?: number; body?: unknown; text?: string } | "offline";

const realFetch = globalThis.fetch;
let asked: string[] = [];

/** Answer each path from a table; anything else is a 404. */
function serve(table: Record<string, Answer>) {
  asked = [];
  globalThis.fetch = (async (input: string) => {
    asked.push(input);
    const answer = table[input.replace(/^\//, "")] ?? { status: 404 };
    if (answer === "offline") throw new TypeError("Failed to fetch");
    return new Response(answer.text ?? JSON.stringify(answer.body ?? {}), { status: answer.status ?? 200 });
  }) as typeof fetch;
}

afterEach(() => {
  globalThis.fetch = realFetch;
});

const GENESIS = { "1": { "1": "In the beginning", "2": "And the earth" } };
const UNSAVED: Answer = { status: 503, body: { error: "offline" } };

test("a file is read once, even when it is asked for twice at the same time", async () => {
  serve({ "t/once.json": { body: { a: 1 } } });
  const [x, y] = await Promise.all([fetchJson("t/once.json"), fetchJson("t/once.json")]);
  assert.deepEqual(x, { a: 1 });
  assert.equal(x, y);
  await fetchJson("t/once.json");
  assert.deepEqual(asked, ["/t/once.json"]);
});

test("not there is null: a 404, or a page that is not JSON", async () => {
  serve({ "t/page.json": { text: "<!doctype html>" } });
  assert.equal(await fetchJson("t/none.json"), null);
  assert.equal(await fetchJson("t/page.json"), null);
});

test("could not be loaded rejects: no network, or the worker's 503", async () => {
  serve({ "t/net.json": "offline", "t/unsaved.json": UNSAVED, "t/broken.json": { status: 500 } });
  for (const path of ["t/net.json", "t/unsaved.json", "t/broken.json"]) {
    await assert.rejects(fetchJson(path), path);
  }
});

test("a failure is not remembered", async () => {
  serve({ "t/later.json": "offline" });
  await assert.rejects(fetchJson("t/later.json"));
  serve({});
  assert.equal(await fetchJson("t/later.json"), null);
  serve({ "t/later.json": { body: [1] } });
  assert.deepEqual(await fetchJson("t/later.json"), [1]);
});

test("a file the app always ships may not be missing", async () => {
  serve({});
  await assert.rejects(requireJson("t/always.json"));
  await assert.rejects(loadManifest("web"));
  await assert.rejects(loadHomilyCatalog());
  await assert.rejects(loadConfessionCatalog());
});

test("a lesson that cannot be loaded rejects; a book the translation has not is empty", async () => {
  serve({ "bible/kjv/lev.json": UNSAVED });
  await assert.rejects(loadLesson("Leviticus 1", "kjv"));
  assert.deepEqual(await loadLesson("Numbers 1", "kjv"), []);
});

test("a book is found under the name that stands in for it", async () => {
  serve({ "bible/web/est.json": { body: GENESIS } });
  const verses = await loadChapter("web", "esg", 1);
  assert.deepEqual(verses.map((v) => v.text), ["In the beginning", "And the earth"]);
});

test("a lesson of two books is never given with one of them missing", async () => {
  serve({ "bible/kjv/gen.json": { body: GENESIS }, "bible/kjv/exo.json": "offline" });
  await assert.rejects(loadLesson("Genesis 1 & Exodus 1", "kjv"));
});

test("the Psalms carry their Latin titles, and reject when the Psalter is not to be had", async () => {
  serve({ "bible/bcp1928/psa.json": UNSAVED });
  await assert.rejects(loadPsalms([{ psalm: 1 }], "kjv", "bcp1928"));
  serve({ "bible/bcp1928/psa.json": { body: { _titles: { "1": "Beatus vir" }, "1": { "1": "Blessed" } } } });
  const [psalm] = await loadPsalms([{ psalm: 1 }], "kjv", "bcp1928");
  assert.equal(psalm!.heading, "Psalm 1");
  assert.equal(psalm!.latin, "Beatus vir");
  assert.equal(psalm!.verses.length, 1);
});

test("an unknown homily or confession is null, and one that cannot be loaded rejects", async () => {
  serve({
    "homilies/unsaved.json": UNSAVED,
    "confessions/unsaved.json": "offline",
    "homilies/odd.json": { body: { id: "odd" } },
  });
  assert.equal(await loadHomily("none"), null);
  assert.equal(await loadHomily("odd"), null);
  assert.equal(await loadConfession("none"), null);
  await assert.rejects(loadHomily("unsaved"));
  await assert.rejects(loadConfession("unsaved"));
});
