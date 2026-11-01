import { asset } from "@/lib/base-path";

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

export function applyUpdate(reg: ServiceWorkerRegistration | null) {
  reg?.waiting?.postMessage({ type: "SKIP_WAITING" });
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
