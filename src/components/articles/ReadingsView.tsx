import { useCallback, useEffect, useState } from "react";
import { DocumentReader } from "@/components/articles/DocumentReader";
import { Notice } from "@/components/ui/notice";
import { Segmented } from "@/components/ui/segmented";
import { getCollect } from "@/data/collects";
import { PROPERS_1928 } from "@/data/propers-1928";
import {
  loadReading,
  loadReadingCatalog,
  matchesReadingFilter,
  readingCredit,
  readingHeading,
  readingTraditionLabel,
  type Reading,
  type ReadingMeta,
} from "@/lib/office/readings";
import type { ReadingFilter, ReadingTraditionScope } from "@/lib/office/types";
import { useSetting } from "@/lib/office/use-setting";
import { useLoaded } from "@/lib/use-loaded";
import { cn } from "@/lib/utils";

const DAY_ORDER = Object.keys(PROPERS_1928);

const TRADITION_ORDER: Record<ReadingTraditionScope, number> = {
  both: 0,
  traditional: 1,
  "anglo-catholic": 2,
};

/** The day or the psalm a Reading is for, as it is listed. */
function readingFor(r: Pick<ReadingMeta, "uses" | "scripture">): string {
  const gospel = r.uses.find((u) => u.startsWith("gospel:"));
  if (gospel) return getCollect(gospel.slice("gospel:".length))?.title ?? r.scripture;
  return r.scripture;
}

/** Where a Reading stands in the list: the days in the order of the year, then the psalms in order. */
function rank(r: ReadingMeta): [number, number, number] {
  const gospel = r.uses.find((u) => u.startsWith("gospel:"));
  if (gospel) return [0, DAY_ORDER.indexOf(gospel.slice("gospel:".length)), 0];
  const psalm = r.uses.find((u) => u.startsWith("psalm:"))?.slice("psalm:".length) ?? "";
  const [n, verses] = psalm.split(":");
  return [1, Number(n) || 999, Number(verses?.split("-")[0]) || 0];
}

function byRank(a: ReadingMeta, b: ReadingMeta): number {
  const [x, y] = [rank(a), rank(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || TRADITION_ORDER[a.tradition] - TRADITION_ORDER[b.tradition];
}

const FILTER_OPTIONS: readonly { id: ReadingFilter; label: string }[] = [
  { id: "traditional", label: "Traditional" },
  { id: "anglo-catholic", label: "Anglo-Catholic" },
  { id: "all", label: "All" },
];

const GROUPS = [
  {
    kicker: "On the Gospel",
    title: "Sundays and Holy Days",
    blurb: "A homily on the day’s Gospel, read at Morning Prayer.",
    gospel: true,
  },
  {
    kicker: "On the Psalms",
    title: "The Psalter",
    blurb: "A commentary on one of the day’s appointed psalms, read on weekdays.",
    gospel: false,
  },
] as const;

export function ReadingsView({
  fontClass,
  readingId,
  onOpen,
}: {
  fontClass: string;
  readingId: string | null;
  onOpen: (id: string | null) => void;
}) {
  const [settingTradition] = useSetting("readingTradition");
  const [filter, setFilter] = useState<ReadingFilter>(settingTradition);
  useEffect(() => {
    setFilter(settingTradition);
  }, [settingTradition]);

  const catalog = useLoaded(loadReadingCatalog);
  const load = useCallback(() => loadReading(readingId ?? ""), [readingId]);
  const reading = useLoaded(readingId ? load : null);

  if (readingId) {
    return (
      <DocumentReader<Reading>
        fontClass={fontClass}
        loaded={reading}
        notices={{
          loading: "Loading this Reading…",
          failed: "This Reading could not be loaded. It may not be saved for offline use yet.",
          missing: "There is no such Reading here.",
        }}
        back={{ label: "Readings", name: "Back to the Readings" }}
        onBack={() => onOpen(null)}
        kicker={(r) => readingFor(r)}
        source={(r) => `${r.author} · ${readingHeading(r)}`}
        footer={(r) => readingCredit(r)}
        partId="reading-part"
      />
    );
  }

  return (
    <main className={cn("office-prose mx-auto max-w-2xl px-5 py-10 pb-32", fontClass)}>
      <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-3">
        From the Fathers, the Reformers and the English divines
      </p>
      <p className="rubric text-center mb-6">
        Read after the Creed whenever A Reading is turned on in Settings. Every passage comes from a
        public-domain edition or translation published before 1931.
      </p>
      <div className="mb-10 flex justify-center">
        <Segmented
          look="panel"
          value={filter}
          onChange={setFilter}
          options={FILTER_OPTIONS}
        />
      </div>

      {catalog.state === "loading" ? (
        <Notice>Loading the Readings…</Notice>
      ) : catalog.state === "failed" ? (
        <Notice failed>The Readings could not be loaded. They may not be saved for offline use yet.</Notice>
      ) : (
        GROUPS.map((group) => {
          const items = catalog.value
            .filter(
              (r) =>
                r.uses.some((u) => u.startsWith("gospel:")) === group.gospel &&
                matchesReadingFilter(r.tradition, filter),
            )
            .sort(byRank);
          return (
            <section key={group.title} className="mb-12">
              <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric mb-1">{group.kicker}</p>
              <h2 className="font-display text-2xl text-balance mb-2">{group.title}</h2>
              <p className="rubric mb-5">{group.blurb}</p>
              <div className="space-y-1">
                {items.map((r) => {
                  const tag = filter === "all" ? readingTraditionLabel(r.tradition) : null;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onOpen(r.id)}
                      className="w-full text-left min-h-11 px-3 py-2 rounded-[var(--radius-md)] hover:bg-paper-deep"
                    >
                      <span className="block font-ui text-xs tracking-[0.14em] uppercase text-rubric">
                        {readingFor(r)}
                      </span>
                      <span className="font-display text-lg leading-snug">{r.title}</span>
                      <span className="block font-ui text-xs text-muted mt-0.5">
                        {tag ? `${r.author} · ${tag}` : r.author}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })
      )}
    </main>
  );
}
