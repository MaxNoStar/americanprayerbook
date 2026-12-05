import { useCallback, useEffect, useRef, useState } from "react";
import {
  applyUpdate,
  checkForUpdate,
  clearOfflineContent,
  downloadForOffline,
  estimateUsage,
  INITIAL_STATUS,
  registerOffline,
  requestPersistence,
  requestStatus,
  workerVersion,
  type OfflineStatus,
  type UpdateCheck,
  type Version,
} from "./offline";

/** How often the app looks for a new version by itself, while it is in use. */
const QUIET_CHECK_EVERY = 60 * 60 * 1000;

/**
 * Registers the worker and tracks how much of the office is saved on this
 * device. The bulk download is deliberately *not* started automatically: it is
 * around 12 MB, and firing that on every load — as the old code did, with no
 * progress and no way to decline — is not a reasonable thing to do to someone
 * on a phone. Once the reader has saved it, though, the worker keeps that copy
 * whole, fetching again only the texts an update changed.
 *
 * Also says which version is running, and checks for a newer one.
 */
export function useOffline() {
  const [status, setStatus] = useState<OfflineStatus>(INITIAL_STATUS);
  const [usage, setUsage] = useState<number | null>(null);
  const [version, setVersion] = useState<Version | null>(null);
  const [check, setCheck] = useState<"idle" | "checking" | UpdateCheck>("idle");
  const reg = useRef<ServiceWorkerRegistration | null>(null);
  const lastCheck = useRef(0);

  useEffect(() => {
    let live = true;
    if (!INITIAL_STATUS.supported) return;

    const onMessage = (event: MessageEvent) => {
      const data = event.data as
        | { type: "OFFLINE_PROGRESS"; done: number; total: number }
        | { type: "OFFLINE_READY" | "OFFLINE_STATUS"; cached: number; total: number; ready: boolean }
        | undefined;
      if (!data || !live) return;

      if (data.type === "OFFLINE_PROGRESS") {
        setStatus((s) => ({ ...s, downloading: data.done < data.total, cached: data.done, total: data.total }));
      } else if (data.type === "OFFLINE_READY" || data.type === "OFFLINE_STATUS") {
        setStatus((s) => ({ ...s, downloading: false, cached: data.cached, total: data.total, ready: data.ready }));
        void estimateUsage().then((u) => live && setUsage(u));
      }
    };

    navigator.serviceWorker.addEventListener("message", onMessage);

    // A Home Screen app is mostly resumed, not reloaded, and the browser only
    // looks for a new version on a load. So look on launch and whenever the
    // app comes back to the front, at most once an hour, and say nothing: the
    // Updates section in Settings shows what was found.
    const quietCheck = () => {
      const registration = reg.current;
      if (!registration || document.visibilityState !== "visible") return;
      if (Date.now() - lastCheck.current < QUIET_CHECK_EVERY) return;
      lastCheck.current = Date.now();
      void checkForUpdate(registration).then((result) => {
        if (result === "ready" && live) setStatus((s) => ({ ...s, updateReady: true }));
      });
    };
    document.addEventListener("visibilitychange", quietCheck);

    void registerOffline().then(async (registration) => {
      if (!live) return;
      reg.current = registration;
      setStatus((s) => ({ ...s, registered: !!registration }));
      if (!registration) return;

      const persisted = await requestPersistence();
      if (live) setStatus((s) => ({ ...s, persisted }));

      const notifyWaiting = () => {
        if (registration.waiting && live) setStatus((s) => ({ ...s, updateReady: true }));
      };
      notifyWaiting();
      registration.addEventListener("updatefound", () => {
        registration.installing?.addEventListener("statechange", notifyWaiting);
      });

      const active = await navigator.serviceWorker.ready;
      if (!live) return;
      requestStatus();
      const running = await workerVersion(navigator.serviceWorker.controller ?? active.active);
      if (live) setVersion(running);
      quietCheck();
    });

    return () => {
      live = false;
      navigator.serviceWorker.removeEventListener("message", onMessage);
      document.removeEventListener("visibilitychange", quietCheck);
    };
  }, []);

  const download = useCallback(() => {
    setStatus((s) => ({ ...s, downloading: true }));
    downloadForOffline();
  }, []);

  const clear = useCallback(() => {
    clearOfflineContent();
    setUsage(null);
  }, []);

  const checkNow = useCallback(async () => {
    setCheck("checking");
    lastCheck.current = Date.now();
    const result = await checkForUpdate(reg.current);
    setCheck(result);
    if (result === "ready") setStatus((s) => ({ ...s, updateReady: true }));
  }, []);

  /** Reload into the waiting build; settings and saved texts are kept. */
  const update = useCallback(() => {
    applyUpdate(reg.current);
  }, []);

  return { status, usage, version, check, download, clear, update, checkNow };
}
