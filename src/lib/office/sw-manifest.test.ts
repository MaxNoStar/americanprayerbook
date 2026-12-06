import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildId, CONTENT_DIRS, contentVersions, releaseNumber } from "../../../scripts/sw-manifest-plugin.mjs";

const PUBLIC = fileURLToPath(new URL("../../../public/", import.meta.url));
const SW = readFileSync(join(PUBLIC, "sw.js"), "utf8");

function jsonFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith(".json"))
    .map((e) => join(e.parentPath, e.name));
}

test("every text the worker keeps is stamped with a version", () => {
  const versions = contentVersions(PUBLIC);
  const expected = CONTENT_DIRS.flatMap((d) => jsonFiles(join(PUBLIC, d)));
  assert.equal(Object.keys(versions).length, expected.length);
  assert.ok(expected.length > 300, `only ${expected.length} texts`);
  for (const [path, hash] of Object.entries(versions)) {
    assert.match(path, /^(bible|homilies|confessions|readings)\/[\w/.-]+\.json$/, path);
    assert.match(hash, /^[0-9a-f]{10}$/);
  }
  assert.ok(versions["readings/manifest.json"]);
});

test("the versioned folders are exactly the ones the worker keeps across deploys", () => {
  const kept = [...SW.matchAll(/p\.startsWith\("\/(\w+)\/"\)/g)].map((m) => m[1]);
  assert.deepEqual([...kept].sort(), [...CONTENT_DIRS].sort());
});

test("each build-time placeholder appears once in sw.js, so the build replaces the code", () => {
  for (const name of ["PRECACHE", "CONTENT", "BUILD", "DATE", "RELEASE", "BASE"]) {
    assert.equal(SW.split(`self.__${name}__`).length - 1, 1, name);
  }
});

test("the release number shown in Settings is package.json's, which the Mac app shares", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.equal(releaseNumber(root), version);
});

test("changing one text changes its version and the build, and nothing else", () => {
  const root = mkdtempSync(join(tmpdir(), "sw-manifest-"));
  try {
    mkdirSync(join(root, "homilies"));
    mkdirSync(join(root, "bible", "kjv"), { recursive: true });
    writeFileSync(join(root, "homilies", "a.json"), '{"t":"one"}');
    writeFileSync(join(root, "bible", "kjv", "gen.json"), '{"t":"In the beginning"}');
    writeFileSync(join(root, "homilies", "notes.txt"), "not a text the worker keeps");

    const before = contentVersions(root);
    assert.deepEqual(Object.keys(before), ["bible/kjv/gen.json", "homilies/a.json"]);

    writeFileSync(join(root, "homilies", "a.json"), '{"t":"One"}');
    const after = contentVersions(root);
    assert.notEqual(after["homilies/a.json"], before["homilies/a.json"]);
    assert.equal(after["bible/kjv/gen.json"], before["bible/kjv/gen.json"]);

    const shell = ["/", "/index.html", "/assets/index-abc.js"];
    assert.equal(buildId(shell, before), buildId(shell, before));
    assert.notEqual(buildId(shell, after), buildId(shell, before));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
