import { Check, CloudOff, RefreshCw, TriangleAlert } from "lucide-react";
import type { useOffline } from "@/lib/office/use-offline";

/** "2026-12-05" → "December 5, 2026", read as a local date. */
function madeOn(date: string | null): string | null {
  const m = date?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const BUTTON =
  "mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] px-3 font-ui text-sm disabled:opacity-50";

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
    <section className="mt-8 border-t border-rule/60 pt-5">
      <p className="kicker mb-3">Updates</p>

      {!supported || !registered ? (
        <p className="text-xs text-muted leading-relaxed">
          In this browser the newest version is loaded whenever the page is reloaded.
        </p>
      ) : (
        <>
          {version ? (
            <p className="font-ui text-sm text-ink" data-testid="app-version">
              {[version.release ? `Version ${version.release}` : "Version", date ? `of ${date}` : null]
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
              <button type="button" onClick={update} className={`${BUTTON} bg-rubric text-accent-fg`}>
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
                className={`${BUTTON} bg-paper-deep text-ink`}
              >
                <RefreshCw className={`size-4 ${check === "checking" ? "animate-spin" : ""}`} aria-hidden />
                {check === "checking" ? "Checking…" : "Check for a new version"}
              </button>
              <p className="mt-2 flex min-h-5 items-center gap-2 font-ui text-sm text-ink" aria-live="polite">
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
            An update keeps the settings, the prayer lists and everything saved for offline use. Any
            text that has been corrected is fetched again.
          </p>
        </>
      )}
    </section>
  );
}
