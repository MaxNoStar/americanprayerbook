import { asset } from "../base-path.ts";

export type OfflineStatus = {
  /** Service workers need a secure context: HTTPS, or localhost. */
  supported: boolean;
  registered: boolean;
  cached: number;
  total: number;
  ready: boolean;
  downloading: boolean;
  /** A newer build is installed and waiting for a reload. */
  updateReady: boolean;
  /** Whether the browser promised not to evict the cache under pressure. */
  persisted: boolean;
};

export const INITIAL_STATUS: OfflineStatus = {
  supported: typeof navigator !== "undefined" && "serviceWorker" in navigator,
  registered: false,
  cached: 0,
  total: 0,
  ready: false,
  downloading: false,
  updateReady: false,
  persisted: false,
};

let registration: ServiceWorkerRegistration | null = null;

export async function registerOffline(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
  if (registration) return registration;
  try {
    registration = await navigator.serviceWorker.register(asset("sw.js"), {
      scope: asset(""),
      // Always ask the server for sw.js. Pages sends max-age=600, and a check
      // answered from the HTTP cache would report "newest" when it is not.
      updateViaCache: "none",
    });
    return registration;
  } catch {
    // Offline support is best-effort — over plain http on a LAN address there
    // is no secure context and no worker, and the office still works online.
    return null;
  }
}

function post(message: unknown) {
  navigator.serviceWorker.controller?.postMessage(message);
}

export function requestStatus() {
  post({ type: "OFFLINE_STATUS" });
}

export function downloadForOffline() {
  post({ type: "CACHE_CONTENT" });
}

export function clearOfflineContent() {
  post({ type: "CLEAR_CONTENT" });
}

/** What a check for a new version found. */
export type UpdateCheck = "current" | "ready" | "offline" | "failed";

/** The parts of a registration a check uses, so tests can stand one in. */
type Registration = Pick<ServiceWorkerRegistration, "active" | "installing" | "waiting" | "update">;

/**
 * Whether a new version is waiting to take over from the one running.
 *
 * On a first visit there is nothing running, and the first worker passes
 * through "waiting" for a moment on its way to becoming active. That is the
 * book being saved for the first time, not a new version of it: on a phone,
 * where saving takes some seconds, it used to raise the update notice at once.
 */
export function hasUpdateWaiting(reg: Pick<Registration, "active" | "waiting"> | null): boolean {
  return !!reg?.waiting && !!reg.active && reg.active !== reg.waiting;
}

/**
 * Ask the server whether there is a newer build, and wait until it is
 * installed and ready to take over. A Home Screen app on iOS is resumed far
 * more often than it is reloaded, so the browser's own check seldom runs and
 * the reader had no way to get a new version short of reinstalling.
 *
 * GitHub Pages serves the site as plain files: this fetches the site's own
 * sw.js, as the browser itself does on launch, and uses no API.
 *
 * A build already waiting is ready, and the server is not asked, unless
 * `pastWaiting` is set: the daily look asks all the same, for the reader may
 * have put the waiting build off, and a newer one would take its place.
 */
export async function checkForUpdate(
  reg: Registration | null,
  {
    timeout = 60_000,
    online = () => globalThis.navigator?.onLine ?? true,
    pastWaiting = false,
  } = {},
): Promise<UpdateCheck> {
  if (!reg) return "failed";
  if (hasUpdateWaiting(reg) && !pastWaiting) return "ready";
  // Say so at once, rather than after a network timeout.
  if (!online()) return hasUpdateWaiting(reg) ? "ready" : "offline";
  try {
    await reg.update();
  } catch {
    if (hasUpdateWaiting(reg)) return "ready";
    return online() ? "failed" : "offline";
  }
  const worker = reg.installing;
  if (!worker) return hasUpdateWaiting(reg) ? "ready" : "current";
  // With nothing running yet, the worker installing is the book's first, and
  // the newest there is.
  const found: UpdateCheck = reg.active ? "ready" : "current";

  return new Promise<UpdateCheck>((resolve) => {
    const settle = (result: UpdateCheck) => {
      clearTimeout(timer);
      worker.removeEventListener("statechange", onChange);
      resolve(result);
    };
    const onChange = () => {
      if (worker.state === "installed" || worker.state === "activated") settle(found);
      else if (worker.state === "redundant") settle(hasUpdateWaiting(reg) ? "ready" : "failed");
    };
    const timer = setTimeout(() => settle("failed"), timeout);
    worker.addEventListener("statechange", onChange);
    onChange();
  });
}

/** The build a worker carries, the day it was made, and its release number. */
export type Version = { build: string; date: string | null; release: string | null };

/** Ask a worker which build it is, over a channel of its own. */
export function workerVersion(worker: ServiceWorker | null | undefined, timeout = 3000): Promise<Version | null> {
  if (!worker || typeof MessageChannel === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(null), timeout);
    channel.port1.onmessage = (event: MessageEvent) => {
      clearTimeout(timer);
      channel.port1.close();
      const data = event.data as { build?: unknown; date?: unknown; release?: unknown } | undefined;
      resolve(
        typeof data?.build === "string"
          ? {
              build: data.build,
              date: typeof data.date === "string" ? data.date : null,
              release: typeof data.release === "string" ? data.release : null,
            }
          : null,
      );
    };
    worker.postMessage({ type: "VERSION" }, [channel.port2]);
  });
}

/**
 * Let the waiting build take over, then reload into it. Settings live in
 * localStorage and saved texts in the content cache; neither is touched.
 */
export function applyUpdate(
  reg: Pick<ServiceWorkerRegistration, "waiting"> | null,
  {
    reload = () => window.location.reload(),
    container = globalThis.navigator?.serviceWorker as Pick<EventTarget, "addEventListener"> | undefined,
    fallback = 4000,
  } = {},
): boolean {
  const waiting = reg?.waiting;
  if (!waiting) return false;
  let done = false;
  const once = () => {
    if (done) return;
    done = true;
    reload();
  };
  // Listen first: the new worker can take control as soon as it is asked.
  container?.addEventListener("controllerchange", once, { once: true });
  waiting.postMessage({ type: "SKIP_WAITING" });
  // And do not rely on the event alone; reloading is safe either way, as the
  // next navigation goes to whichever worker is active.
  setTimeout(once, fallback);
  return true;
}

/**
 * Ask the browser to keep the cache. Without this ~12 MB of scripture is
 * evictable under storage pressure, and "works offline" quietly stops being
 * true weeks later.
 */
export async function requestPersistence(): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return false;
  try {
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function estimateUsage(): Promise<number | null> {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) return null;
  try {
    return (await navigator.storage.estimate()).usage ?? null;
  } catch {
    return null;
  }
}
