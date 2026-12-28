import { Check, CloudDownload, HardDrive } from "lucide-react";
import type { useOffline } from "@/lib/office/use-offline";
import { Section } from "./controls";

function mb(bytes: number | null): string {
  if (bytes === null) return "";
  return `${(bytes / 1024 / 1024).toFixed(0)} MB`;
}

/**
 * Says plainly whether the office can be prayed without a connection, and lets
 * the reader decide when to spend the ~13 MB. It used to download silently on
 * every load with no progress and no way to tell whether you were safe to lose
 * signal.
 */
export function OfflineSection({ offline }: { offline: ReturnType<typeof useOffline> }) {
  const { status, usage, download, clear } = offline;
  const { supported, registered, cached, total, ready, downloading, persisted } = status;

  const pct = total > 0 ? Math.round((cached / total) * 100) : 0;

  return (
    <Section title="Offline">
      <div className="mt-2">
        {!supported || !registered ? (
          <p className="text-xs text-muted leading-relaxed">
            Offline saving isn’t available here. It requires a browser with service workers over
            HTTPS or localhost.
          </p>
        ) : (
          <>
            <p className="flex items-center gap-2 font-ui text-sm text-ink">
              {ready ? (
                <>
                  <Check className="size-4 text-rubric" aria-hidden />
                  Ready to pray offline
                </>
              ) : downloading ? (
                <>
                  <CloudDownload className="size-4 animate-pulse text-rubric" aria-hidden />
                  Saving… {pct}%
                </>
              ) : (
                <>
                  <HardDrive className="size-4 text-muted" aria-hidden />
                  The office is saved; scripture is not
                </>
              )}
            </p>

            {downloading || (total > 0 && !ready) ? (
              <div
                className="mt-2 h-1 w-full overflow-hidden rounded-full bg-paper-deep"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Saving for offline use"
              >
                <div
                  className="h-full bg-rubric transition-[width]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            ) : null}

            <p className="mt-3 text-xs text-muted leading-relaxed">
              The offices, psalter, kalendar, and hymnal are already saved on this device. The
              Bible, Homilies, Confessions, and Readings take about 13 MB more and download only
              when you ask.
              {usage !== null ? ` The app currently uses ${mb(usage)} on this device.` : ""}
              {persisted ? " This device has been asked to keep it." : ""}
            </p>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={download}
                disabled={downloading || ready}
                className="min-h-11 flex-1 rounded-full border border-rule/40 bg-paper-deep/50 px-4 font-ui text-sm text-ink transition-[background-color,border-color,transform] duration-150 hover:border-rule/75 hover:bg-paper-deep/80 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 md:border-rule/50"
              >
                {ready ? "Everything is saved" : "Save everything for offline"}
              </button>
              {cached > 0 ? (
                <button
                  type="button"
                  onClick={clear}
                  className="min-h-11 rounded-full border border-transparent px-4 font-ui text-sm text-muted transition-[background-color,border-color,color,transform] duration-150 hover:border-rule/45 hover:bg-paper-deep/50 hover:text-ink active:scale-[0.98]"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </>
        )}
      </div>
    </Section>
  );
}
