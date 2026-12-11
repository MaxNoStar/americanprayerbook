import { defineConfig } from "vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// Typed by sw-manifest-plugin.d.mts, which the unit tests also use.
import { swManifest } from "./scripts/sw-manifest-plugin.mjs";
// @ts-expect-error JS plugin alongside the TS config
import { cssLicenses } from "./scripts/css-licenses-plugin.mjs";

/**
 * Static single-page build. There is no server: every route renders in the
 * browser and all content is either bundled or a static file under `public/`.
 *
 * `BASE_PATH` lets the same build serve from a domain root (the default) or
 * from a project sub-path such as `/american-daily-office/`. Anything that
 * resolves a URL at runtime must go through `src/lib/base-path.ts` so the two
 * stay in step.
 */
const base = process.env.BASE_PATH ?? "/";
const LICENSES = "third-party-licenses.txt";

export default defineConfig({
  base,
  assetsInclude: ["**/*.glb"],
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    tailwindcss(),
    viteReact(),
    cssLicenses({
      fileName: LICENSES,
      packages: ["@fontsource/eb-garamond", "@fontsource/source-sans-3", "tailwindcss"],
    }),
    // Must run after the bundle exists: it rewrites dist/sw.js in place.
    swManifest({
      extra: [
        "manifest.webmanifest",
        "favicon.svg",
        "favicon-32.png",
        "icon-192.png",
        "icon-512-v3.png",
        "apple-touch-icon-v3.png",
      ],
    }),
  ],
  build: {
    outDir: "dist",
    // The Bible JSON is fetched at runtime, never inlined.
    assetsInlineLimit: 4096,
    // The MIT and OFL licences of the libraries and fonts in the bundle ask for
    // their notices to travel with it. Settings links to this file; the fonts
    // and Tailwind come in through CSS, so cssLicenses adds theirs.
    license: { fileName: LICENSES },
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
