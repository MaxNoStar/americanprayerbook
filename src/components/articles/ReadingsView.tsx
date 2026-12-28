import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { DocumentReader } from "@/components/articles/DocumentReader";
import { Notice } from "@/components/ui/notice";
import { Segmented } from "@/components/ui/segmented";
import { COLLECTS } from "@/data/collects";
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
import { BOOK_NAMES } from "@/lib/office/scripture";
import type { ReadingFilter, ReadingTraditionScope } from "@/lib/office/types";
import { useSetting } from "@/lib/office/use-setting";
import { useLoaded } from "@/lib/use-loaded";
import { cn } from "@/lib/utils";

const DAY_INDEX = new Map(Object.keys(PROPERS_1928).map((key, i) => [key, i]));
const BOOK_INDEX = new Map(Object.keys(BOOK_NAMES).map((key, i) => [key, i]));

const TRADITION_ORDER: Record<ReadingTraditionScope, number> = {
  both: 0,
  traditional: 1,
  "anglo-catholic": 2,
};

type ReadingCategory = "all" | "feasts" | "eves" | "lessons" | "psalms";
type SectionCategory = Exclude<ReadingCategory, "all">;

type IndexedReading = {
  reading: ReadingMeta;
  category: SectionCategory;
  label: string;
  searchText: string;
};

function dayTitle(key: string, fallback: string): string {
  return COLLECTS[key]?.title ?? fallback;
}

/** Which library section a Reading belongs to. */
function readingCategory(r: Pick<ReadingMeta, "uses">): SectionCategory {
  if (r.uses.some((u) => u.startsWith("gospel:") || u.startsWith("ep:"))) return "feasts";
  if (r.uses.some((u) => u.startsWith("eve:"))) return "eves";
  if (r.uses.some((u) => u.startsWith("lesson:"))) return "lessons";
  return "psalms";
}

/** The day, eve, lesson, or psalm a Reading is for, as it is listed. */
function readingFor(r: Pick<ReadingMeta, "uses" | "scripture">): string {
  const gospel = r.uses.find((u) => u.startsWith("gospel:"));
  if (gospel) return `${dayTitle(gospel.slice("gospel:".length), r.scripture)} · Morning`;
  const ep = r.uses.find((u) => u.startsWith("ep:"));
  if (ep) return `${dayTitle(ep.slice("ep:".length), r.scripture)} · Evening`;
  const eve = r.uses.find((u) => u.startsWith("eve:"));
  if (eve) {
    const title = dayTitle(eve.slice("eve:".length), r.scripture).replace(/^The /, "the ");
    return `Eve of ${title}`;
  }
  return r.scripture;
}

/**
 * Where a Reading stands in the list:
 * 0. Sundays and Holy Days in the order of the year (Morning before Evening)
 * 1. Feast Eves in the order of the year
 * 2. Scripture Lessons in canonical book, chapter, and verse order
 * 3. Psalms in numerical and verse order
 */
function rank(r: ReadingMeta): [number, number, number, number] {
  const gospel = r.uses.find((u) => u.startsWith("gospel:"));
  if (gospel) return [0, DAY_INDEX.get(gospel.slice("gospel:".length)) ?? 9999, 0, 0];
  const ep = r.uses.find((u) => u.startsWith("ep:"));
  if (ep) return [0, DAY_INDEX.get(ep.slice("ep:".length)) ?? 9999, 1, 0];
  const eve = r.uses.find((u) => u.startsWith("eve:"));
  if (eve) return [1, DAY_INDEX.get(eve.slice("eve:".length)) ?? 9999, 0, 0];
  const lesson = r.uses.find((u) => u.startsWith("lesson:"));
  if (lesson) {
    const [, book = "", ch, verses] = lesson.split(":");
    return [2, BOOK_INDEX.get(book) ?? 9999, Number(ch) || 0, Number(verses?.split("-")[0]) || 0];
  }
  const psalm = r.uses.find((u) => u.startsWith("psalm:"))?.slice("psalm:".length) ?? "";
  const [n, verses] = psalm.split(":");
  return [3, Number(n) || 9999, Number(verses?.split("-")[0]) || 0, 0];
}

