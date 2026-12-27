/*
 * Daily Office — offline service worker.
 *
 * The shell list is injected at build time (scripts/sw-manifest-plugin.mjs),
 * because the bundles are content-hashed and a hand-written list can never
 * name them. The previous worker precached only "/" and a few icons, so the
 * JS was cached opportunistically on a *second* visit and losing the network
 * before then left a blank page.
 *
 * Every lookup passes { ignoreVary: true }: hosts commonly send
 * `Vary: Origin`, and without it a precached asset will not match the page's
 * own request for the same URL, which quietly defeats the whole precache.
 *
 * Two caches, deliberately:
 *   shell   — versioned per build, replaced wholesale on deploy
 *   content — scripture, homilies, confessions, readings; survives deploys, because
 *             re-downloading ~13 MB on every release is not acceptable. The
 *             build stamps each file with a hash, so an update drops only the
 *             texts it actually changed.
 *
 * The placeholders below are each replaced once, by name, at build time: keep
 * every one of them out of the comments.
 */
const PRECACHE = self.__PRECACHE__;
const CONTENT = self.__CONTENT__;
const BUILD = self.__BUILD__;
const DATE = self.__DATE__;
const RELEASE = self.__RELEASE__;
const BASE = self.__BASE__;

const SHELL_CACHE = `daily-office-shell-${BUILD}`;
const CONTENT_CACHE = "daily-office-content-v1";

const INDEX = `${BASE}index.html`;
// Bookkeeping kept in the content cache, so that "Clear" removes it too.
const VERSIONS = `${BASE}__content-versions__.json`;
const SAVED = `${BASE}__content-saved__`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(PRECACHE)),
  );
  // No skipWaiting: an update must not swap the bundle out from under an
  // office that is open. The page asks for it when the reader is ready.
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith("daily-office-shell-") && k !== SHELL_CACHE)
          .map((k) => caches.delete(k)),
      );
      await pruneContent();
      await self.clients.claim();
    })(),
  );
});

/**
 * Drop the saved texts this deploy changed or removed, so they are fetched
 * again; keep everything else. Before this, a corrected chapter or homily
 * never reached a reader who had saved the book, short of reinstalling it.
 *
 * Normally the versions recorded at the last update say what is saved. With
 * no record — the first update after this was added — each saved file is
 * hashed instead, the same way the build hashed it. That costs a second or so,
 * once.
 */
async function pruneContent() {
  if (!CONTENT) return; // an unbuilt worker, as under the dev server
  const cache = await caches.open(CONTENT_CACHE);
  const stored = await cache.match(VERSIONS);
  const before = stored ? await stored.json().catch(() => null) : null;
  for (const req of await cache.keys()) {
    const path = new URL(req.url).pathname;
    if (path === VERSIONS || path === SAVED) continue;
    const rel = path.slice(BASE.length);
    const saved = before ? before[rel] : await digest(await cache.match(req));
    if (!CONTENT[rel] || saved !== CONTENT[rel]) await cache.delete(req);
  }
  await cache.put(
    VERSIONS,
    new Response(JSON.stringify(CONTENT), { headers: { "content-type": "application/json" } }),
  );
}

function isContent(pathname) {
  const p = pathname.slice(BASE.length - 1);
  return (
    p.startsWith("/bible/") ||
    p.startsWith("/homilies/") ||
    p.startsWith("/confessions/") ||
    p.startsWith("/readings/")
  );
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Every route is the same document; served from the precached shell so a
  // deep link opens offline.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () =>
        (await caches.match(INDEX, { ignoreVary: true })) ??
        (await fetch(req).catch(() => undefined)) ??
        new Response("Offline", { status: 503 }))(),
    );
    return;
  }

  if (isContent(url.pathname)) {
    event.respondWith(
      (async () => {
        const hit = await caches.match(req, { ignoreVary: true });
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res.ok) {
            const cache = await caches.open(CONTENT_CACHE);
            await cache.put(req, res.clone());
          }
          return res;
        } catch {
          return new Response(JSON.stringify({ error: "offline" }), {
            status: 503,
            headers: { "content-type": "application/json" },
          });
        }
      })(),
    );
    return;
  }

  // Shell assets are immutable and content-hashed: cache first, and fall back
  // to the network for anything this build did not precache.
  event.respondWith(
    (async () => {
      const hit = await caches.match(req, { ignoreVary: true });
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res.ok && res.type !== "opaque") {
          const cache = await caches.open(SHELL_CACHE);
          await cache.put(req, res.clone());
        }
        return res;
      } catch {
        return new Response("Offline", { status: 503 });
      }
    })(),
  );
});

