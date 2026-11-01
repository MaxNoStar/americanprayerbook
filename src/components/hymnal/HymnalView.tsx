import { useMemo, useState } from "react";
import { hymnFor, HYMNAL_SECTIONS, HYMNS } from "@/data/hymnal";
import { devotionalOn } from "@/data/sanctorale";
import { liturgicalDay } from "@/lib/office/calendar";
import { useOfficeStore } from "@/lib/office/settings";
import { parseIsoDate } from "@/lib/utils";
import { HymnText } from "./HymnText";

export function HymnalView() {
  const dateIso = useOfficeStore((s) => s.dateIso);
  const hymnsOn = useOfficeStore((s) => s.hymns);
  const devotional = useOfficeStore((s) => s.devotionalKalendar);
  const fontSize = useOfficeStore((s) => s.fontSize);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState(HYMNAL_SECTIONS[0] ?? "Morning");
  const [open, setOpen] = useState<string | null>(null);

  const date = parseIsoDate(dateIso);
  const day = liturgicalDay(date);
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

  const opened = open ? HYMNS.find((h) => h.n === open) : null;
  const fs = fontSize === "sm" ? "fs-sm" : fontSize === "lg" ? "fs-lg" : "";

  return (
    <div className={`min-h-dvh ${fs}`}>
      <header className="sticky top-0 z-30 border-b border-rule/80 bg-paper/90 backdrop-blur-sm">
        <div className="mx-auto max-w-3xl px-4 py-3">
          <p className="font-ui text-xs uppercase tracking-widest text-rubric">Protestant Episcopal Church</p>
          <h1 className="font-display text-2xl leading-tight text-ink">The Hymnal, 1916</h1>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-28 pt-4">
        {opened ? (
          <>
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="font-ui text-sm text-rubric"
            >
              Back to the list
            </button>
            <HymnText hymn={opened} />
          </>
        ) : (
          <>
            {morning && evening ? (
              <div className="mb-6 grid gap-2">
                <Appointed label="Morning Prayer" n={morning.n} title={morning.title} onOpen={setOpen} />
                <Appointed label="Evening Prayer" n={evening.n} title={evening.title} onOpen={setOpen} />
              </div>
            ) : (
              <p className="mb-4 text-sm text-ink-soft">
                Hymns at the office are turned off. The book is still here to read.
              </p>
            )}
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the first line, or a name"
              className="mb-3 w-full rounded-[var(--radius-md)] border border-rule bg-paper-deep px-3 py-2 font-ui text-sm"
            />
            {q ? null : (
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="mb-3 w-full rounded-[var(--radius-md)] border border-rule bg-paper px-3 py-2 font-ui text-sm"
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
                    onClick={() => setOpen(h.n)}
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
