import { Check, CloudDownload, HardDrive, RefreshCw } from "lucide-react";
import type { useOffline } from "@/lib/office/use-offline";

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
  const { status, usage, download, clear, update } = offline;
  const { supported, registered, cached, total, ready, downloading, updateReady, persisted } = status;

  const pct = total > 0 ? Math.round((cached / total) * 100) : 0;

  return (
    <section className="mt-8 border-t border-rule/60 pt-5">
      <p className="kicker mb-3">Offline</p>

      {!supported || !registered ? (
        <p className="text-xs text-muted leading-relaxed">
          Saving for offline use is not available here. It needs a browser that supports service
          workers, on a page served over https or from localhost.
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
              <div className="h-full bg-rubric transition-[width]" style={{ width: `${pct}%` }} />
            </div>
          ) : null}

          <p className="mt-3 text-xs text-muted leading-relaxed">
            The prayers, psalter, kalendar and hymnal are already on this device. The three Bible
            translations, the Homilies, the Confessions and the Readings are about 13 MB more, and are
            only saved when you ask.
            {usage !== null ? ` Using ${mb(usage)} now.` : ""}
            {persisted ? " This device has been asked to keep it." : ""}
          </p>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={download}
              disabled={downloading || ready}
              className="min-h-11 flex-1 rounded-[var(--radius-md)] bg-paper-deep px-3 font-ui text-sm text-ink disabled:opacity-50"
            >
              {ready ? "Everything is saved" : "Save everything for offline"}
            </button>
            {cached > 0 ? (
              <button
                type="button"
                onClick={clear}
                className="min-h-11 rounded-[var(--radius-md)] px-3 font-ui text-sm text-muted"
              >
                Clear
              </button>
            ) : null}
          </div>

          {updateReady ? (
            <button
              type="button"
              onClick={update}
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-rubric px-3 font-ui text-sm text-accent-fg"
            >
              <RefreshCw className="size-4" aria-hidden />
              A new version is ready — reload
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}
