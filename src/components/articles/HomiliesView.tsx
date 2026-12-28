import { useCallback } from "react";
import { DocumentReader } from "@/components/articles/DocumentReader";
import { Notice } from "@/components/ui/notice";
import { HOMILIES_PREFACE, HOMILY_BOOKS } from "@/data/homilies";
import { loadHomily, loadHomilyCatalog, roman } from "@/lib/office/homilies";
import { useLoaded } from "@/lib/use-loaded";
import { cn } from "@/lib/utils";

export function HomiliesView({
  fontClass,
  homilyId,
  onOpen,
}: {
  fontClass: string;
  homilyId: string | null;
  onOpen: (id: string | null) => void;
}) {
  const catalog = useLoaded(loadHomilyCatalog);
  const load = useCallback(() => loadHomily(homilyId ?? ""), [homilyId]);
  const homily = useLoaded(homilyId ? load : null);

  if (homilyId) {
    return (
      <DocumentReader
        fontClass={fontClass}
        loaded={homily}
        notices={{
          loading: "Loading this homily…",
          failed: "This homily could not be loaded. It may not be saved for offline use yet.",
          missing: "There is no such homily here.",
        }}
        back={{ label: "Homilies", name: "Back to the Homilies" }}
        onBack={() => onOpen(null)}
        kicker={(h) => `${h.book === 1 ? "The First Book" : "The Second Book"} · Homily ${roman(h.n)}`}
        partId="homily-part"
      />
    );
  }

  return (
    <main className={cn("office-prose mx-auto max-w-2xl px-5 py-10 pb-32 print:py-0 print:pb-0", fontClass)}>
      <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-3">
        Certain Sermons appointed to be read
      </p>
      <p className="rubric text-center mb-10">{HOMILIES_PREFACE}</p>

      {catalog.state === "loading" ? (
        <Notice>Loading the Homilies…</Notice>
      ) : catalog.state === "failed" ? (
        <Notice failed>The Homilies could not be loaded. They may not be saved for offline use yet.</Notice>
      ) : (
        HOMILY_BOOKS.map((book) => {
          const items = catalog.value.filter((h) => h.book === book.book);
          return (
            <section key={book.book} className="mb-12">
              <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mb-1">{book.kicker}</p>
              <h2 className="font-display text-2xl text-balance mb-2">{book.title}</h2>
              <p className="rubric mb-5">{book.blurb}</p>
              <div className="space-y-1">
                {items.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onOpen(h.id)}
                    className="w-full text-left min-h-11 px-3 py-2 rounded-[var(--radius-md)] hover:bg-paper-deep"
                  >
                    <span className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mr-2">
                      {roman(h.n)}
                    </span>
                    <span className="font-display text-lg leading-snug">{h.title}</span>
                    <span className="block font-ui text-xs text-muted mt-0.5">
                      {h.parts === 1 ? "One part" : `${h.parts} parts`}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          );
        })
      )}
    </main>
  );
}
