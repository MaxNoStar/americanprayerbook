import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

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

      const build = createHash("sha256").update(precache.join("\n")).digest("hex").slice(0, 12);

      const swPath = join(root, "sw.js");
      const sw = readFileSync(swPath, "utf8")
        .replace("self.__PRECACHE__", JSON.stringify(precache))
        .replace("self.__BUILD__", JSON.stringify(build))
        .replace("self.__BASE__", JSON.stringify(base));
      writeFileSync(swPath, sw);

      const index = join(root, "index.html");
      writeFileSync(join(root, "404.html"), readFileSync(index));
      // Pages would otherwise skip files and folders beginning with "_".
      writeFileSync(join(root, ".nojekyll"), "");

      console.log(
        `  sw.js   precaching ${precache.length} shell files (build ${build}); wrote 404.html`,
      );
    },
  };
}
