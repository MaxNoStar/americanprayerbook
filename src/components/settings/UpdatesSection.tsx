import { Check, CloudOff, RefreshCw, TriangleAlert } from "lucide-react";
import { madeOn } from "@/lib/office/update-prompt";
import type { useOffline } from "@/lib/office/use-offline";
import { Section } from "./controls";

const BUTTON =
  "mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 font-ui text-sm transition-[background-color,border-color,color,opacity,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50";

/**
 * Which version this is, and a way to get the next one. Pinned to an iPhone's
 * Home Screen the book has no reload, and reinstalling it to update — the only
 * way there was — also wiped every setting.
 */
export function UpdatesSection({ offline }: { offline: ReturnType<typeof useOffline> }) {
  const { status, version, check, checkNow, update } = offline;
  const { supported, registered, updateReady } = status;
  const date = madeOn(version?.date ?? null);

  return (
    <Section title="Updates">
      <div className="mt-2">
        {!supported || !registered ? (
          <p className="text-xs text-muted leading-relaxed">
            In this browser, reloading the page automatically loads the latest version.
          </p>
        ) : (
          <>
            {version ? (
              <p className="font-ui text-sm text-ink" data-testid="app-version">
                {[
                  version.release ? `Version ${version.release}` : "Version",
                  date ? `of ${date}` : null,
                ]
                  .filter(Boolean)
                  .join(" ")}
                <span className="text-muted"> · {version.build.slice(0, 7)}</span>
              </p>
            ) : null}

            {updateReady ? (
              <>
                <p className="mt-2 font-ui text-sm text-ink" role="status">
                  A new version is ready.
                </p>
                <button
                  type="button"
                  onClick={update}
                  className={`${BUTTON} bg-rubric text-accent-fg hover:opacity-90`}
                >
                  <RefreshCw className="size-4" aria-hidden />
                  Reload with the new version
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void checkNow()}
                  disabled={check === "checking"}
                  className={`${BUTTON} border border-rule/40 bg-paper-deep/50 text-ink hover:border-rule/75 hover:bg-paper-deep/80 md:border-rule/50`}
                >
                  <RefreshCw
                    className={`size-4 ${check === "checking" ? "animate-spin" : ""}`}
                    aria-hidden
                  />
                  {check === "checking" ? "Checking…" : "Check for a new version"}
                </button>
                <p
                  className="mt-2 flex min-h-5 items-center gap-2 font-ui text-sm text-ink"
                  aria-live="polite"
                >
                  {check === "current" ? (
                    <>
                      <Check className="size-4 text-rubric" aria-hidden />
                      You have the newest version.
                    </>
                  ) : check === "offline" ? (
                    <>
                      <CloudOff className="size-4 text-muted" aria-hidden />
                      This device is offline. Try again once it is connected.
                    </>
                  ) : check === "failed" ? (
                    <>
                      <TriangleAlert className="size-4 text-muted" aria-hidden />
                      The site could not be reached. Try again later.
                    </>
                  ) : null}
                </p>
              </>
            )}

            <p className="mt-2 text-xs text-muted leading-relaxed">
              Updating keeps your settings, prayer lists, and saved offline texts, and refreshes
              only files that changed.
            </p>
          </>
        )}
      </div>
    </Section>
  );
}
