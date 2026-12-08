import { useCallback, useEffect, useRef, useState } from "react";
import {
  applyUpdate,
  checkForUpdate,
  clearOfflineContent,
  downloadForOffline,
  estimateUsage,
  hasUpdateWaiting,
  INITIAL_STATUS,
  registerOffline,
  requestPersistence,
  requestStatus,
  workerVersion,
  type OfflineStatus,
  type UpdateCheck,
  type Version,
} from "./offline";
import { checkDue, lastChecked, markChecked, putOff, putOffBuild, shouldOffer } from "./update-prompt";

/**
 * Registers the worker and tracks how much of the office is saved on this
 * device. The bulk download is deliberately *not* started automatically: it is
 * around 12 MB, and firing that on every load — as the old code did, with no
 * progress and no way to decline — is not a reasonable thing to do to someone
 * on a phone. Once the reader has saved it, though, the worker keeps that copy
 * whole, fetching again only the texts an update changed.
 *
 * Also says which version is running, looks for a newer one once a day, and
 * offers one found that way in a notice (`offer`), until the reader either
 * takes it or puts it off.
 */
export function useOffline() {
  const [status, setStatus] = useState<OfflineStatus>(INITIAL_STATUS);
  const [usage, setUsage] = useState<number | null>(null);
  const [version, setVersion] = useState<Version | null>(null);
  const [check, setCheck] = useState<"idle" | "checking" | UpdateCheck>("idle");
  const [offer, setOffer] = useState<Version | null>(null);
  const reg = useRef<ServiceWorkerRegistration | null>(null);
  // While the reader checks by hand, Settings already shows what is found.
  const byHand = useRef(false);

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

    // A version that turned up by itself is offered in a notice, once: a
    // version the reader put off waits in Settings, and is not offered again.
    const offerWaiting = async (registration: ServiceWorkerRegistration) => {
      if (byHand.current || !hasUpdateWaiting(registration)) return;
      const waiting = await workerVersion(registration.waiting);
      if (!live || byHand.current || !shouldOffer(waiting?.build, putOffBuild())) return;
      setOffer(waiting);
    };

    // A Home Screen app is mostly resumed, not reloaded, and the browser only
    // looks for a new version on a load. So look on launch and whenever the
    // app comes back to the front, once a day. The day is kept on the device,
    // so that it holds from one launch to the next.
    const quietCheck = () => {
      const registration = reg.current;
      if (!registration || document.visibilityState !== "visible") return;
      if (!checkDue(lastChecked(), Date.now())) return;
      markChecked(Date.now());
      void checkForUpdate(registration, { pastWaiting: true }).then((result) => {
        if (result !== "ready" || !live) return;
        setStatus((s) => ({ ...s, updateReady: true }));
        void offerWaiting(registration);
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

      // A version already waiting at launch, or one the browser's own check
      // found as the page loaded. Not the first worker of a first visit,
      // which passes through waiting with nothing running before it.
      const notifyWaiting = () => {
        if (!hasUpdateWaiting(registration) || !live) return;
        setStatus((s) => ({ ...s, updateReady: true }));
        void offerWaiting(registration);
      };
      notifyWaiting();
      // The browser may have begun its own look before this page was ready.
      registration.installing?.addEventListener("statechange", notifyWaiting);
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
    byHand.current = true;
    markChecked(Date.now());
    try {
      const result = await checkForUpdate(reg.current);
      setCheck(result);
      if (result === "ready") setStatus((s) => ({ ...s, updateReady: true }));
    } finally {
      byHand.current = false;
    }
  }, []);

  /** Reload into the waiting build; settings and saved texts are kept. */
  const update = useCallback(() => {
    applyUpdate(reg.current);
  }, []);

  /** Put the offered version off. It stays in Settings, and is not offered again. */
  const later = useCallback(() => {
    if (offer) putOff(offer.build);
    setOffer(null);
  }, [offer]);

  return { status, usage, version, check, offer, download, clear, update, later, checkNow };
}
