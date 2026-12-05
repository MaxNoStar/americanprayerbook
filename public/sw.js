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
 *             re-downloading ~13 MB on every release is not acceptable
 */
const PRECACHE = self.__PRECACHE__;
const BUILD = self.__BUILD__;
const BASE = self.__BASE__;

const SHELL_CACHE = `daily-office-shell-${BUILD}`;
const CONTENT_CACHE = "daily-office-content-v1";

const INDEX = `${BASE}index.html`;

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
      await self.clients.claim();
    })(),
  );
});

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

async function contentUrls() {
  const urls = [];
  for (const tr of ["kjv", "web", "bcp1928"]) {
    const manifest = `${BASE}bible/${tr}/manifest.json`;
    try {
      const res = await fetch(manifest);
      if (!res.ok) continue;
      urls.push(manifest);
      for (const b of await res.clone().json()) urls.push(`${BASE}bible/${tr}/${b.id}.json`);
    } catch {
      /* a translation that cannot be listed is simply skipped */
    }
  }
  for (const kind of ["homilies", "confessions", "readings"]) {
    const manifest = `${BASE}${kind}/manifest.json`;
    try {
      const res = await fetch(manifest);
      if (!res.ok) continue;
      urls.push(manifest);
      for (const item of await res.clone().json()) urls.push(`${BASE}${kind}/${item.id}.json`);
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
    const urls = await contentUrls();
    // Resume rather than restart: a run killed halfway used to leave a
    // half-filled cache that nothing recorded or retried.
    const missing = [];
    for (const url of urls) {
      if (!(await cache.match(url, { ignoreVary: true }))) missing.push(url);
    }

    let done = 0;
    await post({ type: "OFFLINE_PROGRESS", done: 0, total: missing.length });
    for (let i = 0; i < missing.length; i += 6) {
      await Promise.all(
        missing.slice(i, i + 6).map(async (url) => {
          try {
            const res = await fetch(url);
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
    event.waitUntil(status().then((s) => post({ type: "OFFLINE_STATUS", ...s })));
  } else if (type === "CLEAR_CONTENT") {
    event.waitUntil(
      caches.delete(CONTENT_CACHE).then(() => post({ type: "OFFLINE_STATUS", cached: 0, total: 0, ready: false })),
    );
  }
});
