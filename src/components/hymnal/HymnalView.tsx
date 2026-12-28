import { useMemo, useState } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { PrintButton } from "@/components/ui/print-button";
import { hymnFor, HYMNAL_SECTIONS, HYMNS } from "@/data/hymnal";
import { devotionalOn } from "@/data/sanctorale";
import { liturgicalDay } from "@/lib/office/calendar";
import { useOfficeStore } from "@/lib/office/settings";
import { useFontSizeClass } from "@/lib/office/use-font-size";
import { useSetting } from "@/lib/office/use-setting";
import { triggerPagePrint } from "@/lib/print";
import { HymnText } from "./HymnText";

export function HymnalView({
  date,
  openNumber,
  onOpen,
}: {
  date: Date;
  openNumber: string | null;
  onOpen: (number: string | null) => void;
}) {
  const hymnsOn = useOfficeStore((s) => s.hymns);
  const devotional = useOfficeStore((s) => s.devotionalKalendar);
  const [prayerBook] = useSetting("prayerBook");
  const [query, setQuery] = useState("");
  const [section, setSection] = useState(HYMNAL_SECTIONS[0] ?? "Morning");

  const day = liturgicalDay(date, prayerBook);
  const devotion = devotional ? devotionalOn(date.getMonth() + 1, date.getDate()) : null;
  const morning = hymnsOn ? hymnFor(date, "mp", day, devotion) : null;
  const evening = hymnsOn ? hymnFor(date, "ep", day, devotion) : null;

  const q = query.trim().toLowerCase();
  const listed = useMemo(() => {
    if (q) {
      return HYMNS.filter(
        (h) =>
          h.title.toLowerCase().includes(q) ||
          h.n === q ||
          h.author.toLowerCase().includes(q) ||
          h.section.toLowerCase().includes(q),
      ).slice(0, 40);
    }
    return HYMNS.filter((h) => h.section === section);
  }, [q, section]);

  const opened = openNumber ? (HYMNS.find((h) => h.n === openNumber) ?? null) : null;
  const fs = useFontSizeClass();

  return (
    <div className="min-h-dvh print:min-h-0">
      <PageHeader
        kicker="Protestant Episcopal Church"
        title="The Hymnal, 1916"
        titleClassName="text-2xl leading-tight"
        actions={
          opened ? (
            <PrintButton
              label={`Print Hymn ${opened.n}`}
              onClick={() => void triggerPagePrint(`Hymn ${opened.n} — ${opened.title}`)}
            />
          ) : undefined
        }
      />
      <main className={`office-prose mx-auto max-w-3xl px-4 pb-28 pt-4 print:pb-0 print:pt-0 ${fs}`}>
        {opened ? (
          <>
            <button
              type="button"
              onClick={() => onOpen(null)}
              className="font-ui text-sm text-rubric print:hidden"
            >
              Back to the list
            </button>
            <HymnText hymn={opened} />
          </>
        ) : (
          <>
            {morning && evening ? (
              <div className="mb-6 grid gap-2">
                <Appointed label="Morning Prayer" n={morning.n} title={morning.title} onOpen={onOpen} />
                <Appointed label="Evening Prayer" n={evening.n} title={evening.title} onOpen={onOpen} />
              </div>
            ) : (
              <p className="mb-4 text-sm text-ink-soft">
                Hymns are turned off in the office right now, but you can still read the full hymnal
                here.
              </p>
            )}
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search the hymnal"
              placeholder="Search the first line, or a name"
              className="mb-3 w-full rounded-[var(--radius-md)] border border-rule bg-paper-deep px-3 py-2 font-ui text-sm print:hidden"
            />
            {q ? null : (
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                aria-label="Hymnal section"
                className="mb-3 w-full rounded-[var(--radius-md)] border border-rule bg-paper px-3 py-2 font-ui text-sm print:hidden"
              >
                {HYMNAL_SECTIONS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            )}
            <ul className="divide-y divide-rule/70">
              {listed.map((h) => (
                <li key={h.n}>
                  <button
                    type="button"
                    onClick={() => onOpen(h.n)}
                    className="flex w-full items-baseline gap-3 py-3 text-left"
                  >
                    <span className="w-10 shrink-0 font-ui text-xs text-rubric">{h.n}</span>
                    <span>
                      <span className="block font-display text-lg leading-tight">{h.title}</span>
                      {q ? <span className="text-xs text-muted">{h.section}</span> : null}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {listed.length === 0 ? <p className="text-sm text-muted">No hymn by that name.</p> : null}
          </>
        )}
      </main>
    </div>
  );
}

function Appointed({
  label,
  n,
  title,
  onOpen,
}: {
  label: string;
  n: string;
  title: string;
  onOpen: (n: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className="rounded-[var(--radius-md)] border border-rule bg-paper-deep/70 px-3 py-2 text-left"
    >
      <span className="block font-ui text-[0.65rem] uppercase tracking-[0.14em] text-rubric">{label}</span>
      <span className="font-display text-lg leading-tight">
        {n}. {title}
      </span>
    </button>
  );
}
