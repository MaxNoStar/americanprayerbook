import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Add the licences of packages that reach the bundle through CSS.
 *
 * Vite's `build.license` lists the JavaScript dependencies, but the fonts
 * (@fontsource, under the SIL Open Font License) and Tailwind's base styles
 * come in by `@import` in styles.css, so it never sees them. The OFL asks that
 * its notice travel with the fonts; this appends each package's LICENSE to the
 * same file, in the same form.
 */
export function cssLicenses({ fileName, packages }) {
  return {
    name: "daily-office:css-licenses",
    apply: "build",
    generateBundle: {
      order: "post",
      handler(_options, bundle) {
        const file = bundle[fileName];
        if (!file || file.type !== "asset") {
          this.error(`${fileName} was not emitted; is build.license set?`);
        }
        const sections = packages.map((name) => {
          const dir = join(process.cwd(), "node_modules", name);
          const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
          const text = readFileSync(join(dir, "LICENSE"), "utf8").trim();
          return `## ${name} - ${pkg.version} (${pkg.license})\n\n${text}\n`;
        });
        file.source = `${String(file.source).trimEnd()}\n\n${sections.join("\n")}`;
      },
    },
  };
}