function byRank(a: ReadingMeta, b: ReadingMeta): number {
  const [x, y] = [rank(a), rank(b)];
  return (
    x[0] - y[0] ||
    x[1] - y[1] ||
    x[2] - y[2] ||
    x[3] - y[3] ||
    TRADITION_ORDER[a.tradition] - TRADITION_ORDER[b.tradition] ||
    a.title.localeCompare(b.title)
  );
}

function readingCount(n: number): string {
  return n === 1 ? "1 reading" : `${n.toLocaleString("en-US")} readings`;
}

const FILTER_OPTIONS: readonly { id: ReadingFilter; label: string }[] = [
  { id: "traditional", label: "Traditional" },
  { id: "anglo-catholic", label: "Anglo-Catholic" },
  { id: "all", label: "All" },
];

const SECTIONS: readonly {
  id: SectionCategory;
  tabLabel: string;
  kicker: string;
  title: string;
  blurb: string;
}[] = [
  {
    id: "feasts",
    tabLabel: "Sundays & Holy Days",
    kicker: "Morning & Evening",
    title: "Sundays & Holy Days",
    blurb: "A homily on the day’s Gospel at Morning Prayer, paired with a second reading for the feast at Evening Prayer.",
  },
  {
    id: "eves",
    tabLabel: "Feast Eves",
    kicker: "On the Eve",
    title: "Feast Eves",
    blurb: "Read at Evening Prayer on the eve of principal feasts and red-letter holy days.",
  },
  {
    id: "lessons",
    tabLabel: "Lessons",
    kicker: "Old & New Testament",
    title: "Scripture Lessons",
    blurb: "Commentaries and sermons paired with the appointed Old and New Testament lessons on weekdays.",
  },
  {
    id: "psalms",
    tabLabel: "Psalms",
    kicker: "The Psalter",
    title: "Psalms",
    blurb: "Commentaries on the appointed psalms, read on weekdays throughout the year.",
  },
];