/* ---------- bulk content download, driven by the page ---------- */

/** The build's hash of a file: the first ten hex digits of its SHA-256. */
async function digest(res) {
  if (!res) return undefined;
  const hash = await crypto.subtle.digest("SHA-256", await res.arrayBuffer());
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 10);
}

/**
 * A manifest from the saved copy if there is one, else the network. Saved
 * manifests are safe to trust because pruneContent() drops any a deploy
 * changed; and reading them first is what lets the status be right offline,
 * where it used to report nothing saved because the lists could not be fetched.
 */
async function manifest(url) {
  const cache = await caches.open(CONTENT_CACHE);
  const res = (await cache.match(url, { ignoreVary: true })) ?? (await fetch(url, { cache: "no-cache" }));
  return res.ok ? res.json() : null;
}

async function contentUrls() {
  const urls = [];
  for (const tr of ["kjv", "web", "bcp1928"]) {
    const list = `${BASE}bible/${tr}/manifest.json`;
    try {
      const books = await manifest(list);
      if (!books) continue;
      urls.push(list);
      for (const b of books) urls.push(`${BASE}bible/${tr}/${b.id}.json`);
    } catch {
      /* a translation that cannot be listed is simply skipped */
    }
  }
  for (const kind of ["homilies", "confessions", "readings"]) {
    const list = `${BASE}${kind}/manifest.json`;
    try {
      const items = await manifest(list);
      if (!items) continue;
      urls.push(list);
      for (const item of items) urls.push(`${BASE}${kind}/${item.id}.json`);
    } catch {
      /* likewise */
    }
  }
  return urls;
}

async function post(message) {
  for (const client of await self.clients.matchAll({ includeUncontrolled: true })) {
    client.postMessage(message);
  }
}

let downloading = false;

async function cacheContent() {
  if (downloading) return;
  downloading = true;
  try {
    const cache = await caches.open(CONTENT_CACHE);
    // Remember that the reader asked, so a copy an update thins is topped up.
    await cache.put(SAVED, new Response("1"));
    const urls = await contentUrls();
    // Resume rather than restart: a run killed halfway used to leave a
    // half-filled cache that nothing recorded or retried.
    const missing = [];
    for (const url of urls) {
      if (!(await cache.match(url, { ignoreVary: true }))) missing.push(url);
    }

    let done = 0;
    await post({ type: "OFFLINE_PROGRESS", done: 0, total: missing.length });
    for (let i = 0; i < missing.length; i += 10) {
      await Promise.all(
        missing.slice(i, i + 10).map(async (url) => {
          try {
            // no-cache: revalidate, so a file fetched just after a deploy
            // cannot come back as the old copy from the HTTP cache.
            const res = await fetch(url, { cache: "no-cache" });
            if (res.ok) await cache.put(url, res);
          } catch {
            /* one missing file must not abort the run */
          }
          done += 1;
        }),
      );
      await post({ type: "OFFLINE_PROGRESS", done, total: missing.length });
    }
    await post({ type: "OFFLINE_READY", ...(await status()) });
  } finally {
    downloading = false;
  }
}

async function status() {
  const urls = await contentUrls();
  const cache = await caches.open(CONTENT_CACHE);
  let cached = 0;
  for (const url of urls) if (await cache.match(url, { ignoreVary: true })) cached += 1;
  return { cached, total: urls.length, ready: urls.length > 0 && cached === urls.length };
}

self.addEventListener("message", (event) => {
  const type = event.data && event.data.type;
  if (type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (type === "CACHE_CONTENT") {
    event.waitUntil(cacheContent());
  } else if (type === "OFFLINE_STATUS") {
    event.waitUntil(
      (async () => {
        const s = await status();
        await post({ type: "OFFLINE_STATUS", ...s });
        // The page asks on every launch. If the reader saved everything and an
        // update (or the browser) has since taken some away, fetch just that.
        const cache = await caches.open(CONTENT_CACHE);
        if (!s.ready && s.total > 0 && self.navigator.onLine && (await cache.match(SAVED))) {
          await cacheContent();
        }
      })(),
    );
  } else if (type === "VERSION") {
    // Answered on the channel the page sent, so it can ask any worker:
    // the one in control, or one waiting to take over.
    if (event.ports[0]) event.ports[0].postMessage({ build: BUILD ?? null, date: DATE ?? null, release: RELEASE ?? null });
  } else if (type === "CLEAR_CONTENT") {
    event.waitUntil(
      caches.delete(CONTENT_CACHE).then(() => post({ type: "OFFLINE_STATUS", cached: 0, total: 0, ready: false })),
    );
  }
});
