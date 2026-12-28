import { useCallback } from "react";
import { DocumentReader } from "@/components/articles/DocumentReader";
import { Notice } from "@/components/ui/notice";
import { CONFESSIONS_PREFACE } from "@/data/confessions";
import { loadConfession, loadConfessionCatalog } from "@/lib/office/confessions";
import { useLoaded } from "@/lib/use-loaded";
import { cn } from "@/lib/utils";

export function ConfessionsView({
  fontClass,
  confessionId,
  onOpen,
}: {
  fontClass: string;
  confessionId: string | null;
  onOpen: (id: string | null) => void;
}) {
  const catalog = useLoaded(loadConfessionCatalog);
  const load = useCallback(() => loadConfession(confessionId ?? ""), [confessionId]);
  const doc = useLoaded(confessionId ? load : null);

  if (confessionId) {
    return (
      <DocumentReader
        fontClass={fontClass}
        loaded={doc}
        notices={{
          loading: "Loading this confession…",
          failed: "This confession could not be loaded. It may not be saved for offline use yet.",
          missing: "There is no such confession here.",
        }}
        back={{ label: "Confessions", name: "Back to the confessions" }}
        onBack={() => onOpen(null)}
        kicker={(c) => c.kicker}
        source={(c) => c.source}
        partId="confession-part"
        keepLines
      />
    );
  }

  return (
    <main className={cn("office-prose mx-auto max-w-2xl px-5 py-10 pb-32 print:py-0 print:pb-0", fontClass)}>
      <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-3">
        Confessions of the Reformation
      </p>
      <p className="rubric text-center mb-10">{CONFESSIONS_PREFACE}</p>

      {catalog.state === "loading" ? (
        <Notice>Loading the confessions…</Notice>
      ) : catalog.state === "failed" ? (
        <Notice failed>The confessions could not be loaded. They may not be saved for offline use yet.</Notice>
      ) : (
        <div className="space-y-1">
          {catalog.value.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onOpen(c.id)}
              className="w-full text-left min-h-11 px-3 py-2 rounded-[var(--radius-md)] hover:bg-paper-deep"
            >
              <span className="block font-ui text-xs tracking-[0.14em] uppercase text-rubric">
                {c.kicker}
              </span>
              <span className="font-display text-lg leading-snug">{c.title}</span>
              <span className="block font-ui text-xs text-muted mt-0.5">{c.blurb}</span>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