const CATEGORY_TABS: readonly { id: ReadingCategory; label: string }[] = [
  { id: "all", label: "All" },
  ...SECTIONS.map((s) => ({ id: s.id, label: s.tabLabel })),
];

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
  const [category, setCategory] = useState<ReadingCategory>("all");
  const [query, setQuery] = useState("");
  useEffect(() => {
    setFilter(settingTradition);
  }, [settingTradition]);

  const catalog = useLoaded(loadReadingCatalog);
  const load = useCallback(() => loadReading(readingId ?? ""), [readingId]);
  const reading = useLoaded(readingId ? load : null);

  const indexed = useMemo<IndexedReading[]>(() => {
    if (catalog.state !== "ready") return [];
    return catalog.value
      .filter((r) => matchesReadingFilter(r.tradition, filter))
      .sort(byRank)
      .map((r) => {
        const label = readingFor(r);
        const lessonBooks = r.uses
          .filter((u) => u.startsWith("lesson:"))
          .map((u) => BOOK_NAMES[u.split(":")[1] ?? ""] ?? "")
          .filter(Boolean);
        return {
          reading: r,
          category: readingCategory(r),
          label,
          searchText: [r.title, r.author, r.work, r.scripture, label, ...lessonBooks]
            .join(" ")
            .toLowerCase(),
        };
      });
  }, [catalog, filter]);

  const trimmedQuery = query.trim();
  const searched = useMemo(() => {
    if (!trimmedQuery) return indexed;
    const terms = trimmedQuery.toLowerCase().split(/\s+/).filter(Boolean);
    return indexed.filter((item) => terms.every((term) => item.searchText.includes(term)));
  }, [indexed, trimmedQuery]);

  const counts = useMemo<Record<ReadingCategory, number>>(() => {
    const next: Record<ReadingCategory, number> = {
      all: searched.length,
      feasts: 0,
      eves: 0,
      lessons: 0,
      psalms: 0,
    };
    for (const item of searched) next[item.category] += 1;
    return next;
  }, [searched]);

  const grouped = useMemo<Record<SectionCategory, IndexedReading[]>>(() => {
    const next: Record<SectionCategory, IndexedReading[]> = {
      feasts: [],
      eves: [],
      lessons: [],
      psalms: [],
    };
    for (const item of searched) next[item.category].push(item);
    return next;
  }, [searched]);

  const visibleItems = useMemo(
    () => (category === "all" ? searched : grouped[category]),
    [category, searched, grouped],
  );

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

  const showGrouped = category === "all" && !trimmedQuery;
  const activeSection = category === "all" ? null : (SECTIONS.find((s) => s.id === category) ?? null);

  return (
    <main
      className={cn(
        "office-prose mx-auto max-w-2xl px-5 py-10 pb-32 md:max-w-[44rem] md:px-8 md:pt-8 print:py-0 print:pb-0",
        fontClass,
      )}
    >
      <p className="text-center font-ui text-xs tracking-widest uppercase text-rubric mb-3">
        From the Fathers, the Reformers, and the English divines
      </p>
      <p className="rubric text-center mb-6">
        Read after the Creed whenever A Reading is turned on in Settings. Every passage comes from a
        public-domain edition or translation published before 1931.
      </p>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-3 print:hidden">
        <div className="flex justify-center md:order-1 md:shrink-0 md:justify-start">
          <Segmented
            look="panel"
            ariaLabel="Reading tradition"
            value={filter}
            onChange={setFilter}
            options={FILTER_OPTIONS}
          />
        </div>

        <div
          role="group"
          aria-label="Reading categories"
          className="flex flex-wrap justify-center gap-1.5 md:order-3 md:basis-full md:justify-start"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            const count = catalog.state === "ready" ? counts[tab.id] : null;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(tab.id)}
                className={cn(
                  "min-h-11 rounded-full px-3.5 py-2 font-ui text-xs sm:text-sm transition-colors duration-150 md:border md:backdrop-blur-xs",
                  active
                    ? "bg-ink text-paper md:border-rubric/45 md:bg-paper md:text-ink md:shadow-[var(--shadow-border)] md:font-medium"
                    : "bg-paper-deep text-ink-soft hover:text-ink md:border-rule/40 md:bg-paper/65 md:text-ink-soft md:hover:bg-paper-deep/55 md:hover:text-ink",
                )}
              >
                {tab.label}
                {count !== null ? (
                  <span
                    className={cn(
                      "ml-1.5 tabular-nums",
                      active ? "opacity-75 md:opacity-100 md:text-rubric" : "text-muted",
                    )}
                  >
                    {count.toLocaleString("en-US")}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="relative md:order-2 md:min-w-[13rem] md:flex-1 lg:w-72 lg:flex-none">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 z-10 size-4 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search readings"
            placeholder="Search by day, author, book, or title…"
            className="min-h-11 w-full rounded-[var(--radius-md)] border border-rule bg-paper-deep/70 py-2 pl-10 pr-11 font-ui text-sm text-ink placeholder:text-muted transition-colors duration-150 md:rounded-full md:border-rule/45 md:bg-paper/75 md:backdrop-blur-xs md:hover:border-rule/70 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-0 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-[var(--radius-md)] md:rounded-full text-muted hover:text-ink"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          ) : null}
        </div>
      </div>

      {catalog.state === "loading" ? (
        <Notice>Loading the Readings…</Notice>
      ) : catalog.state === "failed" ? (
        <Notice failed>The Readings could not be loaded. They may not be saved for offline use yet.</Notice>
      ) : showGrouped ? (
        SECTIONS.filter((section) => grouped[section.id].length > 0).map((section, index) => {
          const items = grouped[section.id];
          return (
            <section
              key={section.id}
              className={cn(
                "mb-12",
                index > 0 && "hairline-t md:mt-12 md:pt-10 print:mt-0 print:pt-0",
              )}
            >
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric">{section.kicker}</p>
                <span className="font-ui text-xs tabular-nums text-muted">{readingCount(items.length)}</span>
              </div>
              <h2 className="font-display text-2xl text-balance mb-2">{section.title}</h2>
              <p className="rubric mb-5">{section.blurb}</p>
              <ReadingList items={items} filter={filter} onOpen={onOpen} />
            </section>
          );
        })
      ) : (
        <section className="mb-12">
          {activeSection && !trimmedQuery ? (
            <>
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <p className="font-ui text-xs tracking-[0.14em] uppercase text-rubric">
                  {activeSection.kicker}
                </p>
                <span className="font-ui text-xs tabular-nums text-muted">
                  {readingCount(visibleItems.length)}
                </span>
              </div>
              <h2 className="font-display text-2xl text-balance mb-2">{activeSection.title}</h2>
              <p className="rubric mb-5">{activeSection.blurb}</p>
            </>
          ) : (
            <p className="mb-4 font-ui text-xs tracking-[0.06em] text-muted" role="status">
              {readingCount(visibleItems.length)}
              {trimmedQuery ? ` matching “${trimmedQuery}”` : ""}
              {activeSection ? ` in ${activeSection.tabLabel}` : ""}
            </p>
          )}
          {visibleItems.length ? (
            <ReadingList items={visibleItems} filter={filter} onOpen={onOpen} />
          ) : (
            <div className="py-8 text-center">
              <p className="font-ui text-sm text-muted">
                {trimmedQuery
                  ? `No readings match “${trimmedQuery}”${activeSection ? ` in ${activeSection.tabLabel}` : ""}.`
                  : `No readings in ${activeSection?.tabLabel ?? "this category"} yet.`}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 print:hidden">
                {category !== "all" && counts.all > 0 ? (
                  <button
                    type="button"
                    onClick={() => setCategory("all")}
                    className="min-h-11 rounded-[var(--radius-md)] bg-paper-deep px-4 font-ui text-sm text-ink transition-colors md:rounded-full md:border md:border-rule/45 md:bg-paper/75 md:hover:bg-paper-deep/60"
                  >
                    Show all categories ({counts.all.toLocaleString("en-US")})
                  </button>
                ) : null}
                {trimmedQuery ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="min-h-11 rounded-[var(--radius-md)] bg-paper-deep px-4 font-ui text-sm text-ink transition-colors md:rounded-full md:border md:border-rule/45 md:bg-paper/75 md:hover:bg-paper-deep/60"
                  >
                    Clear search
                  </button>
                ) : null}
              </div>
            </div>
          )}
        </section>
      )}
    </main>
  );
}

function ReadingList({
  items,
  filter,
  onOpen,
}: {
  items: readonly IndexedReading[];
  filter: ReadingFilter;
  onOpen: (id: string) => void;
}) {
  return (
    <ul className="space-y-1 md:space-y-0 md:divide-y md:divide-rule/30">
      {items.map(({ reading: r, label }) => {
        const tag = filter === "all" ? readingTraditionLabel(r.tradition) : null;
        return (
          <li key={r.id} className="md:py-0.5">
            <button
              type="button"
              onClick={() => onOpen(r.id)}
              className="block w-full text-left min-h-11 px-3 py-2 rounded-[var(--radius-md)] hover:bg-paper-deep transition-colors duration-150 md:w-[calc(100%+1.5rem)] md:-mx-3 md:px-3 md:py-3 md:hover:bg-paper-deep/45"
            >
              <span className="block font-ui text-xs tracking-[0.14em] uppercase text-rubric">{label}</span>
              <span className="font-display text-lg leading-snug">{r.title}</span>
              <span className="block font-ui text-xs text-muted mt-0.5">
                {tag ? `${r.author} · ${tag}` : r.author}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
