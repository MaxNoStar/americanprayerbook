/* Daily Office — cache the app shell and Bible texts so the office can be prayed offline. */
const CACHE = "daily-office-v8";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll([
      "/",
      "/favicon.svg",
      "/apple-touch-icon-v3.png",
      "/icon-192.png",
      "/icon-512-v3.png",
    ]).catch(() => undefined)),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "PRECACHE_BIBLE") {
    event.waitUntil(Promise.all([precacheBible(), precacheHomilies(), precacheConfessions()]));
  }
});

async function precacheBible() {
  const cache = await caches.open(CACHE);
  for (const tr of ["kjv", "web", "bcp1928"]) {
    const manUrl = `/bible/${tr}/manifest.json`;
    try {
      const res = await fetch(manUrl);
      if (!res.ok) continue;
      await cache.put(manUrl, res.clone());
      const books = await res.json();
      const urls = books.map((b) => `/bible/${tr}/${b.id}.json`);
      for (let i = 0; i < urls.length; i += 10) {
        const slice = urls.slice(i, i + 10);
        await Promise.all(
          slice.map(async (url) => {
            try {
              const r = await fetch(url);
              if (r.ok) await cache.put(url, r);
            } catch {
              /* skip a missing book */
            }
          }),
        );
      }
    } catch {
      /* try the other translation */
    }
  }
}

async function precacheHomilies() {
  const cache = await caches.open(CACHE);
  const manUrl = "/homilies/manifest.json";
  try {
    const res = await fetch(manUrl);
    if (!res.ok) return;
    await cache.put(manUrl, res.clone());
    const list = await res.json();
    const urls = list.map((h) => `/homilies/${h.id}.json`);
    for (let i = 0; i < urls.length; i += 8) {
      const slice = urls.slice(i, i + 8);
      await Promise.all(
        slice.map(async (url) => {
          try {
            const r = await fetch(url);
            if (r.ok) await cache.put(url, r);
          } catch {
            /* skip a missing homily */
          }
        }),
      );
    }
  } catch {
    /* homilies are optional if the cache fill fails */
  }
}

async function precacheConfessions() {
  const cache = await caches.open(CACHE);
  const manUrl = "/confessions/manifest.json";
  try {
    const res = await fetch(manUrl);
    if (!res.ok) return;
    await cache.put(manUrl, res.clone());
    const list = await res.json();
    const urls = list.map((c) => `/confessions/${c.id}.json`);
    for (let i = 0; i < urls.length; i += 6) {
      const slice = urls.slice(i, i + 6);
      await Promise.all(
        slice.map(async (url) => {
          try {
            const r = await fetch(url);
            if (r.ok) await cache.put(url, r);
          } catch {
            /* skip a missing confession */
          }
        }),
      );
    }
  } catch {
    /* confessions are optional if the cache fill fails */
  }
}

function bypass(url) {
  const path = url.pathname;
  if (path.startsWith("/__grok")) return true;
  if (path.startsWith("/@") || path.startsWith("/src/") || path.startsWith("/node_modules/")) return true;
  if (path.includes("vite") || url.search.includes("t=")) return true;
  if (path === "/manifest.webmanifest" || path.endsWith(".webmanifest")) return true;
  if (
    path.endsWith(".png") &&
    (path.includes("icon") || path.includes("apple-touch") || path.includes("favicon"))
  ) {
    return true;
  }
  return false;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (bypass(url)) return;

  event.respondWith(
    (async () => {
      const cached = await caches.match(req);
      const fetching = fetch(req)
        .then((res) => {
          if (res && res.ok && res.type !== "opaque") {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => undefined);

      if (cached) {
        event.waitUntil(fetching);
        return cached;
      }
      const net = await fetching;
      if (net) return net;
      if (req.mode === "navigate") {
        const fallback = await caches.match("/");
        if (fallback) return fallback;
      }
      return new Response("Offline", { status: 503, statusText: "Offline" });
    })(),
  );
});
