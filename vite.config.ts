import { defineConfig } from "vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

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

export default defineConfig({
  base,
  plugins: [
    tanstackRouter({ target: "react", autoCodeSplitting: true }),
    tailwindcss(),
    viteReact(),
  ],
  build: {
    outDir: "dist",
    // The Bible JSON is fetched at runtime, never inlined.
    assetsInlineLimit: 4096,
  },
  server: { port: 5173 },
  preview: { port: 4173 },
});
