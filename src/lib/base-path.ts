/**
 * Resolve a path that lives under the app's base URL.
 *
 * Data was fetched with root-absolute paths ("/bible/kjv/gen.json"), which
 * 404s the moment the app is served from a sub-path such as
 * `/american-daily-office/`. Everything that builds a runtime URL goes through
 * here so the app can be hosted anywhere without touching call sites.
 */
const BASE = import.meta.env?.BASE_URL || "/";

export function asset(path: string): string {
  return `${BASE.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
}
