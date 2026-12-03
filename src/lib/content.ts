import { asset } from "./base-path.ts";

/**
 * The one way the app reads its content files: scripture, homilies and
 * confessions, all JSON under public/.
 *
 * Two things can go wrong, and a reader needs to be told which. `null` means
 * the file is not there: a 404, or a host that answers an unknown path with the
 * app's own page. A rejection means it could not be had just now: no network,
 * or the service worker's 503 for something not saved for offline use.
 *
 * Only what loads is kept, so a failure is tried again the next time.
 */
const kept = new Map<string, Promise<unknown>>();

export function fetchJson<T>(path: string): Promise<T | null> {
  const hit = kept.get(path);
  if (hit) return hit as Promise<T | null>;
  const load = read(path);
  kept.set(path, load);
  const drop = () => kept.delete(path);
  load.then((value) => {
    if (value === null) drop();
  }, drop);
  return load as Promise<T | null>;
}

/** For a file the app always ships, where "not there" is a failure too. */
export async function requireJson<T>(path: string): Promise<T> {
  const value = await fetchJson<T>(path);
  if (value === null) throw new Error(`${path} is missing`);
  return value;
}

async function read(path: string): Promise<unknown> {
  const res = await fetch(asset(path));
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  const body = await res.text();
  try {
    return JSON.parse(body) as unknown;
  } catch {
    return null;
  }
}
