export function registerOffline() {
  if (typeof window === "undefined") return;
  if (!("serviceWorker" in navigator)) return;
  const sw = "/sw.js";
  void navigator.serviceWorker.register(sw).then((reg) => {
    const worker = reg.active ?? reg.installing ?? reg.waiting;
    worker?.postMessage({ type: "PRECACHE_BIBLE" });
  }).catch(() => {
    // Offline support is best-effort; the office still works online.
  });
}
