import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

/**
 * The folders the worker keeps in its content cache. Must match isContent()
 * in public/sw.js; sw-manifest.test.ts holds the two together.
 */
export const CONTENT_DIRS = ["bible", "homilies", "confessions", "readings"];

const sha = (data) => createHash("sha256").update(data).digest("hex");

/**
 * Every content file under `root`, by path relative to it, with a short hash
 * of its bytes. The worker keeps scripture across deploys, so without this a
 * corrected text never reached anyone who had saved the book for offline use.
 */
export function contentVersions(root, dirs = CONTENT_DIRS) {
  const out = {};
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith(".json")) {
        out[relative(root, path).split(sep).join("/")] = sha(readFileSync(path)).slice(0, 10);
      }
    }
  };
  for (const dir of dirs) if (existsSync(join(root, dir))) walk(join(root, dir));
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/** One id for the shell and the texts together, so a text-only deploy is an update too. */
export function buildId(precache, content) {
  return sha(`${precache.join("\n")}\n${JSON.stringify(content)}`).slice(0, 12);
}

/**
 * The release number, from package.json, shown in Settings. The Mac app is
 * released under the same number: macApp/tools/make-dmg.sh reads it from here.
 */
export function releaseNumber(root = process.cwd()) {
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  if (!/^\d+\.\d+\.\d+$/.test(version ?? "")) throw new Error(`package.json has no release number: ${version}`);
  return version;
}

/** The day of the commit being built, shown in Settings; null outside a checkout. */
function commitDate() {
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cs"], { encoding: "utf8" }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : null;
  } catch {
    return null;
  }
}

/**
 * Inject the built shell into the service worker, and emit 404.html.
 *
 * The bundles are content-hashed, so the worker cannot name them ahead of
 * time. Without this the install step precaches nothing but the document and
 * the app only survives losing the network on a *second* visit.
 *
 * 404.html is a copy of index.html: static hosts serve it for unknown paths,
 * which is what makes a deep link like /office/2026-11-08 survive a refresh.
 */
export function swManifest({ extra = [] } = {}) {
  let base = "/";
  let outDir = "dist";

  return {
    name: "daily-office:sw-manifest",
    apply: "build",
    configResolved(config) {
      base = config.base || "/";
      outDir = config.build?.outDir || "dist";
    },
    writeBundle(_options, bundle) {
      const root = join(process.cwd(), outDir);

      const assets = Object.keys(bundle)
        .filter((name) => !name.endsWith(".map"))
        // Legacy .woff: every browser that has service workers also has woff2,
        // so precaching both doubles the install for nothing.
        .filter((name) => !name.endsWith(".woff"))
        // @fontsource ships a face per unicode-range. An English prayer book
        // never requests the Cyrillic, Greek or Vietnamese subsets, and the
        // browser will fetch one at runtime if it ever genuinely needs it.
        .filter((name) => !/-(cyrillic|greek|vietnamese)(-ext)?-/.test(name))
        .map((name) => `${base}${name}`);

      const precache = [...new Set([base, `${base}index.html`, ...assets, ...extra.map((p) => `${base}${p}`)])];

      const content = contentVersions(root);
      const build = buildId(precache, content);

      const swPath = join(root, "sw.js");
      const sw = readFileSync(swPath, "utf8")
        .replace("self.__PRECACHE__", JSON.stringify(precache))
        .replace("self.__CONTENT__", JSON.stringify(content))
        .replace("self.__BUILD__", JSON.stringify(build))
        .replace("self.__DATE__", JSON.stringify(commitDate()))
        .replace("self.__RELEASE__", JSON.stringify(releaseNumber()))
        .replace("self.__BASE__", JSON.stringify(base));
      writeFileSync(swPath, sw);

      const index = join(root, "index.html");
      writeFileSync(join(root, "404.html"), readFileSync(index));
      // Pages would otherwise skip files and folders beginning with "_".
      writeFileSync(join(root, ".nojekyll"), "");

      console.log(
        `  sw.js   precaching ${precache.length} shell files, versioning ${Object.keys(content).length} texts (${releaseNumber()}, build ${build}); wrote 404.html`,
      );
    },
  };
}
