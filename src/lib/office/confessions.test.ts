import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { Confession, ConfessionMeta } from "../../data/confessions.ts";
import { confessionToVerses } from "./confessions.ts";
import { tokenizeVerses } from "./rsvp.ts";

function loadManifest(): ConfessionMeta[] {
  return JSON.parse(
    readFileSync(new URL("../../../public/confessions/manifest.json", import.meta.url), "utf8"),
  ) as ConfessionMeta[];
}

function loadConfessionFile(id: string): Confession {
  return JSON.parse(
    readFileSync(new URL(`../../../public/confessions/${id}.json`, import.meta.url), "utf8"),
  ) as Confession;
}

test("the confessions pane holds Augsburg, Scots, Heidelberg, Dort, and both Westminster", () => {
  const catalog = loadManifest();
  assert.equal(catalog.length, 6);
  assert.deepEqual(
    catalog.map((c) => c.id),
    ["augsburg", "scots", "heidelberg", "dort", "westminster", "westminster-shorter"],
  );
  assert.equal(catalog[0]!.year, 1530);
  assert.equal(catalog[5]!.year, 1647);
});

test("Augsburg has a preface, twenty-eight articles, and a conclusion", () => {
  const doc = loadConfessionFile("augsburg");
  assert.equal(doc.parts.length, 30);
  assert.match(doc.parts[0]!.title, /Preface/);
  assert.match(doc.parts[1]!.title, /Article I/);
  assert.match(doc.parts[1]!.paragraphs[0]!, /Council of Nicaea/);
  assert.match(doc.parts[29]!.title, /Conclusion/);
  assert.ok(doc.parts.every((p) => p.paragraphs.every((t) => t.trim().length > 0)));
});

test("Scots has twenty-five chapters and Heidelberg one hundred twenty-nine questions", () => {
  const scots = loadConfessionFile("scots");
  assert.equal(scots.parts.length, 25);
  assert.match(scots.parts[0]!.paragraphs[0]!, /one only God/);
  const heid = loadConfessionFile("heidelberg");
  assert.equal(heid.parts.length, 3);
  const qs = heid.parts.flatMap((p) => p.paragraphs);
  assert.equal(qs.length, 129);
  assert.match(qs[0]!, /only comfort in life and death/);
  assert.match(qs[128]!, /What does the word Amen mean/);
});

test("Dort has four heads with rejections, and Westminster is thirty-three chapters plus one hundred seven questions", () => {
  const dort = loadConfessionFile("dort");
  assert.equal(dort.parts.length, 4);
  assert.match(dort.parts[0]!.title, /Head I/);
  assert.match(dort.parts[2]!.title, /Heads III/);
  assert.ok(dort.parts.every((p) => p.paragraphs.includes("Rejection of Errors")));
  const wcf = loadConfessionFile("westminster");
  assert.equal(wcf.parts.length, 33);
  assert.match(wcf.parts[0]!.title, /Holy Scripture/);
  assert.match(wcf.parts[0]!.paragraphs[0]!, /light of nature/);
  const wsc = loadConfessionFile("westminster-shorter");
  assert.equal(wsc.parts.length, 3);
  const qs = wsc.parts.flatMap((p) => p.paragraphs);
  assert.equal(qs.length, 107);
  assert.match(qs[0]!, /chief end of man/);
  assert.match(qs[106]!, /conclusion of the Lord's Prayer/);
});

test("confession RSVP units keep the part number", () => {
  const doc = loadConfessionFile("scots");
  const verses = confessionToVerses(doc, 1);
  assert.ok(verses.length >= 1);
  assert.ok(verses.every((v) => v.book === "scots" && v.chapter === 1));
  const words = tokenizeVerses(verses);
  assert.ok(words.length > 20);
});
