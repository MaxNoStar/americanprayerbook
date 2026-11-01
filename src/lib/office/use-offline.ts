import { useCallback, useEffect, useRef, useState } from "react";
import {
  applyUpdate,
  clearOfflineContent,
  downloadForOffline,
  estimateUsage,
  INITIAL_STATUS,
  registerOffline,
  requestPersistence,
  requestStatus,
  type OfflineStatus,
} from "./offline";

/**
 * Registers the worker and tracks how much of the office is saved on this
 * device. The bulk download is deliberately *not* started automatically: it is
 * around 12 MB, and firing that on every load — as the old code did, with no
 * progress and no way to decline — is not a reasonable thing to do to someone
 * on a phone.
 */
export function useOffline() {
  const [status, setStatus] = useState<OfflineStatus>(INITIAL_STATUS);
  const [usage, setUsage] = useState<number | null>(null);
  const reg = useRef<ServiceWorkerRegistration | null>(null);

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

      await navigator.serviceWorker.ready;
      if (live) requestStatus();
    });

    return () => {
      live = false;
      navigator.serviceWorker.removeEventListener("message", onMessage);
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

  const update = useCallback(() => {
    applyUpdate(reg.current);
    // The new worker takes over on the next navigation.
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), {
      once: true,
    });
  }, []);

  return { status, usage, download, clear, update };
}
